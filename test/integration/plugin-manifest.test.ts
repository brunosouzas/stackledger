/** The repository is its own Claude Code plugin marketplace: .claude-plugin/marketplace.json lists one
 * plugin whose root is the repository, so its skills/ folder is the one the npm package ships
 * (README, Agent skills plugin). Run npm run build && npm test.
 */
import { expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { run } from './helpers.js';

const json = (path: string) => JSON.parse(readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')) as Record<string, unknown>;
const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;

test('Marketplace manifest lists the one plugin at the repository root', () => {
  const market = json('.claude-plugin/marketplace.json') as { name: string; owner: { name: string }; plugins: Array<{ name: string; source: string; description: string }> };
  expect(market.name).toMatch(NAME);
  expect(market.owner.name).toBeTruthy();
  expect(market.plugins).toHaveLength(1);
  expect(market.plugins[0]?.name).toBe('stackledger');
  expect(market.plugins[0]?.source).toBe('./');
  expect(market.plugins[0]?.description).toBeTruthy();
});

test('Plugin manifest names the plugin and matches the package', () => {
  const plugin = json('.claude-plugin/plugin.json');
  const pkg = json('package.json');
  expect(plugin.name).toBe('stackledger');
  expect(plugin.license).toBe(pkg.license);
  expect(plugin.description).toBeTruthy();
  // No version here: release-please owns the package version, and a second one would drift.
  expect(plugin).not.toHaveProperty('version');
});

test('The set the plugin ships passes stackledger skills validate with no problem', () => {
  const result = run(['skills', 'validate', '.', '--json']);
  expect(result.status).toBe(0);
  const out = JSON.parse(result.stdout) as { problems: unknown[]; summary: { skills: number; errors: number; warnings: number } };
  expect(out.problems).toEqual([]);
  expect(out.summary).toMatchObject({ skills: 2, errors: 0, warnings: 0 });
});

test('The plugin adds nothing to the npm package', () => {
  const files = json('package.json').files as string[];
  expect(files).toContain('skills');
  expect(files.some((f) => f.includes('claude-plugin') || f.startsWith('plugins'))).toBe(false);
});
