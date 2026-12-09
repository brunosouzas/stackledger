/** preview-command: Serving, Paths, Hosts and methods, Headers and redirects, on temporary folders with a real
 * server on 127.0.0.1 (port 0). Raw requests go through node:http so that the paths are not normalised. */
import { afterEach, describe, expect, test } from 'vitest';
import { mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { connect } from 'node:net';
import { join } from 'node:path';
import { folder } from '../helpers.js';
import { HEADERS, MARKER, MARKER_NAME, REDIRECTS } from '../../src/site/policy.js';
import { headerPairs, redirectFor, redirectRules, segmentsOf, startPreview, type PreviewServer } from '../../src/site/preview.js';

const open: PreviewServer[] = [];
afterEach(async () => { await Promise.all(open.splice(0).map(server => server.close())); });

function site(extra: Record<string, string> = {}): string {
  return folder({ 'index.html': '<h1>home</h1>', 'map/index.html': '<h1>map</h1>', '_astro/a.css': 'a{}', 'renewals.ics': 'BEGIN:VCALENDAR', '_headers': HEADERS, '_redirects': REDIRECTS, [MARKER_NAME]: MARKER, ...extra });
}
async function serve(root: string): Promise<PreviewServer> { const server = await startPreview(root, 0); open.push(server); return server; }
function get(server: PreviewServer, path: string, options: { method?: string; host?: string } = {}): Promise<{ status: number; headers: Record<string, string | string[] | undefined>; body: string }> {
  return new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port: server.port, path, method: options.method ?? 'GET', headers: { Host: options.host ?? `127.0.0.1:${server.port}` } }, res => {
      let body = '';
      res.on('data', chunk => { body += chunk; });
      res.on('end', () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body }));
    });
    req.on('error', reject);
    req.end();
  });
}

describe('Serving', () => {
  test('a page, a folder index and a file, with their types', async () => {
    const server = await serve(site());
    expect(server.url).toBe(`http://127.0.0.1:${server.port}/`);
    expect((await get(server, '/')).body).toBe('<h1>home</h1>');
    const map = await get(server, '/map/');
    expect(map.body).toBe('<h1>map</h1>');
    expect(map.headers['content-type']).toBe('text/html; charset=utf-8');
    const home = await get(server, '/');
    expect([home.status, home.headers['content-type']]).toEqual([200, 'text/html; charset=utf-8']);
    const css = await get(server, '/_astro/a.css');
    expect([css.status, css.headers['content-type']]).toEqual([200, 'text/css; charset=utf-8']);
    const ics = await get(server, '/renewals.ics');
    expect([ics.status, ics.headers['content-type']]).toEqual([200, 'text/calendar; charset=utf-8']);
  });
  test('a folder without a trailing slash redirects to the slash, the query kept', async () => {
    const server = await serve(site());
    const response = await get(server, '/map?x=1');
    expect([response.status, response.headers.location]).toEqual([301, '/map/?x=1']);
  });
  test('a missing path is 404 and a folder without index.html is not listed', async () => {
    const server = await serve(site({ 'bare/file.txt': 'x' }));
    expect((await get(server, '/nope')).status).toBe(404);
    const bare = await get(server, '/bare/');
    expect([bare.status, bare.body]).toEqual([404, 'Not found\n']);
  });
  test('HEAD sends the headers and no body', async () => {
    const server = await serve(site());
    const response = await get(server, '/', { method: 'HEAD' });
    expect([response.status, response.body, response.headers['content-length']]).toEqual([200, '', '13']);
  });
});

describe('Paths', () => {
  test('dot segments, escaped or not, never leave the folder', async () => {
    const outer = folder({ 'secret.txt': 'secret', 'site/index.html': 'ok', [`site/${MARKER_NAME}`]: MARKER });
    const server = await serve(join(outer, 'site'));
    for (const path of ['/../secret.txt', '/%2e%2e/secret.txt', '/%2E%2E%2fsecret.txt', '/map/../../secret.txt', '/..%5csecret.txt']) {
      const response = await get(server, path);
      expect([path, response.status === 404 || response.status === 400 ? 'refused' : response.body]).toEqual([path, 'refused']);
    }
  });
  test('a name starting with a dot is not served, the build marker included', async () => {
    const server = await serve(site({ '.hidden': 'h' }));
    expect((await get(server, `/${MARKER_NAME}`)).status).toBe(404);
    expect((await get(server, '/.hidden')).status).toBe(404);
  });
  test('a link that leaves the folder is not followed', async () => {
    const outer = folder({ 'secret.txt': 'secret', 'site/index.html': 'ok', [`site/${MARKER_NAME}`]: MARKER });
    symlinkSync(join(outer, 'secret.txt'), join(outer, 'site/leak.txt'));
    mkdirSync(join(outer, 'other'));
    writeFileSync(join(outer, 'other/index.html'), 'other');
    symlinkSync(join(outer, 'other'), join(outer, 'site/dir'));
    const server = await serve(join(outer, 'site'));
    expect((await get(server, '/leak.txt')).status).toBe(404);
    expect((await get(server, '/dir/')).status).toBe(404);
  });
  test('segmentsOf refuses bad escapes, NUL and backslash', () => {
    expect([segmentsOf('/%E0%A4%A'), segmentsOf('/a%00b'), segmentsOf('/a%5cb'), segmentsOf('//a'), segmentsOf('/a//b')]).toEqual([undefined, undefined, undefined, undefined, undefined]);
    expect([segmentsOf('/'), segmentsOf('/a/b/'), segmentsOf('/a%20b')]).toEqual([[], ['a', 'b'], ['a b']]);
  });
});

