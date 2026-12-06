/** Journeys, zones that are marketplaces, qualified stops and the extra skills map file (skill-source spec:
 * Journeys, Qualified stops, Extra skills map file, Zones, Several skills map files; metro-map spec: Skills
 * map zones; skills-site spec: filter label). Run npm test. Fictitious Northwind marketplaces in temporary folders.
 */
import { test, expect } from 'vitest';
import { join } from 'node:path';
import { readSkillSet } from '../../src/skills/source.js';
import { zoneKey, zoneMembers } from '../../src/skills/lines.js';
import { buildSkillsMapModel } from '../../src/skills/metro.js';
import { buildSkillsData } from '../../src/site/skills-data.js';
import { pageFileName } from '../../src/skills/mermaid.js';
import { agent, playbook, skill, skillSet } from '../skills-helpers.js';

const MAP = 'stackledger-skills.yaml';
const MANIFEST = '.claude-plugin/marketplace.json';
const manifest = (name: string, ...plugins: string[]) => JSON.stringify({ name, plugins: plugins.map(plugin => ({ name: plugin, source: `./plugins/${plugin}` })) });
const read = (root: string, folders: string[] = [], options: { mapFile?: { path: string; absolute: string } } = {}) => readSkillSet(folders, { cwd: root, ...options });
const stops = (name: string, list: string[], code = '') => `apiVersion: stackledger/v1alpha1\nkind: Line\nmetadata:\n  name: ${name}\nspec:\n${code}  color: "#E4002${name.length % 10}"\n  stops: [${list.map(s => JSON.stringify(s)).join(', ')}]\n`;
const layout = (stations: Record<string, [number, number]>, zones: string[] = []) => `apiVersion: stackledger/v1alpha1\nkind: MapLayout\nmetadata:\n  name: skills\nspec:\n  stations:\n${Object.entries(stations).map(([k, [x, y]]) => `    ${JSON.stringify(k)}: [${x}, ${y}]\n`).join('')}${zones.length ? '  zones:\n' : ''}${zones.map(z => `    - { name: ${JSON.stringify(z)}, title: ${JSON.stringify(z)}, color: "#F5A623" }\n`).join('')}`;
const docs = (...documents: string[]) => documents.join('---\n');
const errorsOf = (set: Awaited<ReturnType<typeof read>>) => set.problems.filter(p => p.severity === 'error');

/** One marketplace `northwind-skills` with the plugins writing and review (each holds an agent `reviewer`), and a loose skill `notes`. */
const MARKET = {
  [`market/${MANIFEST}`]: manifest('northwind-skills', 'writing', 'review'),
  'market/plugins/writing/skills/draft/SKILL.md': skill('draft'),
  'market/plugins/writing/skills/publish/SKILL.md': skill('publish'),
  'market/plugins/writing/agents/reviewer.md': agent('reviewer'),
  'market/plugins/review/skills/checklist/SKILL.md': skill('checklist'),
  'market/plugins/review/agents/reviewer.md': agent('reviewer'),
  'loose/notes/SKILL.md': skill('notes'),
};
const FOLDERS = ['market', 'loose'];

test('Journeys without playbooks', async () => {
  const set = await read(skillSet({ ...MARKET, [`loose/${MAP}`]: docs(stops('ship', ['skill:writing:draft', 'skill:review:checklist']), stops('publish', ['skill:writing:draft', 'skill:writing:publish'])) }), FOLDERS);
  expect(set.problems.filter(p => p.severity === 'error')).toEqual([]);
  expect(set.map.lines.map(l => l.metadata.name)).toEqual(['ship', 'publish']);
});
test('Shared item', async () => {
  const set = await read(skillSet({ ...MARKET, [`loose/${MAP}`]: docs(stops('ship', ['skill:writing:draft', 'skill:review:checklist']), stops('publish', ['skill:writing:draft', 'skill:writing:publish'])) }), FOLDERS);
  expect(set.map.lines.filter(l => l.spec.stops.includes('skill:writing:draft'))).toHaveLength(2);
  const model = buildSkillsMapModel(set);
  expect(model.stations.find(s => s.name === 'writing:draft')!.lines).toHaveLength(2);
});
test('Item on no line', async () => {
  const set = await read(skillSet({ ...MARKET, [`loose/${MAP}`]: docs(stops('ship', ['skill:writing:draft', 'skill:review:checklist'])) }), FOLDERS);
  expect(set.skills.map(s => s.name)).toContain('notes');
  expect(buildSkillsMapModel(set).stations.map(s => s.name).sort()).toEqual(['review:checklist', 'writing:draft']);
});

