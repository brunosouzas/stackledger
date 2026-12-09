/** Read a Claude Code plugin marketplace (skill-source spec: Marketplace root, Marketplace manifest,
 * Plugin entries, Plugin sources, Remote plugins, Plugin manifest). Used by src/skills/walk.ts, which
 * decides what a given folder is and then walks each plugin's `skills` and `agents` folders. Only
 * reads files and stats folders: nothing is written, nothing is fetched.
 *
 * Why this shape:
 * - A marketplace is recognised by its manifest alone (`.claude-plugin/marketplace.json`, a regular
 *   file); a plugin's identity is the name of its manifest entry, the one `/plugin install` uses.
 * - A plugin `source` is read only as a folder of the marketplace: it starts with `./`, and its real path
 *   (links resolved) stays inside the marketplace's real path, so a fork's pull request cannot point the
 *   read at another folder. An object source is a remote plugin: it gets a warning and is never contacted.
 * - Every problem is on a path and never throws; one bad entry never stops the others.
 */
import { realpath, stat } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileProblem, MAX_FILE_BYTES, type Problem } from '../source.js';
import { ruled, type StandardRule } from './standard.js';
import { readBounded, secretProblems } from './read.js';

export const MARKETPLACE_FOLDER = '.claude-plugin';
export const MARKETPLACE_FILE = 'marketplace.json';
export const PLUGIN_FILE = 'plugin.json';
/** At most this many plugin entries of one manifest are read. */
export const MAX_PLUGINS = 500;
const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export interface PluginEntry {
  name: string;
  /** Absolute path of the plugin folder, lexically below the marketplace root. */
  absolute: string;
  /** Path below the marketplace root, `/`-separated; empty when the root is the plugin. */
  relative: string;
}
export interface Marketplace {
  /** The manifest's name; absent when the manifest could not be used. */
  name?: string;
  plugins: PluginEntry[];
  problems: Problem[];
}

const object = (value: unknown): Record<string, unknown> | undefined =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : undefined;
function join2(prefix: string, relativePath: string): string {
  if (!prefix) return relativePath;
  return prefix.endsWith('/') ? prefix + relativePath : `${prefix}/${relativePath}`;
}
/** Every string of a decoded JSON value, keys included. */
function* strings(value: unknown): Generator<string> {
  if (typeof value === 'string') yield value;
  else if (Array.isArray(value)) for (const child of value) yield* strings(child);
  else if (value !== null && typeof value === 'object') for (const [key, child] of Object.entries(value)) { yield key; yield* strings(child); }
}
export const insideRoot = (root: string, path: string): boolean => {
  const found = relative(root, path);
  return found === '' || (found !== '..' && !found.startsWith(`..${sep}`) && !isAbsolute(found));
};
const readJson = (absolute: string, path: string) =>
  readBounded(absolute, path, { bytes: MAX_FILE_BYTES, tooLarge: 'File is larger than 1 MiB; not read', unreadable: 'File cannot be read', rule: 'STR-4' });