describe('Requests that are not a path', () => {
  function raw(server: PreviewServer, target: string): Promise<string> {
    return new Promise(resolve => {
      const socket = connect(server.port, '127.0.0.1', () => socket.write(`GET ${target} HTTP/1.1\r\nHost: 127.0.0.1:${server.port}\r\nConnection: close\r\n\r\n`));
      let data = '';
      socket.on('data', chunk => { data += chunk; });
      socket.on('close', () => resolve(data.split('\r\n')[0]!));
    });
  }
  test('an invalid or absolute target is 400 and the server keeps answering', async () => {
    const server = await serve(site());
    for (const target of ['http://[x', '//evil.com/map', 'http://127.0.0.1/', '*']) expect(await raw(server, target)).toBe('HTTP/1.1 400 Bad Request');
    expect((await get(server, '/')).status).toBe(200);
  });
  test('no redirect ever points to another site', async () => {
    const server = await serve(site({ 'evil.com/index.html': 'x' }));
    for (const path of ['/full//evil.com', '/full/%2f%2fevil.com', '/full/\\evil.com', '/.//evil.com', '/evil.com', '/full/evil.com']) {
      const location = String((await get(server, path)).headers.location ?? '');
      expect([path, /^\/[/\\]/.test(location)]).toEqual([path, false]);
    }
  });
  test('_headers and _redirects are not pages', async () => {
    const server = await serve(site());
    expect([(await get(server, '/_headers')).status, (await get(server, '/_redirects')).status]).toEqual([404, 404]);
  });
});

describe('Hosts and methods', () => {
  test('a Host header that is not this machine is 403', async () => {
    const server = await serve(site());
    for (const host of ['evil.example', `evil.example:${server.port}`, '127.0.0.1', `127.0.0.1.nip.io:${server.port}`]) expect((await get(server, '/', { host })).status).toBe(403);
    expect((await get(server, '/', { host: `localhost:${server.port}` })).status).toBe(200);
  });
  test('only GET and HEAD', async () => {
    const server = await serve(site());
    for (const method of ['POST', 'PUT', 'DELETE', 'OPTIONS']) {
      const response = await get(server, '/', { method });
      expect([method, response.status, response.headers.allow]).toEqual([method, 405, 'GET, HEAD']);
    }
  });
});

describe('Headers and redirects', () => {
  test('every answer carries the headers of _headers and is not cached', async () => {
    const server = await serve(site());
    for (const path of ['/', '/nope', '/map']) {
      const response = await get(server, path);
      expect(response.headers['content-security-policy']).toContain("default-src 'none'");
      expect([response.headers['x-content-type-options'], response.headers['cache-control']]).toEqual(['nosniff', 'no-store']);
    }
  });
  test('the redirects of _redirects, as the hosts apply them', async () => {
    const server = await serve(site());
    for (const [path, to] of [['/full', '/'], ['/full/', '/'], ['/full/map/', '/map/'], ['/full/renewals.ics', '/renewals.ics']]) {
      const response = await get(server, path!);
      expect([path, response.status, response.headers.location]).toEqual([path, 301, to]);
    }
  });
  test('parsing', () => {
    expect(headerPairs('/other\n  A: 1\n/*\n  B: two: 2\n  C: 3\n')).toEqual([['B', 'two: 2'], ['C', '3']]);
    const rules = redirectRules('# c\n/a /b 301\n/c/* /:splat 302\nbad\n/d x 301\n');
    expect(rules.map(rule => [rule.from, rule.splat])).toEqual([['/a', false], ['/c', true]]);
    expect([redirectFor(rules, '/a'), redirectFor(rules, '/c/x/y'), redirectFor(rules, '/cc')]).toEqual([{ to: '/b', status: 301 }, { to: '/x/y', status: 302 }, undefined]);
  });
});
