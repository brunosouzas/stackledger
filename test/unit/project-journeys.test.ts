/** Project journeys (project-journeys spec: catalogue annotation, skills-site per-project view, build report).
 * Run npm test. Fictitious Northwind skills in temporary folders; components in memory.
 */
import { test, expect } from 'vitest';
import { buildSkillsData } from '../../src/site/skills-data.js';
import { projectJourneys, withProjectJourneys } from '../../src/site/project-journeys.js';
import type { SiteData } from '../../src/site/data.js';
import type { Component } from '../../src/schema.js';
import { readSkillSet } from '../../src/skills/source.js';
import { skill, skillSet } from '../skills-helpers.js';

const LINE = (name: string, stops: string[]) => `apiVersion: stackledger/v1alpha1\nkind: Line\nmetadata:\n  name: ${name}\nspec:\n  color: "#E4002${name.length % 10}"\n  stops: [${stops.map(s => JSON.stringify(s)).join(', ')}]\n`;
const MARKET = (name: string, plugins: string[]) => JSON.stringify({ name, owner: { name: 'Northwind' }, plugins: plugins.map(plugin => ({ name: plugin, source: `./plugins/${plugin}` })) });

async function fixture(extra: Record<string, string> = {}) {
  const loose = skillSet({ 'notes/SKILL.md': skill('notes') });
  const root = skillSet({
    'stackledger-skills.yaml': LINE('change', ['skill:foundry:spec', 'skill:foundry:review', 'skill:release:ship']) + '---\n' + LINE('integration', ['skill:foundry:review', 'skill:notes', 'skill:mule:munit'])
      + '---\n' + LINE('short', ['skill:notes']),
    '.claude-plugin/marketplace.json': MARKET('foundry-market', ['foundry', 'release', 'mule']),
    'plugins/foundry/skills/spec/SKILL.md': skill('spec'), 'plugins/foundry/skills/review/SKILL.md': skill('review'),
    'plugins/release/skills/ship/SKILL.md': skill('ship'), 'plugins/mule/skills/munit/SKILL.md': skill('munit'),
    ...extra,
  });
  return buildSkillsData(await readSkillSet([root, loose], { cwd: root })).data;
}
const component = (name: string, journeys?: string): Component => ({ apiVersion: 'backstage.io/v1alpha1', kind: 'Component',
  metadata: { name, ...(journeys === undefined ? {} : { annotations: { 'stackledger/journeys': journeys } }) }, spec: { type: 'tool', lifecycle: 'active', owner: 'user:alex' } } as Component);
const siteOf = (names: string[]) => ({ components: names.map(name => ({ ref: `component:${name}`, slug: name, name, title: name.toUpperCase() })) }) as unknown as SiteData;

test('Skills and marketplaces of a project', async () => {
  const data = await fixture();
  const view = projectJourneys(data, ['change']);
  expect(view.journeys.map(line => line.slug)).toEqual(['change']);
  expect(view.skills.map(item => item.name)).toEqual(['foundry:spec', 'foundry:review', 'release:ship']);
  expect(view.skills.every(item => item.href.endsWith('/'))).toBe(true);
  expect(view.marketplaces).toEqual(['foundry-market']);
  expect(view.unknown).toEqual([]);
});
test('Skill shared by two journeys, loose skill and two sources', async () => {
  const data = await fixture();
  const view = projectJourneys(data, ['integration', 'change']);
  expect(view.skills.map(item => item.name)).toEqual(['foundry:spec', 'foundry:review', 'release:ship', 'notes', 'mule:munit']);
  expect(view.marketplaces).toEqual(['foundry-market', 'Loose skills']);
});
test('Name that matches no journey, in another case, and one not drawn', async () => {
  const data = await fixture();
  const view = projectJourneys(data, ['Change', 'ghost', 'short', 'ev\u001bil']);
  expect(view.journeys.map(line => line.slug)).toEqual(['change']);
  expect(view.unknown).toEqual(['ghost', 'short', 'evil']);
});
test('Order follows the map, and names are cleaned before matching', async () => {
  const data = await fixture();
  const view = projectJourneys(data, ['integration', 'chan\u200bge', '\u200b', 'Change']);
  expect(view.journeys.map(line => line.slug)).toEqual(['change', 'integration']);
  expect(view.unknown).toEqual([]);
});
test('Components, followers and report lines', async () => {
  const data = await fixture();
  const out = withProjectJourneys(siteOf(['editor', 'forge', 'plain']), data, [component('editor', 'change, ghost'), component('forge', 'change'), component('plain')]);
  const pages = out.site.components;
  expect(pages[0]!.skillJourneys?.journeys.map(line => line.slug)).toEqual(['change']);
  expect(pages[2]!.skillJourneys).toBeUndefined();
  const lines = out.skills!.map.lines;
  expect(lines.find(line => line.slug === 'change')!.followedBy).toEqual([
    { name: 'editor', title: 'EDITOR', href: 'software/editor/' }, { name: 'forge', title: 'FORGE', href: 'software/forge/' }]);
  expect(lines.find(line => line.slug === 'integration')!.followedBy).toEqual([]);
  expect(out.notes).toHaveLength(1);
  expect(out.notes[0]).toContain('editor'); expect(out.notes[0]).toContain('ghost');
});
test('Nothing declared leaves everything as it was', async () => {
  const data = await fixture();
  const site = siteOf(['editor']);
  const out = withProjectJourneys(site, data, [component('editor')]);
  expect(out.site).toBe(site); expect(out.skills).toBe(data); expect(out.notes).toEqual([]);
});
test('No skill set', () => {
  const site = siteOf(['editor', 'forge']);
  const out = withProjectJourneys(site, undefined, [component('editor', 'change'), component('forge', 'change, publish')]);
  expect(out.site).toBe(site); expect(out.skills).toBeUndefined();
  expect(out.notes).toHaveLength(1); expect(out.notes[0]).toContain('2 components declare');
  expect(withProjectJourneys(site, undefined, [component('editor', 'change')]).notes[0]).toContain('1 component declares');
});
test('Control character in a declared name never reaches a report line', async () => {
  const data = await fixture();
  const out = withProjectJourneys(siteOf(['editor']), data, [component('editor', 'gh\u001b[2Jost')]);
  expect(out.notes[0]).not.toContain('\u001b');
});