/** Read `<root>/.claude-plugin/marketplace.json`; `prefix` is how the given folder is displayed. */
export async function readMarketplace(root: string, prefix: string): Promise<Marketplace> {
  const path = join2(prefix, `${MARKETPLACE_FOLDER}/${MARKETPLACE_FILE}`);
  const result: Marketplace = { plugins: [], problems: [] };
  const fail = (message: string, rule: StandardRule = 'MKT-1') => { result.problems.push(ruled(rule, fileProblem(path, message))); return result; };
  const read = await readJson(join(root, MARKETPLACE_FOLDER, MARKETPLACE_FILE), path);
  if ('problem' in read) { result.problems.push(read.problem); return result; }
  let parsed: unknown;
  try { parsed = JSON.parse(read.text.replace(/^﻿/, '')); } catch { return fail('Marketplace manifest is not valid JSON'); }
  const secrets = secretProblems(path, [read.text, ...strings(parsed)]);
  if (secrets.length) { result.problems.push(...secrets); return result; }
  const manifest = object(parsed);
  if (!manifest) return fail('Marketplace manifest must be a JSON object');
  if (typeof manifest.name !== 'string' || !manifest.name) return fail('Marketplace manifest needs a name');
  if (!NAME.test(manifest.name)) return fail('Marketplace name must be lowercase letters and digits with hyphens between them', 'NAME-4');
  if (!Array.isArray(manifest.plugins)) return fail('Marketplace manifest needs a plugins list');
  result.name = manifest.name;
  let realRoot: string;
  try { realRoot = await realpath(root); } catch { realRoot = resolve(root); }
  const names = new Set<string>(), folders = new Set<string>();
  const entries = manifest.plugins as unknown[];
  for (const [index, value] of entries.entries()) {
    const where = `Plugin ${index + 1}`;
    if (index >= MAX_PLUGINS) { result.problems.push(ruled('MKT-1', fileProblem(path, `${where} is over the limit of ${MAX_PLUGINS} plugins; not read`))); continue; }
    const entry = object(value);
    if (!entry || typeof entry.name !== 'string' || !entry.name) { result.problems.push(ruled('MKT-1', fileProblem(path, `${where} needs a name; not read`))); continue; }
    const name = entry.name;
    if (!NAME.test(name)) { result.problems.push(ruled('NAME-4', fileProblem(path, `${where} name must be lowercase letters and digits with hyphens between them; not read`))); continue; }
    if (names.has(name)) { result.problems.push(ruled('MKT-6', fileProblem(path, `Plugin ${name} is listed more than once; the later entry is not read`))); continue; }
    names.add(name);
    const source = entry.source;
    if (source === undefined) { result.problems.push(ruled('MKT-2', fileProblem(path, `Plugin ${name} has no source; not read`))); continue; }
    if (object(source)) {
      result.problems.push(ruled('MKT-2', fileProblem(path, `Plugin ${name} has a remote source; not read (stackledger makes no network call)`, 'warning')));
      continue;
    }
    if (typeof source !== 'string' || !source.startsWith('./')) {
      result.problems.push(ruled('MKT-2', fileProblem(path, `Plugin ${name} source must be a folder of the marketplace that starts with ./; not read`))); continue;
    }
    const absolute = resolve(root, source);
    if (!insideRoot(resolve(root), absolute)) { result.problems.push(ruled('MKT-2', fileProblem(path, `Plugin ${name} source is outside the marketplace; not read`))); continue; }
    let real: string;
    try {
      real = await realpath(absolute);
      if (!(await stat(absolute)).isDirectory()) throw new Error('not a folder');
    } catch { result.problems.push(ruled('MKT-2', fileProblem(path, `Plugin ${name} source folder was not found; not read`))); continue; }
    if (!insideRoot(realRoot, real)) { result.problems.push(ruled('MKT-2', fileProblem(path, `Plugin ${name} source is outside the marketplace; not read`))); continue; }
    if (folders.has(real)) continue;
    folders.add(real);
    result.plugins.push({ name, absolute, relative: relative(resolve(root), absolute).split(sep).filter(Boolean).join('/') });
  }
  return result;
}

/** The warnings about a plugin's own `plugin.json`: unreadable, not JSON, or a name unlike the entry's. */
export async function checkPluginManifest(plugin: PluginEntry, prefix: string): Promise<Problem[]> {
  const file = join(plugin.absolute, MARKETPLACE_FOLDER, PLUGIN_FILE);
  try { if (!(await stat(file)).isFile()) return []; } catch { return []; }
  const path = join2(prefix, plugin.relative ? `${plugin.relative}/${MARKETPLACE_FOLDER}/${PLUGIN_FILE}` : `${MARKETPLACE_FOLDER}/${PLUGIN_FILE}`);
  const read = await readJson(file, path);
  if ('problem' in read) return [{ ...read.problem, severity: 'warning' }];
  let parsed: unknown;
  try { parsed = JSON.parse(read.text.replace(/^﻿/, '')); } catch { return [fileProblem(path, 'Plugin manifest is not valid JSON', 'warning')]; }
  const secrets = secretProblems(path, [read.text, ...strings(parsed)]);
  if (secrets.length) return secrets;
  const name = object(parsed)?.name;
  if (typeof name === 'string' && name !== plugin.name) {
    return [ruled('MKT-3', fileProblem(path, `Plugin manifest name differs from the marketplace entry ${plugin.name}; the entry's name is used`, 'warning'))];
  }
  return [];
}
