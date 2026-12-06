/** Named maps in the catalogue (catalogue spec: Line stops, Map layout, Zones, Named maps). Run npm test.
 * Fictitious catalogues in temporary folders; skill items given as the set would give them.
 */
import { describe, expect, test } from 'vitest';
import { validateFolder } from '../../src/validate.js';
import type { SetItem } from '../../src/skills/lines.js';
import { folder } from '../helpers.js';

const comp = (name: string, extra = '') => `apiVersion: backstage.io/v1alpha1\nkind: Component\nmetadata:\n  name: ${name}\n${extra}spec:\n  type: tool\n  lifecycle: active\n  owner: group:x\n---\n`;
const line = (name: string, stops: string[], color = '#336699') => `apiVersion: stackledger/v1alpha1\nkind: Line\nmetadata:\n  name: ${name}\nspec:\n  color: "${color}"\n  stops: [${stops.map(s => JSON.stringify(s)).join(', ')}]\n---\n`;
const layout = (name: string, spec: string) => `apiVersion: stackledger/v1alpha1\nkind: MapLayout\nmetadata:\n  name: ${name}\nspec:\n${spec}\n---\n`;
const ITEMS: SetItem[] = [{ name: 'writer', plain: 'writer', kind: 'skill' }, { name: 'studio:edit', plain: 'edit', plugin: 'studio', marketplace: 'm', kind: 'skill' }, { name: 'checker', plain: 'checker', kind: 'agent' }];
const COMPONENTS = comp('a') + comp('b');

async function check(text: string, items: readonly SetItem[] | null = ITEMS) {
  const result = await validateFolder(folder({ 'catalog-info.yaml': COMPONENTS + text }), items ?? undefined);
  return result.problems.map(p => `${p.severity} ${p.field ?? ''} ${p.message}`);
}
const TOOLS = line('tools', ['component:a', 'skill:writer']);
const FAMILY = (extra = '') => layout('family', `  lines: [tools]\n  stations:\n    "component:a": [0, 0]\n    "skill:writer": [2, 0]\n${extra}`);

describe('line stops', () => {
  test('Skill stop', async () => expect(await check(TOOLS + FAMILY())).toEqual([]));
  test('Stop that is a licence', async () => {
    expect(await check(line('x', ['component:a', 'resource:lic']) )).toContainEqual(expect.stringContaining('Stops and stations must be components or skill items'));
  });
  test('Unknown kind of stop', async () => {
    expect(await check(line('x', ['component:a', 'team:core']))).toContainEqual(expect.stringContaining('components or skill items'));
  });
  test('Skill stop on a line no named map lists', async () => {
    expect(await check(TOOLS)).toContainEqual(expect.stringContaining('warning spec.stops[1] No named map lists this line'));
  });
});

describe('map layout', () => {
  test('Second layout', async () => {
    const found = await check(layout('one', '  stations: {}') + layout('two', '  stations: {}'));
    expect(found.filter(p => p.includes('Only one MapLayout'))).toHaveLength(1);
  });
  test('Named layouts are not counted', async () => {
    const found = await check(TOOLS + layout('soft', '  stations:\n    "component:a": [0, 0]') + FAMILY() + layout('other', '  lines: [tools]\n  stations:\n    "component:a": [1, 1]\n    "skill:writer": [2, 2]'));
    expect(found.filter(p => p.includes('Only one MapLayout'))).toEqual([]);
  });
  test('Skill station on the software map', async () => {
    expect(await check(layout('soft', '  stations:\n    "skill:writer": [0, 0]'))).toContainEqual(expect.stringContaining('A skill station belongs on a named map'));
  });
});

describe('zones', () => {
  test('Zone declared only on a named map', async () => {
    const found = await check(comp('c', '  labels:\n    stackledger/zone: tools\n') + TOOLS + FAMILY('  zones:\n    - { name: tools, title: Tools, color: "#FF0000" }'));
    expect(found).toContainEqual(expect.stringContaining('Zone is not declared in the layout'));
  });
  test('Members on the software map', async () => {
    expect(await check(layout('soft', '  stations: {}\n  zones:\n    - { name: z, title: Z, color: "#FF0000", members: ["component:a"] }'))).toContainEqual(expect.stringContaining('Only a named map lists zone members'));
  });
  test('Member that is not a station', async () => {
    const found = await check(TOOLS + FAMILY('  zones:\n    - { name: z, title: Z, color: "#FF0000", members: ["component:b"] }'));
    expect(found).toContainEqual(expect.stringContaining('Member is not a station of this map'));
  });
});

