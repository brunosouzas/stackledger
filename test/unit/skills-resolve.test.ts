/** Name resolution across plugins (skill-source spec: Name resolution, Resolved relations, Ambiguous
 * names, Declared relations, Preloaded skills of an agent, Skill references, Playbook zones). Run npm test.
 * Fixtures are fictitious Northwind marketplaces in temporary folders.
 */
import { test, expect } from 'vitest';
import { readSkillSet } from '../../src/skills/source.js';
import { zoneMembers } from '../../src/skills/lines.js';
import { buildSkillsMapModel } from '../../src/skills/metro.js';
import { agent, playbook, skill, skillSet } from '../skills-helpers.js';

const MANIFEST = '.claude-plugin/marketplace.json';
const market = (...plugins: string[]) => JSON.stringify({ name: 'northwind', plugins: plugins.map(name => ({ name, source: `./plugins/${name}` })) });
const read = (files: Record<string, string>) => readSkillSet([], { cwd: skillSet(files) });
const LINE = (name: string, stops: string[]) => `apiVersion: stackledger/v1alpha1\nkind: Line\nmetadata:\n  name: ${name}\nspec:\n  color: "#E40026"\n  stops: [${stops.map(stop => JSON.stringify(stop)).join(', ')}]\n`;
const errors = (set: { problems: { severity: string }[] }) => set.problems.filter(p => p.severity === 'error');
const BOTH = { [MANIFEST]: market('writing', 'review'), 'plugins/writing/skills/draft/SKILL.md': skill('draft'), 'plugins/review/skills/draft/SKILL.md': skill('draft') };
const messages = (set: { problems: { message: string }[] }) => set.problems.map(p => p.message);

test('Own plugin first', async () => {
  const set = await read({ ...BOTH, 'plugins/writing/skills/publish/SKILL.md': playbook('publish', 'draft') });
  expect(set.problems).toEqual([]);
  expect(set.skills.find(s => s.name === 'writing:publish')!.skills).toEqual(['writing:draft']);
});

test('Plain name from outside', async () => {
  // The marketplace root is the given folder, so a loose folder is a second given folder.
  const both = await readSkillSet(['.', 'tools'], { cwd: skillSet({ [MANIFEST]: market('writing'), 'plugins/writing/skills/draft/SKILL.md': skill('draft'), 'tools/release/SKILL.md': playbook('release', 'draft') }) });
  expect(both.skills.find(s => s.name === 'release')!.skills).toEqual(['writing:draft']);
  expect(both.problems).toEqual([]);
});

test('Qualified name', async () => {
  const set = await readSkillSet(['.', 'tools'], { cwd: skillSet({ ...BOTH, 'tools/release/SKILL.md': playbook('release', 'review:draft') }) });
  expect(set.skills.find(s => s.name === 'release')!.skills).toEqual(['review:draft']);
  expect(set.problems).toEqual([]);
});

test('Loose item wins over plugin items', async () => {
  const set = await readSkillSet(['.', 'tools'], { cwd: skillSet({ [MANIFEST]: market('writing'), 'plugins/writing/skills/draft/SKILL.md': skill('draft'), 'tools/draft/SKILL.md': skill('draft'), 'tools/release/SKILL.md': playbook('release', 'draft') }) });
  expect(set.skills.find(s => s.name === 'release')!.skills).toEqual(['draft']);
});

test('Ambiguous name', async () => {
  const set = await readSkillSet(['.', 'tools'], { cwd: skillSet({ ...BOTH, 'tools/release/SKILL.md': playbook('release', 'draft') }) });
  expect(set.problems).toMatchObject([{ path: 'tools/release/SKILL.md', severity: 'error', field: 'metadata.stackledger-skills',
    message: 'Skill draft is ambiguous: it matches review:draft, writing:draft; use the qualified name' }]);
});

test('Agent preload ambiguity', async () => {
  const set = await readSkillSet(['.', 'tools'], { cwd: skillSet({ ...BOTH, 'tools/agents/helper.md': agent('helper', 'skills:\n  - draft\n') }) });
  expect(set.problems).toMatchObject([{ severity: 'warning', field: 'skills[0]' }]);
  expect(set.summary.errors).toBe(0);
  expect(set.agents[0]!.preloads).toEqual(['draft']);
});

test('Preload from the agent\'s plugin', async () => {
  const set = await read({ ...BOTH, 'plugins/review/agents/reviewer.md': agent('reviewer', 'skills:\n  - draft\n') });
  expect(set.problems).toEqual([]);
  expect(set.agents[0]!.preloads).toEqual(['review:draft']);
});