test('Qualified agent', async () => {
  const set = await read(skillSet({ ...MARKET, [`loose/${MAP}`]: docs(stops('ship', ['skill:writing:draft', 'agent:review:reviewer'])) }), FOLDERS);
  expect(errorsOf(set)).toEqual([]);
  expect(buildSkillsMapModel(set).lines[0]!.stops).toEqual(['skill:writing--draft', 'agent:review--reviewer']);
});
test('Ambiguous plain name', async () => {
  const set = await read(skillSet({ ...MARKET, [`loose/${MAP}`]: docs(stops('ship', ['skill:writing:draft', 'agent:reviewer'])) }), FOLDERS);
  expect(errorsOf(set)).toEqual([expect.objectContaining({ field: 'spec.stops[1]', message: expect.stringContaining('review:reviewer, writing:reviewer') })]);
  expect(errorsOf(set)[0]!.message).toContain('use the qualified name');
  expect(buildSkillsMapModel(set).lines).toEqual([]);
});
test('Unique plain name', async () => {
  const set = await read(skillSet({ ...MARKET, [`loose/${MAP}`]: docs(stops('ship', ['skill:draft', 'skill:checklist'])) }), FOLDERS);
  expect(errorsOf(set)).toEqual([]);
  expect(set.map.lines[0]!.spec.stops).toEqual(['skill:draft', 'skill:checklist']);
  expect(buildSkillsMapModel(set).lines[0]!.stops).toEqual(['skill:writing--draft', 'skill:review--checklist']);
});

const outside = (files: Record<string, string>) => {
  const root = skillSet({ ...MARKET, ...files });
  return { root, mapFile: { path: 'catalogue/stackledger-skills.yaml', absolute: join(root, 'catalogue', MAP) } };
};
test('Map file outside the folders', async () => {
  const { root, mapFile } = outside({ [`catalogue/${MAP}`]: docs(stops('ship', ['skill:draft', 'skill:checklist'])) });
  const set = await read(root, FOLDERS, { mapFile });
  expect(errorsOf(set)).toEqual([]); expect(set.map.lines.map(l => l.metadata.name)).toEqual(['ship']);
});
test('Same file twice', async () => {
  const root = skillSet({ ...MARKET, [`market/${MAP}`]: docs(stops('ship', ['skill:draft', 'skill:checklist'])) });
  const set = await read(root, FOLDERS, { mapFile: { path: 'market/stackledger-skills.yaml', absolute: join(root, 'market', MAP) } });
  expect(set.problems.filter(p => p.severity === 'error')).toEqual([]); expect(set.map.lines).toHaveLength(1);
});
test('Extra file wins the layout', async () => {
  const root = skillSet({ ...MARKET, [`catalogue/${MAP}`]: layout({ 'skill:draft': [0, 0] }), [`loose/${MAP}`]: layout({ 'skill:draft': [4, 4] }) });
  const set = await read(root, FOLDERS, { mapFile: { path: 'catalogue/stackledger-skills.yaml', absolute: join(root, 'catalogue', MAP) } });
  expect(set.map.layout?.spec.stations).toEqual({ 'skill:draft': [0, 0] });
  expect(errorsOf(set)).toEqual([expect.objectContaining({ path: 'loose/stackledger-skills.yaml', message: expect.stringContaining('catalogue/stackledger-skills.yaml') })]);
});
test('Missing extra file', async () => {
  const root = skillSet(MARKET);
  const set = await read(root, FOLDERS, { mapFile: { path: 'catalogue/stackledger-skills.yaml', absolute: join(root, 'catalogue', MAP) } });
  expect(errorsOf(set)).toEqual([expect.objectContaining({ path: 'catalogue/stackledger-skills.yaml' })]);
  expect(set.skills).toHaveLength(4);
});

