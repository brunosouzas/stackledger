/** Marketplace roots, plugins and qualified names (skill-source spec: Marketplace root, Marketplace
 * manifest, Plugin entries, Plugin sources, Remote plugins, Plugin contents, Plugin manifest,
 * Qualified names, Same name in two plugins). Run npm test. Fixtures are fictitious Northwind
 * marketplaces in temporary folders (test/skills-helpers.ts).
 */
import { test, expect } from 'vitest';
import { readSkillSet } from '../../src/skills/source.js';
import { agent, link, playbook, skill, skillSet } from '../skills-helpers.js';

const manifest = (plugins: unknown[], name: unknown = 'northwind') => JSON.stringify({ name, plugins });
const entry = (name: string, source: unknown = `./plugins/${name}`) => ({ name, source });
const MANIFEST = '.claude-plugin/marketplace.json';
const read = (root: string, folders: string[] = []) => readSkillSet(folders, { cwd: root });
const names = (set: { skills: { name: string }[] }) => set.skills.map(item => item.name);
const agentNames = (set: { agents: { name: string }[] }) => set.agents.map(item => item.name);

const TWO_PLUGINS = {
  [MANIFEST]: manifest([entry('writing'), entry('review')]),
  'plugins/writing/skills/draft/SKILL.md': skill('draft'),
  'plugins/writing/agents/reviewer.md': agent('reviewer'),
  'plugins/review/skills/checklist/SKILL.md': skill('checklist'),
  'plugins/review/agents/reviewer.md': agent('reviewer'),
};

test('Marketplace read as one set', async () => {
  const set = await read(skillSet(TWO_PLUGINS));
  expect(set.problems).toEqual([]);
  expect(names(set)).toEqual(['writing:draft', 'review:checklist']);
  expect(agentNames(set)).toEqual(['writing:reviewer', 'review:reviewer']);
  expect(set.skills[0]).toMatchObject({ plain: 'draft', plugin: 'writing', marketplace: 'northwind' });
  expect(set.summary).toMatchObject({ skills: 2, agents: 2, errors: 0 });
});

test('Loose folder', async () => {
  const set = await read(skillSet({ 'skills/writer/SKILL.md': skill('writer') }));
  expect(set.skills[0]).toMatchObject({ name: 'writer', plain: 'writer' });
  expect(set.skills[0]!.plugin).toBeUndefined();
  expect(set.problems).toEqual([]);
});

test('Other folders of the root are not read', async () => {
  const set = await read(skillSet({ ...TWO_PLUGINS, 'templates/skill/SKILL.md': skill('template'), 'agents/stray.md': agent('stray') }));
  expect(names(set)).toEqual(['writing:draft', 'review:checklist']);
  expect(agentNames(set)).not.toContain('stray');
  expect(set.problems).toEqual([]);
});

test('Ignore file', async () => {
  const set = await read(skillSet({ ...TWO_PLUGINS, '.stackledgerignore': 'plugins/review/\n' }));
  expect(names(set)).toEqual(['writing:draft']);
  expect(set.ignored).toEqual(['plugins/review']);
  expect(set.summary.ignored).toBe(1);
});

test('Marketplace given by path keeps display paths', async () => {
  const root = skillSet({ 'market/.claude-plugin/marketplace.json': manifest([entry('writing', './plugins/writing')]), 'market/plugins/writing/skills/draft/SKILL.md': skill('draft') });
  const set = await read(root, ['market']);
  expect(set.skills[0]!.path).toBe('market/plugins/writing/skills/draft/SKILL.md');
  expect(set.skills[0]!.files[0]!.below).toBe('plugins/writing/skills/draft/SKILL.md');
});

test('Invalid manifest', async () => {
  const set = await read(skillSet({ [MANIFEST]: '{ not json', 'plugins/writing/skills/draft/SKILL.md': skill('draft') }));
  expect(set.problems.map(p => [p.path, p.message])).toEqual([[MANIFEST, 'Marketplace manifest is not valid JSON']]);
  expect(set.skills).toEqual([]);
});

