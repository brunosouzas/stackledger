/** skills-drift-command through the built CLI: Command and options, Output, Read only and offline. Run
 * npm run build && npm test. Uses examples/northwind-claude and temporary folders; never the real ~/.claude
 * (every test names its folder with --claude-dir, or sets HOME and CLAUDE_CONFIG_DIR to temporary folders). */
import { describe, expect, test } from 'vitest';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { folder } from '../helpers.js';
import { claudeDir, install } from '../plugins-helpers.js';
import { cli, netTrap, run, trapProblems } from './helpers.js';

const EXAMPLE = 'examples/northwind-claude';

/** Every path under `root` with its type, size and content hash: equal before and after means nothing changed. */
function tree(root: string): string[] {
  return readdirSync(root, { recursive: true, withFileTypes: true }).map(entry => {
    const path = join(entry.parentPath, entry.name);
    return `${path} ${entry.isDirectory() ? 'dir' : `${statSync(path).size} ${createHash('sha256').update(readFileSync(path)).digest('hex')}`}`;
  }).sort();
}
function runWith(args: string[], env: Record<string, string>, flags: string[] = []) {
  const home = folder();
  const result = spawnSync(process.execPath, [...flags, cli, ...args], { encoding: 'utf8', timeout: 20000, env: { ...process.env, NODE_OPTIONS: '', HOME: home, CLAUDE_CONFIG_DIR: '', ...env } });
  return { stdout: result.stdout, stderr: result.stderr, status: result.status };
}

describe('Command and options', () => {
  test('Default folder', () => {
    const dir = claudeDir({ installed: { 'p@m': install('1.0.0') }, clones: { m: [{ name: 'p', version: '1.0.0' }] } });
    const result = runWith(['skills', 'drift'], { CLAUDE_CONFIG_DIR: dir });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('p@m user 1.0.0 -> 1.0.0 current\n');
  });
  test('Home folder when nothing is set', () => {
    const home = folder();
    mkdirSync(join(home, '.claude'));
    const result = spawnSync(process.execPath, [cli, 'skills', 'drift'], { encoding: 'utf8', env: { ...process.env, NODE_OPTIONS: '', HOME: home, CLAUDE_CONFIG_DIR: '' } });
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('No installed plugins were found');
  });
  test('Option wins', () => {
    const wrong = claudeDir({ installed: { 'x@m': install('1.0.0') } });
    const right = claudeDir({ installed: { 'p@m': install('1.0.0') } });
    const result = runWith(['skills', 'drift', '--claude-dir', right], { CLAUDE_CONFIG_DIR: wrong });
    expect(result.stdout).toContain('p@m');
    expect(result.stdout).not.toContain('x@m');
  });
  test('Folder not found', () => {
    const result = run(['skills', 'drift', '--claude-dir', join(folder(), 'nope')]);
    expect(result.status).toBe(2);
    expect(result.stdout).toBe('');
    expect(result.stderr).toContain('No Claude Code folder was found');
    expect(result.stderr).toContain('Usage:');
  });
  test('No plugins file', () => {
    const result = run(['skills', 'drift', '--claude-dir', folder({ 'a.txt': 'x' })]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('No installed plugins were found');
  });
  test('Not JSON', () => {
    const result = run(['skills', 'drift', '--claude-dir', claudeDir({ installed: 'hunter2 {' })]);
    expect(result.status).toBe(2);
    expect(result.stderr).not.toContain('hunter2');
  });
  test('Unknown format', () => {
    const result = run(['skills', 'drift', '--claude-dir', EXAMPLE, '--format', 'yaml']);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('allowed formats: text, json');
  });
  test('Extra argument', () => {
    const result = run(['skills', 'drift', 'somewhere', '--claude-dir', EXAMPLE]);
    expect(result.status).toBe(2);
    expect(result.stdout).toBe('');
  });
  test('Usage lists the command', () => {
    expect(run(['--help']).stdout).toContain('stackledger skills drift [--claude-dir <folder>] [--format text|json]');
  });
});

describe('Output', () => {
  test('Text lines', () => {
    const result = run(['skills', 'drift', '--claude-dir', EXAMPLE]);
    expect(result.status).toBe(0);
    expect(result.stdout).toBe([
      'scratch@northwind-old user 0.1.0 -> - marketplace-missing',
      'external@northwind-skills user 0.3.0 -> 0.3.0 current',
      'retired@northwind-skills user 1.0.0 -> - unlisted',
      'review@northwind-skills user 2.1.0 -> 2.1.0 current',
      'writing@northwind-skills project 1.4.0 -> 1.4.0 current',
      'writing@northwind-skills user 1.3.0 -> 1.4.0 behind',
      'plugins: 6, current: 3, behind: 1, ahead: 0, different: 0, unversioned: 0, unlisted: 1, marketplace-missing: 1, marketplace-unreadable: 0, available: 1',
      '',
    ].join('\n'));
  });
  test('JSON', () => {
    const result = run(['skills', 'drift', '--claude-dir', EXAMPLE, '--format', 'json']);
    const data = JSON.parse(result.stdout);
    expect(Object.keys(data)).toEqual(['plugins', 'available', 'warnings', 'summary']);
    expect(data.available).toEqual([{ plugin: 'notes', marketplace: 'northwind-skills', declared: '1.0.0' }]);
    expect(data.summary.behind).toBe(1);
  });
  test('Hostile names', () => {
    const dir = claudeDir({ installed: { 'p@m': install('1.0.0\u001b[2J\u009b') } });
    const text = run(['skills', 'drift', '--claude-dir', dir]);
    expect(text.stdout).not.toMatch(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f]/);
    const json = run(['skills', 'drift', '--claude-dir', dir, '--format', 'json']);
    expect(json.stdout).not.toMatch(/[\u007f-\u009f]/);
    expect(json.stdout).toContain('\\u009b');
    expect(JSON.parse(json.stdout).plugins[0].installed).toBe('1.0.0\u001b[2J\u009b');
  });
  test('Format characters are removed from text', () => {
    const dir = claudeDir({ installed: { 'p@m': { scope: 'us\u202eer', version: '1.0.0' } } });
    expect(run(['skills', 'drift', '--claude-dir', dir]).stdout).toContain('p@m user 1.0.0');
  });
  test('Same input, same output', () => {
    expect(run(['skills', 'drift', '--claude-dir', EXAMPLE]).stdout).toBe(run(['skills', 'drift', '--claude-dir', EXAMPLE]).stdout);
  });
  test('Warnings on stderr, exit 0', () => {
    const dir = claudeDir({ installed: { smithy: install('1.0.0'), 'p@m': install('1.0.0') } });
    const result = run(['skills', 'drift', '--claude-dir', dir]);
    expect(result.status).toBe(0);
    expect(result.stderr).toBe('warning: Installed plugin smithy is not plugin@marketplace with lowercase names; skipped\n');
  });
});

