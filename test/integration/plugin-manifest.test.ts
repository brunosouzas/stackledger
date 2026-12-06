/** The repository is its own Claude Code plugin marketplace: .claude-plugin/marketplace.json lists one
 * plugin in plugins/stackledger/, whose skills/ is a link to the repository's skills/ folder, the one
 * the npm package ships. The plugin is not the repository root, so Claude Code does not install the
 * package's npm dependencies into its cache (README, Install the skills as a Claude Code plugin).
 * Run npm run build && npm test.
 */
import { expect, test } from 'vitest';
import { existsSync, lstatSync, readFileSync, readlinkSync } from 'node:fs';
import { run } from './helpers.js';

const json = (path: string) => JSON.parse(readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8')) as Record<string, unknown>;
const exists = (path: string) => existsSync(new URL(`../../${path}`, import.meta.url));
const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;

test('Marketplace manifest lists the one plugin, in its own folder', () => {
  const market = json('.claude-plugin/marketplace.json') as { name: string; owner: { name: string }; plugins: Array<{ name: string; source: string; description: string }> };
  expect(market.name).toMatch(NAME);
  expect(market.owner.name).toBeTruthy();
  expect(market.plugins).toHaveLength(1);
  expect(market.plugins[0]?.name).toBe('stackledger');
  expect(Object.keys(market).sort()).toEqual(['description', 'name', 'owner', 'plugins']);
  expect(Object.keys(market.plugins[0] ?? {}).sort()).toEqual(['description', 'name', 'source']);
  // Never './': a plugin at the root has the package.json beside it, and Claude Code would install
  // the package's npm dependencies when it copies the plugin into its cache.
  expect(market.plugins[0]?.source).toBe('./plugins/stackledger');
  expect(market.plugins[0]?.description).toBeTruthy();
});

test('Plugin manifest names the plugin and matches the package', () => {
  const plugin = json('plugins/stackledger/.claude-plugin/plugin.json');
  const pkg = json('package.json');
  expect(Object.keys(plugin).sort()).toEqual(['author', 'description', 'homepage', 'keywords', 'license', 'name', 'repository']);
  expect(plugin.name).toBe('stackledger');
  expect(plugin.license).toBe(pkg.license);
  expect(plugin.description).toBeTruthy();
  // No version here: release-please owns the package version, and a second one would drift.
  expect(plugin).not.toHaveProperty('version');
});

test('The plugin reads the repository skills through a link, and nothing else is a plugin component', () => {
  const link = new URL('../../plugins/stackledger/skills', import.meta.url);
  expect(lstatSync(link).isSymbolicLink()).toBe(true);
  expect(readlinkSync(link)).toBe('../../skills');
  expect(exists('plugins/stackledger/skills/stackledger/SKILL.md')).toBe(true);
  for (const path of ['agents', 'commands', 'hooks', '.mcp.json', 'bin', 'plugins/stackledger/package.json']) expect(exists(path)).toBe(false);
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