test.each([
  ['not an object', '[]', 'Marketplace manifest must be a JSON object'],
  ['no name', '{"plugins":[]}', 'Marketplace manifest needs a name'],
  ['no plugins list', '{"name":"n"}', 'Marketplace manifest needs a plugins list'],
])('Manifest %s', async (_label, text, message) => {
  const set = await read(skillSet({ [MANIFEST]: text }));
  expect(set.problems.map(p => p.message)).toContain(message);
});

test('Marketplace name that is not a name', async () => {
  const set = await read(skillSet({ [MANIFEST]: manifest([entry('writing')], 'North wind <b>'), 'plugins/writing/skills/draft/SKILL.md': skill('draft') }));
  expect(set.problems.map(p => p.message)).toEqual(['Marketplace name must be lowercase letters and digits with hyphens between them']);
});

test('All plugins remote', async () => {
  const set = await read(skillSet({ [MANIFEST]: manifest([entry('external', { source: 'github', repo: 'northwind/external' })]) }));
  expect(set.problems.map(p => [p.severity, p.path])).toEqual([['error', '.'], ['warning', MANIFEST]]);
});

test('Source of another type', async () => {
  const set = await read(skillSet({ ...TWO_PLUGINS, [MANIFEST]: manifest([entry('writing', ['./plugins/writing']), entry('review', 7)]) }));
  expect(set.problems.filter(p => p.severity === 'error')).toHaveLength(2);
  expect(set.skills).toEqual([]);
});

test('Plugin walk order is the manifest order', async () => {
  const set = await read(skillSet({ ...TWO_PLUGINS, [MANIFEST]: manifest([entry('review'), entry('writing')]) }));
  expect(names(set)).toEqual(['review:checklist', 'writing:draft']);
});

test('Manifest with a secret', async () => {
  const set = await read(skillSet({ [MANIFEST]: manifest([entry('writing')], '4111111111111111'), 'plugins/writing/skills/draft/SKILL.md': skill('draft') }));
  expect(set.problems.filter(p => p.severity === 'error' && p.path === MANIFEST)).toHaveLength(1);
  expect(JSON.stringify(set.problems)).not.toContain('4111111111111111');
});

test('Duplicate plugin name', async () => {
  const set = await read(skillSet({ ...TWO_PLUGINS, [MANIFEST]: manifest([entry('writing'), entry('writing', './plugins/review')]) }));
  expect(set.problems.map(p => p.message)).toContain('Plugin writing is listed more than once; the later entry is not read');
  expect(names(set)).toEqual(['writing:draft']);
});

test('Plugin name not a name', async () => {
  const set = await read(skillSet({ ...TWO_PLUGINS, [MANIFEST]: manifest([entry('Writing Tools', './plugins/writing')]) }));
  expect(set.problems.filter(p => p.severity === 'error')).toHaveLength(1);
  expect(set.skills).toEqual([]);
});

test('Entry without a source', async () => {
  const set = await read(skillSet({ ...TWO_PLUGINS, [MANIFEST]: manifest([{ name: 'writing' }, entry('review')]) }));
  expect(set.problems.map(p => p.message)).toContain('Plugin writing has no source; not read');
  expect(names(set)).toEqual(['review:checklist']);
});

test('Too many plugins', async () => {
  const files: Record<string, string> = { ...TWO_PLUGINS };
  const plugins = Array.from({ length: 501 }, (_, index) => { files[`plugins/p${index}/skills/s/SKILL.md`] = skill('s'); return entry(`p${index}`); });
  const set = await read(skillSet({ ...files, [MANIFEST]: manifest(plugins) }));
  expect(set.problems.filter(p => p.message.includes('over the limit'))).toHaveLength(1);
  expect(set.skills).toHaveLength(500);
  expect(names(set)).not.toContain('p500:s');
});

test('Remote plugin', async () => {
  const set = await read(skillSet({ ...TWO_PLUGINS, [MANIFEST]: manifest([entry('writing'), entry('external', { source: 'github', repo: 'northwind/external' })]) }));
  const warnings = set.problems.filter(p => p.severity === 'warning');
  expect(warnings.map(p => p.message)).toEqual(['Plugin external has a remote source; not read (stackledger makes no network call)']);
  expect(set.summary.errors).toBe(0);
  expect(names(set)).toEqual(['writing:draft']);
});

