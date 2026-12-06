/** A marketplace root through the built CLI (skill-source: Marketplace root; skills-map-command: Plugin on
 * item pages, Qualified page file names, Inputs the map folder must not touch; build-command: Output
 * folder and the skill set; skills-site: Plugin on skills pages). Run npm run build && npm test.
 * Uses examples/northwind-marketplace, a fictitious marketplace.
 */
import { afterAll, expect, test } from 'vitest';
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from './helpers.js';
import { skillSet } from '../skills-helpers.js';
import { agent, link, skill } from '../skills-helpers.js';

const MARKET = 'examples/northwind-marketplace';
const temp = realpathSync(mkdtempSync(join(tmpdir(), 'stackledger-marketplace-')));
afterAll(() => rmSync(temp, { recursive: true, force: true }));

test('Marketplace read as one set', () => {
  const result = run(['skills', 'validate', MARKET]);
  expect(result.status).toBe(0);
  expect(result.stdout).toContain('Plugin external has a remote source; not read');
  expect(result.stdout).toContain('skills: 2, playbooks: 1, agents: 2, rules: 0, ignored: 0, errors: 0, warnings: 1');
});

test('Agents with one name in two plugins get two pages', () => {
  const out = join(temp, 'map');
  const result = run(['skills', 'map', MARKET, '--out', out]);
  expect(result.status).toBe(0);
  for (const plugin of ['writing', 'review']) {
    const page = readFileSync(join(out, 'agents', `${plugin}--reviewer.md`), 'utf8');
    expect(page).toContain(`# ${plugin}:reviewer`);
    expect(page).toContain(`Plugin: ${plugin}`);
    expect(page).toContain('Marketplace: northwind-skills');
  }
  expect(run(['skills', 'map', MARKET, '--out', out, '--check']).status).toBe(0);
});

test('Loose skill page has no plugin line', () => {
  const root = skillSet({ 'skills/writer/SKILL.md': skill('writer') });
  const out = join(root, 'map');
  expect(run(['skills', 'map', 'skills', '--out', out], root).status).toBe(0);
  expect(readFileSync(join(out, 'skills', 'writer.md'), 'utf8')).not.toContain('Plugin:');
});

test('Output in a plugin\'s agents folder', () => {
  const root = skillSet({ '.claude-plugin/marketplace.json': '{"name":"northwind","plugins":[{"name":"review","source":"./plugins/review"}]}',
    'plugins/review/agents/reviewer.md': agent('reviewer'), 'plugins/review/skills/checklist/SKILL.md': skill('checklist') });
  const result = run(['skills', 'map', '.', '--out', 'plugins/review/agents/map'], root);
  expect(result.status).toBe(2);
  expect(existsSync(join(root, 'plugins/review/agents/map'))).toBe(false);
});

test('Site pages of the same-named agents', () => {
  const out = join(temp, 'site');
  const result = run(['build', 'examples/northwind', '--out', out, '--date', '2027-06-01', '--skills', MARKET]);
  expect(result.status).toBe(0);
  for (const view of ['full', 'staff']) {
    for (const plugin of ['writing', 'review']) {
      const file = join(out, view, 'agents', `${plugin}--reviewer`, 'index.html');
      expect(existsSync(file)).toBe(true);
      expect(readFileSync(file, 'utf8')).toContain('data-plugin');
    }
  }
}, 240_000);

test('A linked agent file does not block an output folder', () => {
  const root = skillSet({ 'repo/skills/writer/SKILL.md': skill('writer'), 'repo/reviewer-agent.md': agent('reviewer'), 'repo/agents/reviewer.md': link('repo/reviewer-agent.md') });
  const result = run(['skills', 'map', '.', '--out', 'docs/skills-map'], join(root, 'repo'));
  expect(result.stderr).not.toContain('agents folder');
  expect(result.status).toBe(0);
});

test('Build output in a plugin\'s agents folder', () => {
  const root = skillSet({ '.claude-plugin/marketplace.json': '{"name":"northwind","plugins":[{"name":"review","source":"./plugins/review"}]}',
    'plugins/review/agents/reviewer.md': agent('reviewer'), 'plugins/review/skills/checklist/SKILL.md': skill('checklist') });
  const result = run(['build', join(process.cwd(), 'examples/northwind'), '--out', 'plugins/review/agents/site', '--date', '2027-06-01', '--skills', '.'], root);
  expect(result.status).toBe(2);
  expect(existsSync(join(root, 'plugins/review/agents/site'))).toBe(false);
});