describe('Read only and offline', () => {
  test('Nothing changes', () => {
    const before = tree(join(process.cwd(), EXAMPLE));
    const dir = claudeDir({ installed: { 'p@m': install('1.0.0') }, clones: { m: [{ name: 'p', version: '1.1.0' }] } });
    const state = tree(dir);
    expect(run(['skills', 'drift', '--claude-dir', EXAMPLE]).status).toBe(0);
    expect(run(['skills', 'drift', '--claude-dir', dir]).status).toBe(0);
    expect(tree(dir)).toEqual(state);
    expect(tree(join(process.cwd(), EXAMPLE))).toEqual(before);
  });
  test('No network', () => {
    const result = run(['skills', 'drift', '--claude-dir', EXAMPLE], process.cwd(), netTrap());
    expect(result.status).toBe(0);
    expect(trapProblems(result.stderr)).toEqual([]);
  });
  test.runIf(process.platform === 'darwin')('A FIFO does not hang', () => {
    const dir = claudeDir({ installed: { 'p@m': install('1.0.0') }, known: null });
    spawnSync('mkfifo', [join(dir, 'plugins/known_marketplaces.json')]);
    const result = run(['skills', 'drift', '--claude-dir', dir]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('marketplace-missing');
  });
  test('Not a regular file', () => {
    const dir = claudeDir({ installed: { 'p@m': install('1.0.0') }, known: null });
    mkdirSync(join(dir, 'plugins/known_marketplaces.json'));
    const result = run(['skills', 'drift', '--claude-dir', dir]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('marketplace-missing');
  });
});