const zoned = async (zones: string[], extra: Record<string, string> = {}) => {
  const set = await read(skillSet({ ...MARKET, ...extra, [`loose/${MAP}`]: docs(layout({ 'skill:draft': [0, 0], 'skill:checklist': [2, 0], 'skill:notes': [4, 0] }, zones), stops('ship', ['skill:draft', 'skill:checklist', 'skill:notes'])) }), FOLDERS);
  return set;
};
test('Marketplace as a zone', async () => {
  const set = await zoned(['northwind-skills']);
  expect(errorsOf(set)).toEqual([]);
  expect(zoneMembers(set, 'northwind-skills').sort()).toEqual(['agent:review:reviewer', 'agent:writing:reviewer', 'skill:review:checklist', 'skill:writing:draft', 'skill:writing:publish']);
});
test('Prefixed marketplace', async () => {
  const set = await zoned(['marketplace:northwind-skills', 'northwind-skills']);
  expect(zoneKey(set, 'marketplace:northwind-skills', pageFileName)).toBe(zoneKey(set, 'northwind-skills', pageFileName));
  expect(errorsOf(set)).toEqual([expect.objectContaining({ field: 'spec.zones[1].name', message: 'Duplicate zone name' })]);
});
test('Loose zone', async () => {
  const set = await zoned(['loose']);
  expect(errorsOf(set)).toEqual([]); expect(zoneMembers(set, 'loose')).toEqual(['skill:notes']);
});
test('Zone that is not a playbook', async () => {
  const set = await zoned(['draft', 'marketplace:missing']);
  expect(errorsOf(set).map(p => [p.field, p.message])).toEqual([
    ['spec.zones[0].name', 'Zone must name a marketplace, a playbook of the set or loose; draft is not one'],
    ['spec.zones[1].name', 'No marketplace named missing in the set']]);
  expect(zoneMembers(set, 'draft')).toEqual([]);
  expect(set.map.layout?.spec.stations).toHaveProperty(['skill:draft']);
});
test('Playbook and marketplace with one name', async () => {
  const both = await read(skillSet({ ...MARKET, 'loose/release/SKILL.md': playbook('release', 'notes'), [`other/${MANIFEST}`]: manifest('release', 'tools'), 'other/plugins/tools/skills/hammer/SKILL.md': skill('hammer'),
    [`loose/${MAP}`]: docs(layout({ 'skill:notes': [0, 0] }, ['release', 'playbook:release', 'marketplace:release'])) }), [...FOLDERS, 'other']);
  expect(errorsOf(both)).toEqual([expect.objectContaining({ field: 'spec.zones[0].name', message: 'Zone release is both a playbook and a marketplace; write playbook:release or marketplace:release' })]);
  expect(zoneMembers(both, 'playbook:release')).toEqual(['playbook:release', 'skill:notes']);
  expect(zoneMembers(both, 'marketplace:release')).toEqual(['skill:tools:hammer']);
});

test('Marketplace named like an ambiguous skill', async () => {
  const root = skillSet({ [`m/${MANIFEST}`]: manifest('review', 'a', 'b'), 'm/plugins/a/skills/review/SKILL.md': skill('review'), 'm/plugins/b/skills/review/SKILL.md': skill('review'),
    [`m/${MAP}`]: docs(layout({ 'skill:a:review': [0, 0], 'skill:b:review': [2, 0] }, ['review']), stops('go', ['skill:a:review', 'skill:b:review'])) });
  const set = await read(root, ['m']);
  expect(errorsOf(set)).toEqual([]);
  expect(buildSkillsMapModel(set).zones.map(z => z.name)).toEqual(['marketplace--review']);
});
test('Marketplace zones', async () => {
  const root = skillSet({ ...MARKET, [`other/${MANIFEST}`]: manifest('northwind-extra', 'audit'), 'other/plugins/audit/skills/trail/SKILL.md': skill('trail'),
    [`loose/${MAP}`]: docs(layout({ 'skill:draft': [0, 0], 'skill:trail': [2, 0], 'skill:publish': [4, 0] }, ['northwind-skills', 'northwind-extra']), stops('audit', ['skill:draft', 'skill:trail', 'skill:publish'])) });
  const model = buildSkillsMapModel(await read(root, [...FOLDERS, 'other']));
  expect(model.zones.map(z => z.name)).toEqual(['marketplace--northwind-skills', 'marketplace--northwind-extra']);
  const zones = (name: string) => model.stations.find(s => s.name === name)!.zones;
  expect(zones('writing:draft')).toEqual(['marketplace--northwind-skills']);
  expect(zones('audit:trail')).toEqual(['marketplace--northwind-extra']);
});
test('Item in a marketplace and a playbook zone', async () => {
  const root = skillSet({ ...MARKET, 'loose/release/SKILL.md': playbook('release', 'writing:draft'),
    [`loose/${MAP}`]: docs(layout({ 'skill:draft': [0, 0], 'skill:publish': [2, 0] }, ['northwind-skills', 'release']), stops('ship', ['skill:draft', 'skill:publish'])) });
  const set = await read(root, FOLDERS);
  expect(errorsOf(set)).toEqual([]);
  expect(buildSkillsMapModel(set).stations.find(s => s.name === 'writing:draft')!.zones).toEqual(['marketplace--northwind-skills', 'release']);
});

test('Filter label', async () => {
  const label = async (zones: string[], extra: Record<string, string> = {}) => buildSkillsData(await zoned(zones, extra)).data.map.zoneLabel;
  expect(await label(['northwind-skills', 'loose'])).toBe('Marketplace');
  expect(await label(['playbook:release'], { 'loose/release/SKILL.md': playbook('release', 'notes') })).toBe('Playbook');
  expect(await label(['northwind-skills', 'playbook:release'], { 'loose/release/SKILL.md': playbook('release', 'notes') })).toBe('Zone');
});
