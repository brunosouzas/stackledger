/** Named map drawing (metro-map spec: Named map drawing). Run npm test. Uses the fictitious
 * examples/northwind-family catalogue and skill set, and variants of it in memory.
 */
import { beforeAll, describe, expect, test } from 'vitest';
import { fileURLToPath } from 'node:url';
import { loadFolder } from '../../src/source.js';
import { validateLoaded } from '../../src/validate.js';
import { applyView, resolveHidden, type View } from '../../src/views.js';
import { buildMapModel } from '../../src/map/model.js';
import { buildNamedMapModel } from '../../src/map/named.js';
import { layoutMap } from '../../src/map/layout.js';
import { renderSvg } from '../../src/map/svg.js';
import { themes, inkOf } from '../../src/map/themes.js';
import { readSkillSet, type SkillSet } from '../../src/skills/source.js';

const example = (path: string) => fileURLToPath(new URL(`../../examples/northwind-family/${path}`, import.meta.url));
let view: View, set: SkillSet;
beforeAll(async () => {
  const catalogue = validateLoaded(await loadFolder(example('catalogue')));
  view = applyView(catalogue.served, 'full', resolveHidden(catalogue));
  set = await readSkillSet([example('skills')], { cwd: example('') });
});
const family = () => view.maps![0]!;
const draw = (model: ReturnType<typeof buildNamedMapModel>['model']) => layoutMap(model, themes.light.lineWidth, inkOf(themes.light));

describe('named map drawing', () => {
  test('Software and skill station on one line', () => {
    const { model } = buildNamedMapModel(view, family(), '2027-06-01', set);
    const geometry = draw(model);
    const tools = model.lines.find(line => line.name === 'tools')!;
    expect(tools.stops).toEqual(['component:loomwork-cli', 'skill:loom--use-cli', 'skill:loom--build-connector']);
    expect(model.positions.get('skill:loom--build-connector')).toEqual([4, 4]);
    expect(model.positions.get('component:loomwork-cli')).toEqual([0, 4]);
    expect(geometry.stations).toHaveLength(6);
    const svg = renderSvg(geometry, themes.light);
    expect(svg).toContain('data-ref="component:loomwork-cli"');
    expect(svg).toContain('data-ref="skill:loom--use-cli"');
  });
  test('Title', () => {
    expect(buildNamedMapModel(view, family(), '2027-06-01', set).model.title).toBe('Loomwork family');
    const bare = structuredClone(family());
    delete bare.metadata.title;
    expect(buildNamedMapModel(view, bare, '2027-06-01', set).model.title).toBe('family');
    expect(renderSvg(draw(buildNamedMapModel(view, family(), '2027-06-01', set).model), themes.light)).toContain('Loomwork family');
  });
  test('Legend of software only', () => {
    const software = structuredClone(view);
    const only = structuredClone(family());
    only.spec.lines = ['platform'];
    expect(draw(buildNamedMapModel(software, only, '2027-06-01').model).legend.symbols).not.toContain('number of rules');
  });
  test('Station without position', () => {
    const loose = structuredClone(family());
    delete loose.spec.stations['skill:use-cli'];
    const geometry = draw(buildNamedMapModel(view, loose, '2027-06-01', set).model);
    expect(geometry.suggestions.map(s => s.ref)).toContain('skill:loom--use-cli');
  });
  test('Skill not in the set', () => {
    const none = buildNamedMapModel(view, family(), '2027-06-01');
    expect(none.missing.map(m => m.reason)).toEqual(Array(none.missing.length).fill('no skill set is read'));
    expect(none.missing.map(m => m.written)).toEqual(['skill:build-connector', 'agent:connector-reviewer', 'skill:use-cli']);
    // tools keeps one stop only (loomwork-cli), so it is not drawn; connectors keeps two components.
    expect(none.model.lines.map(line => line.name)).toEqual(['connectors']);
    const ghost = structuredClone(view);
    ghost.lines.find(line => line.metadata.name === 'tools')!.spec.stops.push('skill:ghost');
    expect(buildNamedMapModel(ghost, family(), '2027-06-01', set).missing).toEqual([{ written: 'skill:ghost', reason: 'not in the skill set' }]);
  });
  test('Zone shared by a station', () => {
    const { model } = buildNamedMapModel(view, family(), '2027-06-01', set);
    expect(model.stations.find(s => s.ref === 'skill:loom--use-cli')!.zones).toEqual(['tools', 'skills']);
    expect(draw(model).zones.map(zone => zone.name)).toEqual(['tools', 'connectors', 'skills']);
  });
  test('Software map unchanged', () => {
    const soft = buildMapModel(view, '2027-06-01');
    expect(soft.lines.map(line => line.name)).toEqual(['platform']);
    const without = structuredClone(view);
    without.maps = [];
    without.lines = without.lines.filter(line => line.metadata.name === 'platform');
    expect(JSON.stringify(buildMapModel(without, '2027-06-01').lines)).toBe(JSON.stringify(soft.lines));
  });
});