test('Source outside the marketplace', async () => {
  const root = skillSet({ 'market/.claude-plugin/marketplace.json': manifest([entry('escape', './../elsewhere')]), 'elsewhere/skills/x/SKILL.md': skill('x') });
  const set = await read(root, ['market']);
  expect(set.problems.map(p => p.message)).toContain('Plugin escape source is outside the marketplace; not read');
  expect(set.skills).toEqual([]);
});

test('Source through a link that leaves the root', async () => {
  const root = skillSet({ 'market/.claude-plugin/marketplace.json': manifest([entry('escape', './plugins/escape')]), 'elsewhere/skills/x/SKILL.md': skill('x'),
    'market/plugins/escape': link('elsewhere') });
  const set = await read(root, ['market']);
  expect(set.problems.map(p => p.message)).toContain('Plugin escape source is outside the marketplace; not read');
  expect(set.skills).toEqual([]);
});

test('Source without the leading ./', async () => {
  const set = await read(skillSet({ ...TWO_PLUGINS, [MANIFEST]: manifest([entry('writing', 'plugins/writing')]) }));
  expect(set.problems.filter(p => p.severity === 'error')).toHaveLength(1);
  expect(set.skills).toEqual([]);
});

test('Missing plugin folder', async () => {
  const set = await read(skillSet({ ...TWO_PLUGINS, [MANIFEST]: manifest([entry('gone'), entry('review')]) }));
  expect(set.problems.map(p => p.message)).toContain('Plugin gone source folder was not found; not read');
  expect(names(set)).toEqual(['review:checklist']);
});

test('Root as the plugin', async () => {
  const set = await read(skillSet({ [MANIFEST]: manifest([entry('solo', './')]), 'skills/writer/SKILL.md': skill('writer'), 'agents/helper.md': agent('helper') }));
  expect(set.problems).toEqual([]);
  expect(names(set)).toEqual(['solo:writer']);
  expect(agentNames(set)).toEqual(['solo:helper']);
});

test('Plugin listed twice is read once', async () => {
  const set = await read(skillSet({ ...TWO_PLUGINS, [MANIFEST]: manifest([entry('writing'), entry('again', './plugins/writing')]) }));
  expect(names(set)).toEqual(['writing:draft']);
  expect(set.problems).toEqual([]);
});

test('Agents of a plugin', async () => {
  const set = await read(skillSet(TWO_PLUGINS));
  expect(set.agents.find(item => item.name === 'review:reviewer')).toMatchObject({ plugin: 'review', marketplace: 'northwind', plain: 'reviewer' });
});

test('Grouped skills in a plugin', async () => {
  const set = await read(skillSet({ [MANIFEST]: manifest([entry('dev')]), 'plugins/dev/skills/java/spec/SKILL.md': skill('spec') }));
  expect(names(set)).toEqual(['dev:spec']);
});

test('Name differs in plugin.json', async () => {
  const set = await read(skillSet({ ...TWO_PLUGINS, 'plugins/review/.claude-plugin/plugin.json': '{"name":"code-review"}' }));
  const warnings = set.problems.filter(p => p.severity === 'warning');
  expect(warnings).toHaveLength(1);
  expect(warnings[0]!.path).toBe('plugins/review/.claude-plugin/plugin.json');
  expect(names(set)).toContain('review:checklist');
});

test('Plugin.json that is not JSON', async () => {
  const set = await read(skillSet({ ...TWO_PLUGINS, 'plugins/review/.claude-plugin/plugin.json': 'nope' }));
  expect(set.problems.map(p => [p.severity, p.message])).toEqual([['warning', 'Plugin manifest is not valid JSON']]);
});

test('Empty plugin', async () => {
  const set = await read(skillSet({ ...TWO_PLUGINS, 'plugins/review/skills/checklist/SKILL.md': '', [MANIFEST]: manifest([entry('writing'), entry('hollow', './plugins/hollow')]), 'plugins/hollow/README.md': 'x' }));
  expect(set.problems.map(p => p.message)).toContain('Plugin hollow holds no skill and no agent');
});

