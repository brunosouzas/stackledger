/** preview-command through the built CLI: Command and options, Loopback only, Serving a build. Run
 * npm run build && npm test. Builds examples/northwind into a temporary folder; the server is the real one. */
import { afterAll, afterEach, beforeAll, describe, expect, test } from 'vitest';
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { folder } from '../helpers.js';
import { cli, netTrap, run, trapBound, trapProblems } from './helpers.js';

let base = '';
let built = '';
// Not folder(): its folders are removed after each test, and the build is shared by all.
afterAll(() => { rmSync(base, { recursive: true, force: true }); });
beforeAll(() => {
  base = mkdtempSync(join(tmpdir(), 'stackledger-preview-'));
  built = join(base, 'site');
  expect(run(['build', 'examples/northwind', '--out', built, '--date', '2027-06-01']).status).toBe(0);
}, 60000);

const children: ChildProcess[] = [];
afterEach(() => { for (const child of children.splice(0)) child.kill('SIGKILL'); });

interface Running { child: ChildProcess; stderr: () => string; stdout: () => string; url: string; exited: Promise<{ code: number | null; signal: string | null }> }
/** Start the preview and wait for the line that names its address. */
function start(args: string[]): Promise<Running> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [...netTrap(), cli, 'preview', ...args], { env: { ...process.env, NODE_OPTIONS: '' } });
    children.push(child);
    let err = ''; let out = '';
    const exited = new Promise<{ code: number | null; signal: string | null }>(done => child.on('exit', (code, signal) => done({ code, signal })));
    child.stdout.on('data', chunk => { out += chunk; });
    child.stderr.on('data', chunk => {
      err += chunk;
      const url = /at (http:\/\/127\.0\.0\.1:\d+\/)/.exec(err)?.[1];
      if (url) resolve({ child, stderr: () => err, stdout: () => out, url, exited });
    });
    child.on('exit', () => reject(new Error(`preview exited early: ${err}`)));
  });
}

describe('Command and options', () => {
  test.each([
    [[], 'A built site folder is required'],
    [['a', 'b'], 'Only one folder is accepted'],
    [['--port', '70000', 'x'], '--port needs a number'],
    [['--port', 'abc', 'x'], '--port needs a number'],
    [['--host', '0.0.0.0', 'x'], '--host'],
    [['/no/such/folder'], 'not found or not a folder'],
  ])('refused with exit 2: %j', (args, message) => {
    const result = run(['preview', ...args]);
    expect([result.status, result.stdout]).toEqual([2, '']);
    expect(result.stderr).toContain(message);
    expect(result.stderr).toContain('Usage: stackledger');
  });
  test('a folder that is not a build is refused, and not read further', () => {
    for (const root of [folder({ 'index.html': 'x' }), folder({ '.stackledger-build': 'other text' })]) {
      const result = run(['preview', root]);
      expect([result.status, result.stdout]).toEqual([2, '']);
      expect(result.stderr).toContain('was not written by stackledger build');
    }
  });
  test('a port that is taken exits 1 with one line and no usage', async () => {
    const holder = createServer();
    await new Promise<void>(done => holder.listen(0, '127.0.0.1', done));
    const port = (holder.address() as { port: number }).port;
    try {
      const result = run(['preview', built, '--port', String(port)]);
      expect([result.status, result.stdout]).toEqual([1, '']);
      expect(result.stderr).toBe(`stackledger preview: cannot listen on 127.0.0.1:${port} (EADDRINUSE)\n`);
    } finally { holder.close(); }
  });
  test('the usage line lists the command', () => {
    expect(run(['--help']).stdout).toContain('stackledger preview <built-site-folder> [--port N]');
  });
});

describe('Loopback only', () => {
  test('the only server the command opens is bound to 127.0.0.1, and stdout stays empty', async () => {
    const running = await start([built, '--port', '0']);
    expect(trapBound(running.stderr())).toEqual([expect.stringMatching(/^127\.0\.0\.1:\d+$/)]);
    expect(trapProblems(running.stderr())).toEqual([]);
    expect(running.stdout()).toBe('');
    running.child.kill('SIGTERM');
    await running.exited;
  });
});

describe('Serving a build', () => {
  test('the home page, the map and the old /full/ address, then SIGTERM ends it with exit 0', async () => {
    const running = await start([built, '--port', '0']);
    const home = await fetch(running.url);
    expect(home.status).toBe(200);
    expect(await home.text()).toContain('<title>');
    expect((await fetch(`${running.url}map/`)).status).toBe(200);
    const old = await fetch(`${running.url}full/map/`, { redirect: 'manual' });
    expect([old.status, old.headers.get('location')]).toEqual([301, '/map/']);
    expect((await fetch(`${running.url}.stackledger-build`)).status).toBe(404);
    running.child.kill('SIGTERM');
    expect(await running.exited).toEqual({ code: 0, signal: null });
    expect(trapProblems(running.stderr())).toEqual([]);
  });
  test('SIGINT ends it with exit 0 too', async () => {
    const running = await start([built, '--port', '0']);
    running.child.kill('SIGINT');
    expect(await running.exited).toEqual({ code: 0, signal: null });
  });
});
