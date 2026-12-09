/** The local preview server of `stackledger preview` (preview-command spec): serves a folder written by
 * `stackledger build` on 127.0.0.1, as a host with the site's `_headers` and `_redirects` would.
 *
 * The listening address is the constant LOOPBACK and no option changes it. The server answers only
 * GET and HEAD, only for the Host names of this machine (a page on another site cannot read it through
 * a DNS name pointing at 127.0.0.1), never lists a folder, never serves a name starting with a dot
 * (the build marker, staging folders), and never follows a link out of the folder. Nothing is written
 * and no other network call is made.
 */
import { createReadStream, readFileSync, realpathSync, lstatSync, type Stats } from 'node:fs';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { extname, join } from 'node:path';
import { LOOPBACK } from './loopback.js';
import { within } from './paths.js';

export const DEFAULT_PORT = 4321;

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.ics': 'text/calendar; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.png': 'image/png', '.ico': 'image/x-icon',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webmanifest': 'application/manifest+json',
};

/** The headers of the `/*` block of `_headers`, which every path gets (policy.ts HEADERS). */
export function headerPairs(text: string): [string, string][] {
  const pairs: [string, string][] = [];
  let inBlock = false;
  for (const line of text.split('\n')) {
    if (!line.startsWith(' ')) { inBlock = line.trim() === '/*'; continue; }
    const at = line.indexOf(':');
    if (inBlock && at > 0) pairs.push([line.slice(0, at).trim(), line.slice(at + 1).trim()]);
  }
  return pairs;
}

interface Redirect { from: string; to: string; status: number; splat: boolean }

/** The rules of `_redirects`: `<from> <to> <status>`, `<from>` ending in `/*` takes `:splat` (policy.ts REDIRECTS). */
export function redirectRules(text: string): Redirect[] {
  const rules: Redirect[] = [];
  for (const line of text.split('\n')) {
    const [from, to, status] = line.trim().split(/\s+/);
    if (!from?.startsWith('/') || !to?.startsWith('/') || !/^30[1278]$/.test(status ?? '')) continue;
    const splat = from.endsWith('/*');
    rules.push({ from: splat ? from.slice(0, -2) : from, to, status: Number(status), splat });
  }
  return rules;
}

/** Where `pathname` redirects to by the rules, or undefined. */
export function redirectFor(rules: Redirect[], pathname: string): { to: string; status: number } | undefined {
  for (const rule of rules) {
    if (!rule.splat && pathname === rule.from) return { to: rule.to, status: rule.status };
    if (rule.splat && pathname.startsWith(`${rule.from}/`)) return { to: rule.to.replace(':splat', pathname.slice(rule.from.length + 1)), status: rule.status };
  }
  return undefined;
}

/** The decoded segments of a URL path, or undefined for a path that is not served: bad escapes, a NUL,
 * a backslash, or a segment that is empty after the first, `.`, `..` or starts with a dot. */
export function segmentsOf(pathname: string): string[] | undefined {
  let decoded: string;
  try { decoded = decodeURIComponent(pathname); } catch { return undefined; }
  if (!decoded.startsWith('/') || /[\0\\]/.test(decoded)) return undefined;
  const parts = decoded.slice(1).split('/');
  const body = parts[parts.length - 1] === '' ? parts.slice(0, -1) : parts;
  return body.some(part => part === '' || part.startsWith('.')) ? undefined : body;
}

const statOrUndefined = (path: string): Stats | undefined => {
  try { return lstatSync(path); } catch { return undefined; }
};

export interface PreviewServer { port: number; url: string; close(): Promise<void> }

function send(response: ServerResponse, status: number, headers: [string, string][], extra: Record<string, string>, body = ''): void {
  for (const [name, value] of headers) response.setHeader(name, value);
  response.writeHead(status, { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8', ...extra });
  response.end(body);
}

/** Start serving `root` (a checked build folder) on 127.0.0.1:`port`; port 0 takes a free one. */
export function startPreview(root: string, port: number): Promise<PreviewServer> {
  const real = realpathSync(root);
  const read = (name: string) => { try { return readFileSync(join(real, name), 'utf8'); } catch { return ''; } };
  const headers = headerPairs(read('_headers'));
  const rules = redirectRules(read('_redirects'));
  let boundPort = port;
  // Browsers leave the port out of Host on port 80.
  const allowedHosts = () => new Set([`${LOOPBACK}:${boundPort}`, `localhost:${boundPort}`, ...(boundPort === 80 ? [LOOPBACK, 'localhost'] : [])]);

  const handle = (request: IncomingMessage, response: ServerResponse): void => {
    if (!allowedHosts().has((request.headers.host ?? '').toLowerCase())) return send(response, 403, headers, {}, 'Forbidden host\n');
    if (request.method !== 'GET' && request.method !== 'HEAD') return send(response, 405, headers, { Allow: 'GET, HEAD' }, 'Method not allowed\n');
    const head = request.method === 'HEAD';
    // Only the origin form (`/path`) is a request for a file; `//host/x`, `http://…` and the rest are not.
    const requested = request.url ?? '';
    let url: URL;
    try { url = new URL(requested, `http://${LOOPBACK}`); } catch { return send(response, 400, headers, {}, head ? '' : 'Bad request\n'); }
    if (!/^\/(?!\/)/.test(requested)) return send(response, 400, headers, {}, head ? '' : 'Bad request\n');
    const segments = segmentsOf(url.pathname);
    // `_headers` and `_redirects` are rules for a host, not pages: hosts do not serve them.
    if (!segments || ['_headers', '_redirects'].includes(segments.join('/'))) return send(response, 404, headers, {}, head ? '' : 'Not found\n');
    const redirect = redirectFor(rules, url.pathname);
    if (redirect) return send(response, redirect.status, headers, { Location: redirect.to }, '');
    const path = join(real, ...segments);
    let stats = statOrUndefined(path);
    let file = path;
    if (stats?.isDirectory()) {
      if (!url.pathname.endsWith('/')) return send(response, 301, headers, { Location: `${url.pathname}/${url.search}` }, '');
      file = join(path, 'index.html');
      stats = statOrUndefined(file);
    }
    let target: string | undefined;
    try { target = stats ? realpathSync(file) : undefined; } catch { target = undefined; }
    if (!target || !within(target, real) || !statOrUndefined(target)?.isFile()) return send(response, 404, headers, {}, head ? '' : 'Not found\n');
    const size = statOrUndefined(target)?.size ?? 0;
    for (const [name, value] of headers) response.setHeader(name, value);
    response.writeHead(200, { 'Cache-Control': 'no-store', 'Content-Type': TYPES[extname(target).toLowerCase()] ?? 'application/octet-stream', 'Content-Length': size });
    if (head) return void response.end();
    const stream = createReadStream(target);
    stream.on('error', () => response.destroy());
    stream.pipe(response);
  };

  return new Promise((resolve, reject) => {
    const server: Server = createServer(handle);
    server.once('error', reject);
    server.listen({ port, host: LOOPBACK }, () => {
      boundPort = (server.address() as { port: number }).port;
      resolve({
        port: boundPort,
        url: `http://${LOOPBACK}:${boundPort}/`,
        close: () => new Promise<void>(done => { server.close(() => done()); server.closeAllConnections(); }),
      });
    });
  });
}