test('Qualified name in problems', async () => {
  const set = await read(skillSet({ [MANIFEST]: manifest([entry('writing')]), 'plugins/writing/skills/publish/SKILL.md': playbook('publish', 'ghost') }));
  expect(set.problems).toMatchObject([{ path: 'plugins/writing/skills/publish/SKILL.md', severity: 'error', message: 'Skill ghost is not in the set' }]);
});

test('Same name in two plugins', async () => {
  const set = await read(skillSet(TWO_PLUGINS));
  expect(agentNames(set)).toEqual(['writing:reviewer', 'review:reviewer']);
  expect(set.summary.agents).toBe(2);
});

test('Duplicate inside one plugin', async () => {
  const set = await read(skillSet({ [MANIFEST]: manifest([entry('writing')]), 'plugins/writing/agents/a.md': agent('reviewer'), 'plugins/writing/agents/b.md': agent('reviewer') }));
  expect(agentNames(set)).toEqual(['writing:reviewer']);
  expect(set.problems).toMatchObject([{ path: 'plugins/writing/agents/b.md', severity: 'error', message: 'Name writing:reviewer is already used by plugins/writing/agents/a.md' }]);
});

test('Read-only and listing order do not matter', async () => {
  const root = skillSet(TWO_PLUGINS);
  const reversed = await readSkillSet(['.'], { cwd: root, list: async path => (await (await import('node:fs/promises')).readdir(path)).reverse() });
  expect(names(reversed)).toEqual(names(await read(root)));
});

test('Two plugin names that are not names give two errors', async () => {
  const set = await read(skillSet({ ...TWO_PLUGINS, [MANIFEST]: manifest([entry('Bad One', './plugins/writing'), entry('Bad Two', './plugins/review')]) }));
  expect(set.problems.filter(p => p.severity === 'error')).toHaveLength(2);
});

test('Manifest over the limit', async () => {
  const set = await read(skillSet({ [MANIFEST]: ' '.repeat(1024 * 1024 + 1) }));
  expect(set.problems.map(p => [p.path, p.message])).toEqual([[MANIFEST, 'File is larger than 1 MiB; not read']]);
});

test('Plugin.json over the limit and with a secret', async () => {
  const big = await read(skillSet({ ...TWO_PLUGINS, 'plugins/review/.claude-plugin/plugin.json': ' '.repeat(1024 * 1024 + 1) }));
  expect(big.problems.map(p => p.severity)).toEqual(['warning']);
  const secret = await read(skillSet({ ...TWO_PLUGINS, 'plugins/review/.claude-plugin/plugin.json': '{"name":"review","description":"4111111111111111"}' }));
  expect(secret.problems.map(p => p.severity)).toEqual(['error']);
  expect(JSON.stringify(secret.problems)).not.toContain('4111111111111111');
});

test('Ignore file and map file inside a plugin have no effect', async () => {
  const set = await read(skillSet({ ...TWO_PLUGINS, 'plugins/review/.stackledgerignore': '*\n', 'plugins/review/stackledger-skills.yaml': 'not: a map\n' }));
  expect(names(set)).toEqual(['writing:draft', 'review:checklist']);
  expect(set.problems).toEqual([]);
});

test('A plugin skills folder that links outside the marketplace is not read', async () => {
  const root = skillSet({ 'market/.claude-plugin/marketplace.json': manifest([entry('w')]), 'market/plugins/w/skills': link('outside/skills'), 'market/plugins/w/agents': link('outside/agents'),
    'outside/skills/leaked/SKILL.md': skill('leaked'), 'outside/agents/spy.md': agent('spy') });
  const set = await read(root, ['market']);
  expect(set.skills).toEqual([]); expect(set.agents).toEqual([]);
  const messages = set.problems.map(p => p.message);
  expect(messages).toContain('Plugin w skills folder leaves the marketplace; not read');
  expect(messages).toContain('Plugin w agents folder leaves the marketplace; not read');
});
