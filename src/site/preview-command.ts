/** `stackledger preview <folder> [--port N]` (preview-command spec). Called by src/cli.ts; run
 * node dist/cli.js build examples/northwind --out ./public, then node dist/cli.js preview ./public.
 *
 * Serves a folder that `stackledger build` wrote, on 127.0.0.1 only (preview.ts). The folder must hold the
 * build's marker file, so a folder that is not a build is never served. Usage and folder errors throw a
 * plain Error (exit 2, with usage); a port that cannot be bound is a stop (exit 1). The address is on
 * stderr, stdout stays empty. SIGINT and SIGTERM close the server and end the process with exit 0.
 */
import { lstatSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { CommandStop } from '../errors.js';
import { MARKER, MARKER_NAME } from './policy.js';
import { DEFAULT_PORT, startPreview } from './preview.js';

function isBuild(folder: string): boolean {
  try {
    const marker = lstatSync(join(folder, MARKER_NAME));
    return marker.isFile() && readFileSync(join(folder, MARKER_NAME), 'utf8') === MARKER;
  } catch { return false; }
}

export async function previewCommand(args: string[]): Promise<void> {
  const { values, positionals } = parseArgs({ args, strict: true, allowPositionals: true, options: { port: { type: 'string' } } });
  const [, folder, ...extra] = positionals;
  if (!folder) throw new Error('A built site folder is required');
  if (extra.length) throw new Error('Only one folder is accepted');
  let port = DEFAULT_PORT;
  if (values.port !== undefined) {
    if (!/^\d{1,5}$/.test(values.port) || Number(values.port) > 65535) throw new Error('--port needs a number from 0 to 65535');
    port = Number(values.port);
  }
  const root = resolve(folder);
  if (!statSync(root, { throwIfNoEntry: false })?.isDirectory()) throw new Error('Built site folder not found or not a folder');
  if (!isBuild(root)) throw new Error(`Folder was not written by stackledger build (no ${MARKER_NAME} file with the marker text)`);
  let server;
  try {
    server = await startPreview(root, port);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    throw new CommandStop(`stackledger preview: cannot listen on 127.0.0.1:${port}${code ? ` (${code})` : ''}`);
  }
  // The handlers come before the address line: whoever reads the line may signal at once.
  const stopped = new Promise<void>(done => {
    const stop = () => { void server.close().then(done); };
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
  });
  process.stderr.write(`Serving ${root} at ${server.url} (this machine only). Press Ctrl+C to stop.\n`);
  await stopped;
}