describe('named maps', () => {
  test('Named map', async () => expect(await check(TOOLS + FAMILY())).toEqual([]));
  test('Line that does not exist', async () => {
    expect(await check(TOOLS + layout('m', '  lines: [ghost]\n  stations: {}'))).toContainEqual(expect.stringContaining('spec.lines[0] Reference target does not exist'));
  });
  test('Line listed twice', async () => {
    expect(await check(TOOLS + layout('m', '  lines: [tools, Tools]\n  stations: {}'))).toContainEqual(expect.stringContaining('spec.lines[1] Line is already listed'));
  });
  test('Empty list', async () => {
    expect(await check(layout('m', '  lines: []\n  stations: {}'))).toContainEqual(expect.stringContaining('spec.lines Must have minimum 1'));
  });
  test('Same line on two maps', async () => {
    expect(await check(TOOLS + FAMILY() + layout('other', '  lines: [tools]\n  stations:\n    "component:a": [0, 0]\n    "skill:writer": [2, 0]'))).toEqual([]);
  });
  test('Stop without position', async () => {
    expect(await check(TOOLS + layout('m', '  lines: [tools]\n  stations:\n    "component:a": [0, 0]'))).toContainEqual(expect.stringContaining('warning spec.stops[1] No position on map m; the map will place this item'));
  });
  test('Position without stop', async () => {
    expect(await check(TOOLS + FAMILY('    "component:b": [4, 0]'))).toContainEqual(expect.stringContaining('No line stops here on map family; the map will not show this component'));
  });
  test('Map name in a page path', async () => {
    expect(await check(layout('family map', '  lines: [tools]\n  stations: {}') )).toContainEqual(expect.stringContaining('Name must be'));
  });
  test('the software map draws only lines no named map lists', async () => {
    const found = await check(TOOLS + line('plain', ['component:a', 'component:b'], '#AA3366') + FAMILY() + layout('soft', '  stations:\n    "component:a": [0, 0]\n    "component:b": [2, 0]'));
    expect(found).toEqual([]);
  });
});

describe('skill references against a set', () => {
  test('qualified, plain and missing names', async () => {
    const ok = await check(line('x', ['component:a', 'skill:studio:edit', 'skill:writer']) + layout('m', '  lines: [x]\n  stations: {}').replace(/stations: \{\}/, 'stations: {}'));
    expect(ok.filter(p => p.startsWith('error'))).toEqual([]);
    expect((await check(line('y', ['component:a', 'skill:edit']) + layout('m', '  lines: [y]\n  stations: {}'))).filter(p => p.startsWith('error'))).toEqual([]);
    expect(await check(line('x', ['component:a', 'skill:ghost']) + layout('m', '  lines: [x]\n  stations: {}'))).toContainEqual(expect.stringContaining('error spec.stops[1] No skill named ghost in the set'));
  });
  test('wrong kind', async () => {
    expect(await check(line('x', ['component:a', 'agent:writer']) + layout('m', '  lines: [x]\n  stations: {}'))).toContainEqual(expect.stringContaining('writer is a skill'));
  });
  test('ambiguous name', async () => {
    const two: SetItem[] = [{ name: 'p:review', plain: 'review', plugin: 'p', marketplace: 'm', kind: 'skill' }, { name: 'q:review', plain: 'review', plugin: 'q', marketplace: 'm', kind: 'skill' }];
    expect(await check(line('x', ['component:a', 'skill:review']) + layout('m', '  lines: [x]\n  stations: {}'), two)).toContainEqual(expect.stringContaining('p:review, q:review'));
  });
  test('no skill set: a warning, never an error', async () => {
    const found = await check(TOOLS + FAMILY(), null);
    expect(found.some(p => p.startsWith('error'))).toBe(false);
    expect(found).toContainEqual(expect.stringContaining('warning spec.stops[1] Skill item not checked'));
  });
});