test('Qualified and plain name of one item', async () => {
  const set = await readSkillSet(['.', 'tools'], { cwd: skillSet({ [MANIFEST]: market('writing'), 'plugins/writing/skills/draft/SKILL.md': skill('draft'), 'tools/release/SKILL.md': playbook('release', 'draft writing:draft') }) });
  expect(set.problems).toMatchObject([{ severity: 'warning', message: 'writing:draft is listed more than once' }]);
  expect(set.skills.find(s => s.name === 'release')!.skills).toEqual(['writing:draft']);
});

test('Missing name next to a qualified one', async () => {
  const set = await read({ ...BOTH, 'plugins/writing/skills/publish/SKILL.md': playbook('publish', 'nope review:draft') });
  expect(messages(set)).toEqual(['Skill nope is not in the set']);
});

test('Playbook listing itself by its plain name', async () => {
  const set = await read({ [MANIFEST]: market('writing'), 'plugins/writing/skills/publish/SKILL.md': playbook('publish', 'publish') });
  expect(messages(set)).toEqual(['writing:publish lists itself']);
});

test('Qualified stop', async () => {
  const set = await read({ ...BOTH, 'stackledger-skills.yaml': LINE('ship', ['skill:writing:draft', 'skill:review:draft']) });
  expect(errors(set)).toEqual([]);
  expect(set.map.lines).toHaveLength(1);
  expect(buildSkillsMapModel(set).lines[0]!.stops).toEqual(['skill:writing--draft', 'skill:review--draft']);
});

test('Ambiguous plain stop', async () => {
  const set = await read({ ...BOTH, 'stackledger-skills.yaml': LINE('ship', ['skill:draft', 'skill:writing:draft']) });
  expect(errors(set)).toMatchObject([{ field: 'spec.stops[0]', severity: 'error', message: 'skill draft is ambiguous: it matches review:draft, writing:draft; use the qualified name' }]);
});

test('Plain and qualified stops of one item', async () => {
  const set = await read({ [MANIFEST]: market('writing'), 'plugins/writing/skills/draft/SKILL.md': skill('draft'), 'plugins/writing/skills/edit/SKILL.md': skill('edit'),
    'stackledger-skills.yaml': LINE('ship', ['skill:draft', 'skill:edit', 'skill:writing:draft']) });
  expect(errors(set)).toMatchObject([{ field: 'spec.stops[2]', message: 'Item is visited more than once' }]);
});

test('Wrong kind of a plugin item', async () => {
  const set = await read({ [MANIFEST]: market('writing'), 'plugins/writing/skills/publish/SKILL.md': playbook('publish'), 'stackledger-skills.yaml': LINE('ship', ['skill:publish']) });
  expect(messages(set)).toContain('No skill named publish; publish is a playbook');
});

test('Zone by a plain name', async () => {
  const files = { [MANIFEST]: market('writing'), 'plugins/writing/skills/draft/SKILL.md': skill('draft'), 'plugins/writing/skills/publish/SKILL.md': playbook('publish', 'draft') };
  const set = await read(files);
  expect(zoneMembers(set, 'publish')).toEqual(['playbook:writing:publish', 'skill:writing:draft']);
  expect(zoneMembers(set, 'writing:publish')).toEqual(['playbook:writing:publish', 'skill:writing:draft']);
  expect(zoneMembers(set, 'draft')).toEqual([]);
});

test('Only the kind named', async () => {
  const set = await read({ [MANIFEST]: market('review', 'writing'), 'plugins/review/agents/reviewer.md': agent('reviewer'), 'plugins/review/skills/x/SKILL.md': playbook('x', 'reviewer'),
    'plugins/writing/skills/reviewer/SKILL.md': skill('reviewer') });
  expect(set.problems).toEqual([]);
  expect(set.skills.find(s => s.name === 'review:x')!.skills).toEqual(['writing:reviewer']);
});

test('Item placed twice under two spellings', async () => {
  const layout = (stations: string[]) => `apiVersion: stackledger/v1alpha1\nkind: MapLayout\nmetadata:\n  name: skills\nspec:\n  stations:\n${stations.map((s, i) => `    ${JSON.stringify(s)}: [${i * 2}, 0]\n`).join('')}`;
  const set = await read({ [MANIFEST]: market('writing'), 'plugins/writing/skills/draft/SKILL.md': skill('draft'), 'stackledger-skills.yaml': layout(['skill:draft', 'skill:writing:draft']) });
  expect(errors(set)).toMatchObject([{ message: expect.stringContaining('already placed') }]);
});
