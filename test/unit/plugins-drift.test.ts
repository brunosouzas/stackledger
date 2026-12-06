/** skills-drift-command: Reading installed plugins, Reading the marketplace clones and Statuses, on fictitious
 * Claude Code folders (test/plugins-helpers.ts). Never reads the real ~/.claude. */
import { describe, expect, test } from 'vitest';
import { mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { folder } from '../helpers.js';
import { claudeDir, install } from '../plugins-helpers.js';
import { compareVersions, pluginDrift } from '../../src/skills/plugins-drift.js';

const one = async (installed: string, clone: Parameters<typeof claudeDir>[0]['clones'], extra: Parameters<typeof claudeDir>[0] = {}) => {
  const result = await pluginDrift(claudeDir({ installed: { 'p@m': install(installed) }, clones: clone, ...extra }));
  return result.plugins[0]!;
};

describe('Statuses', () => {
  test('Current', async () => expect((await one('1.2.0', { m: [{ name: 'p', version: '1.2.0' }] })).status).toBe('current'));
  test('Behind', async () => expect((await one('1.2.0', { m: [{ name: 'p', version: '1.10.0' }] })).status).toBe('behind'));
  test('Ahead', async () => expect((await one('2.0.0', { m: [{ name: 'p', version: '1.9.0' }] })).status).toBe('ahead'));
  test('Pre-release', async () => expect((await one('1.3.0-rc.1', { m: [{ name: 'p', version: '1.3.0' }] })).status).toBe('behind'));
  test('Not semantic versions', async () => expect((await one('a1b2c3d', { m: [{ name: 'p', version: 'e4f5a6b' }] })).status).toBe('different'));
  test('Unversioned', async () => expect((await one('1.0.0', { m: [{ name: 'p' }] })).status).toBe('unversioned'));
  test('Unlisted', async () => expect((await one('1.0.0', { m: [{ name: 'other', version: '1.0.0' }] })).status).toBe('unlisted'));
  test('Marketplace not added', async () => {
    const row = await one('1.0.0', { m: [{ name: 'p', version: '1.0.0' }] }, { known: {} });
    expect(row.status).toBe('marketplace-missing');
  });
  test('Clone missing', async () => {
    const dir = claudeDir({ installed: { 'p@m': install('1.0.0') }, known: { m: {} } });
    expect((await pluginDrift(dir)).plugins[0]!.status).toBe('marketplace-missing');
  });
  test('Marketplace manifest unusable', async () => {
    const dir = claudeDir({ installed: { 'p@m': install('1.0.0') }, known: { m: {} }, files: { 'plugins/marketplaces/m/.claude-plugin/marketplace.json': '{ nope' } });
    const result = await pluginDrift(dir);
    expect(result.plugins[0]!.status).toBe('marketplace-unreadable');
    expect(result.warnings).toEqual(['Marketplace m has no usable manifest; not read']);
  });
  test('Available', async () => {
    const result = await pluginDrift(claudeDir({ installed: { 'p@m': install('1.0.0') }, clones: { m: [{ name: 'p', version: '1.0.0' }, { name: 'q', version: '0.2.0' }] } }));
    expect(result.available).toEqual([{ plugin: 'q', marketplace: 'm', declared: '0.2.0' }]);
    expect(result.plugins).toHaveLength(1);
    expect(result.summary.available).toBe(1);
  });
  test('Build metadata is ignored and pre-releases order', () => {
    expect(compareVersions('1.0.0+a', '1.0.0+b')).toBe(0);
    expect(compareVersions('1.0.0-alpha.2', '1.0.0-alpha.10')).toBe(-1);
    expect(compareVersions('1.0.0-alpha', '1.0.0-alpha.1')).toBe(-1);
    expect(compareVersions('1.0', '1.0.0')).toBeUndefined();
  });
});

describe('Reading the marketplace clones', () => {
  test('Version from the plugin manifest', async () => {
    expect((await one('1.3.0', { m: [{ name: 'p', version: '1.3.0', own: '1.4.0' }] })).declared).toBe('1.4.0');
  });
  test('Version from the entry', async () => {
    expect((await one('1.3.0', { m: [{ name: 'p', version: '1.3.0' }] })).declared).toBe('1.3.0');
  });
  test('Remote plugin', async () => {
    const row = await one('0.3.0', { m: [{ name: 'p', version: '0.3.0', source: { source: 'github', repo: 'northwind/x' } }] });
    expect(row).toMatchObject({ declared: '0.3.0', status: 'current' });
  });
  test('Clone outside the plugins folder', async () => {
    const outside = folder({ '.claude-plugin/marketplace.json': JSON.stringify({ name: 'm', plugins: [{ name: 'p', source: './p', version: '1.0.0' }] }) });
    const dir = claudeDir({ installed: { 'p@m': install('1.0.0') }, known: { m: { installLocation: outside } } });
    const result = await pluginDrift(dir);
    expect(result.plugins[0]!.status).toBe('marketplace-unreadable');
    expect(result.warnings).toEqual(['Marketplace m is outside the plugins folder; not read']);
  });
  test('Clone that is a link leading out', async () => {
    const outside = folder({ '.claude-plugin/marketplace.json': JSON.stringify({ name: 'm', plugins: [{ name: 'p', source: './p', version: '1.0.0' }] }) });
    const dir = claudeDir({ installed: { 'p@m': install('1.0.0') }, known: { m: {} } });
    mkdirSync(join(dir, 'plugins/marketplaces'), { recursive: true });
    symlinkSync(outside, join(dir, 'plugins/marketplaces/m'));
    expect((await pluginDrift(dir)).plugins[0]!.status).toBe('marketplace-unreadable');
  });
  test('Plugin folder that leaves the clone', async () => {
    const outside = folder({ '.claude-plugin/plugin.json': '{ "name": "p", "version": "9.9.9" }' });
    const dir = claudeDir({ installed: { 'p@m': install('1.0.0') }, clones: { m: [{ name: 'p', version: '1.0.0', source: './plugins/p' }] } });
    mkdirSync(join(dir, 'plugins/marketplaces/m/plugins'), { recursive: true });
    symlinkSync(outside, join(dir, 'plugins/marketplaces/m/plugins/p'));
    expect((await pluginDrift(dir)).plugins[0]).toMatchObject({ declared: '1.0.0', status: 'current' });
  });
});

describe('Links inside a clone', () => {
  test('Manifest links leaving the clone are not read', async () => {
    const outside = folder({ 'leak.json': JSON.stringify({ plugins: [{ name: 'p', source: './plugins/p', version: '7.7.7' }] }), 'pj/plugin.json': '{ "version": "7.7.7-outside" }' });
    const dir = claudeDir({ installed: { 'p@m': install('1.0.0') }, clones: { m: [{ name: 'p', version: '1.0.0' }] } });
    const clone = join(dir, 'plugins/marketplaces/m');
    mkdirSync(join(clone, 'plugins/p'), { recursive: true });
    symlinkSync(join(outside, 'pj'), join(clone, 'plugins/p/.claude-plugin'));
    expect((await pluginDrift(dir)).plugins[0]).toMatchObject({ declared: '1.0.0', status: 'current' });
    rmSync(join(clone, '.claude-plugin/marketplace.json'));
    symlinkSync(join(outside, 'leak.json'), join(clone, '.claude-plugin/marketplace.json'));
    expect((await pluginDrift(dir)).plugins[0]!.status).toBe('marketplace-unreadable');
  });
  test('Relative location', async () => {
    const dir = claudeDir({ installed: { 'p@m': install('1.0.0') }, known: { m: { installLocation: 'plugins/marketplaces/m' } } });
    const result = await pluginDrift(dir);
    expect(result.plugins[0]!.status).toBe('marketplace-unreadable');
    expect(result.warnings).toEqual(['Marketplace m has a relative location; not read']);
  });
});

describe('Reading installed plugins', () => {
  test('List of installs', async () => {
    const dir = claudeDir({ installed: { 'p@m': [install('1.0.0', 'user'), install('1.1.0', 'project')] }, clones: { m: [{ name: 'p', version: '1.1.0' }] } });
    const rows = (await pluginDrift(dir)).plugins;
    expect(rows.map(r => [r.scope, r.status])).toEqual([['project', 'current'], ['user', 'behind']]);
  });
  test('Single object', async () => {
    const row = await one('1.0.0', { m: [{ name: 'p', version: '1.0.0' }] });
    expect(row.scope).toBe('user');
  });
  test('Bad key', async () => {
    const dir = claudeDir({ installed: { smithy: install('1.0.0'), 'Bad Name@m': install('1.0.0'), 'p@m': install('1.0.0') }, clones: { m: [{ name: 'p', version: '1.0.0' }] } });
    const result = await pluginDrift(dir);
    expect(result.plugins).toHaveLength(1);
    expect(result.warnings).toEqual(['Installed plugin smithy is not plugin@marketplace with lowercase names; skipped', 'Installed plugin Bad Name@m is not plugin@marketplace with lowercase names; skipped']);
  });
  test('Install without a version', async () => {
    const dir = claudeDir({ installed: { 'p@m': { scope: 'user' } }, clones: { m: [{ name: 'p', version: '1.0.0' }] } });
    const result = await pluginDrift(dir);
    expect(result.plugins).toEqual([]);
    expect(result.warnings).toEqual(['Installed plugin p@m has no version; skipped']);
  });
  test('Not JSON', async () => {
    await expect(pluginDrift(claudeDir({ installed: 'secret-ish { not json' }))).rejects.toThrow(/^installed_plugins\.json is not a JSON object/);
    await expect(pluginDrift(claudeDir({ installed: 'secret-ish { not json' }))).rejects.not.toThrow(/secret-ish/);
  });
  test('No plugins file', async () => {
    await expect(pluginDrift(folder({ 'other.txt': 'x' }))).rejects.toThrow('No installed plugins were found');
  });
  test('Folder not found', async () => {
    await expect(pluginDrift(join(folder(), 'nope'))).rejects.toThrow('No Claude Code folder was found');
  });
  test('Over the limit', async () => {
    const installed = Object.fromEntries(Array.from({ length: 1002 }, (_, i) => [`p${i}@m`, install('1.0.0')]).map(([k, v]) => [String(k).replace(/\d/g, d => 'abcdefghij'[Number(d)]), v]));
    const result = await pluginDrift(claudeDir({ installed }));
    expect(result.plugins).toHaveLength(1000);
    expect(result.warnings).toContain('2 installs are over the limit of 1000; not compared');
  });
  test('Not a regular file', async () => {
    const dir = claudeDir({ installed: { 'p@m': install('1.0.0') }, known: null });
    mkdirSync(join(dir, 'plugins/known_marketplaces.json'));
    const result = await pluginDrift(dir);
    expect(result.plugins[0]!.status).toBe('marketplace-missing');
    expect(result.warnings).toEqual(['known_marketplaces.json cannot be read']);
  });
  test('Both layouts of the file', async () => {
    const dir = folder({ 'plugins/installed_plugins.json': JSON.stringify({ version: 1, plugins: { 'p@m': { version: '1.0.0' } } }) });
    writeFileSync(join(dir, 'x'), '');
    expect((await pluginDrift(dir)).plugins[0]).toMatchObject({ plugin: 'p', installed: '1.0.0', status: 'marketplace-missing' });
  });
});
