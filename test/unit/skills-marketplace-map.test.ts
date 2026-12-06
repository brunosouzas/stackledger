/** Page file names and pages of plugin items (skills-map-command spec: Qualified page file names, Plugin
 * on item pages; skills-site: Plugin on skills pages). Run npm test.
 */
import { test, expect } from 'vitest';
import { readSkillSet } from '../../src/skills/source.js';
import { buildGraph } from '../../src/skills/graph.js';
import { pageFileName, pagePath } from '../../src/skills/mermaid.js';
import { buildSkillsData } from '../../src/site/skills-data.js';
import { agent, skill, skillSet } from '../skills-helpers.js';

test('Qualified name', () => {
  expect(pageFileName('writing:draft')).toBe('writing--draft');
  expect(pagePath({ kind: 'agent', name: 'review:reviewer' })).toBe('agents/review--reviewer.md');
});
test('Qualified name with an invalid part', () => {
  expect(pageFileName('writing:Draft')).toBe(`_${Buffer.from('writing:Draft').toString('hex')}`);
});
test('A qualified name over 64 characters keeps to the hexadecimal form', () => {
  expect(pageFileName(`${'a'.repeat(40)}:${'b'.repeat(40)}`).length).toBeLessThanOrEqual(64);
  expect(pageFileName(`${'a'.repeat(40)}:${'b'.repeat(40)}`).startsWith('_')).toBe(true);
});
test('A qualified form never equals a loose name', () => {
  expect(pageFileName('a:b')).not.toBe(pageFileName('a-b'));
});

const files = { '.claude-plugin/marketplace.json': '{"name":"northwind","plugins":[{"name":"writing","source":"./plugins/writing"},{"name":"review","source":"./plugins/review"}]}',
  'plugins/writing/agents/reviewer.md': agent('reviewer'), 'plugins/review/agents/reviewer.md': agent('reviewer'), 'plugins/review/skills/draft/SKILL.md': skill('draft') };

test('Plugin on the graph and the site data', async () => {
  const set = await readSkillSet([], { cwd: skillSet(files) });
  const graph = buildGraph(set);
  expect(graph.nodes.map(node => [node.name, node.plugin, node.marketplace])).toEqual([
    ['review:draft', 'review', 'northwind'], ['review:reviewer', 'review', 'northwind'], ['writing:reviewer', 'writing', 'northwind']]);
  const { data } = buildSkillsData(set);
  const pages = data.items.filter(item => item.kind === 'agent');
  expect(pages.map(item => [item.file, item.plugin, item.marketplace])).toEqual([
    ['review--reviewer', 'review', 'northwind'], ['writing--reviewer', 'writing', 'northwind']]);
});
test('Loose item has no plugin', async () => {
  const set = await readSkillSet([], { cwd: skillSet({ 'skills/writer/SKILL.md': skill('writer') }) });
  expect(buildGraph(set).nodes[0]).not.toHaveProperty('plugin');
  expect(buildSkillsData(set).data.items[0]).not.toHaveProperty('plugin');
});
