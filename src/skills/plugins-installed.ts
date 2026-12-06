/** Read what Claude Code has installed on this machine (skills-drift-command spec, Reading installed
 * plugins): `<claude-dir>/plugins/installed_plugins.json` and `known_marketplaces.json`. Used by
 * src/skills/plugins-drift.ts. Only reads, through the bounded non-blocking reader; no program runs,
 * nothing is fetched or written.
 *
 * Why tolerant: the files belong to Claude Code, not to stackledger. Both layouts of the installs are
 * accepted (one object or a list per `plugin@marketplace` key), and an entry that cannot be used is
 * skipped with a warning, so a change in Claude Code's files costs a warning, not a crash. Nothing of
 * the files is shown but names, scopes and versions, so a bad file's content never reaches the output.
 */
import { stat } from 'node:fs/promises';
import { join } from 'node:path';
import { withoutControls } from '../control.js';
import { readBounded } from './read.js';

export const MAX_INSTALLS = 1000;
const MAX_BYTES = 1024 * 1024;
export const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MAX_SHOWN = 60;

export interface Install { plugin: string; marketplace: string; scope: string; version: string }
export interface Installed { installs: Install[]; warnings: string[] }

/** A key, version or scope cleaned for a warning or a row: no control characters, cut when long. */
export const shown = (text: string): string => {
  const clean = withoutControls(text);
  return clean.length > MAX_SHOWN ? `${clean.slice(0, MAX_SHOWN)}…` : clean;
};
const object = (value: unknown): Record<string, unknown> | undefined =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : undefined;

/** The text of one of Claude Code's files: undefined when it does not exist, a fixed reason otherwise. */
async function readFileText(absolute: string, name: string): Promise<{ text: string } | { missing: true } | { reason: string }> {
  try { await stat(absolute); } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    return code === 'ENOENT' || code === 'ENOTDIR' ? { missing: true } : { reason: `${name} cannot be read` };
  }
  const read = await readBounded(absolute, name, { bytes: MAX_BYTES, tooLarge: `${name} is larger than 1 MiB`, unreadable: `${name} cannot be read` });
  return 'problem' in read ? { reason: read.problem.message } : { text: read.text };
}
const parse = (text: string): unknown => { try { return JSON.parse(text.replace(/^﻿/, '')); } catch { return undefined; } };

/** The installs of this machine; a usage error (plain Error) when the folder or the file is missing or unusable. */
export async function readInstalled(claudeDir: string): Promise<Installed> {
  try { if (!(await stat(claudeDir)).isDirectory()) throw new Error('not a folder'); } catch {
    throw new Error('No Claude Code folder was found; pass --claude-dir <folder>');
  }
  const file = await readFileText(join(claudeDir, 'plugins', 'installed_plugins.json'), 'installed_plugins.json');
  if ('missing' in file) throw new Error('No installed plugins were found (plugins/installed_plugins.json is missing)');
  if ('reason' in file) throw new Error(file.reason);
  const plugins = object(object(parse(file.text))?.plugins);
  if (!plugins) throw new Error('installed_plugins.json is not a JSON object with a plugins member');
  const installs: Install[] = [], warnings: string[] = [];
  let over = 0;
  for (const [key, value] of Object.entries(plugins)) {
    const at = key.lastIndexOf('@');
    const plugin = key.slice(0, at), marketplace = key.slice(at + 1);
    if (at < 1 || !NAME.test(plugin) || !NAME.test(marketplace)) { warnings.push(`Installed plugin ${shown(key)} is not plugin@marketplace with lowercase names; skipped`); continue; }
    for (const item of Array.isArray(value) ? value : [value]) {
      const install = object(item);
      if (!install || typeof install.version !== 'string' || install.version === '') { warnings.push(`Installed plugin ${shown(key)} has no version; skipped`); continue; }
      if (installs.length >= MAX_INSTALLS) { over++; continue; }
      installs.push({ plugin, marketplace, scope: typeof install.scope === 'string' && install.scope !== '' ? install.scope : 'user', version: install.version });
    }
  }
  if (over) warnings.push(`${over} installs are over the limit of ${MAX_INSTALLS}; not compared`);
  return { installs, warnings };
}

/** Marketplace name → the `installLocation` it declares (undefined when it declares none). A file that
 * is missing or unusable gives no marketplaces, and a warning when it exists but cannot be used. */
export async function readKnownMarketplaces(claudeDir: string): Promise<{ known: Map<string, string | undefined>; warnings: string[] }> {
  const known = new Map<string, string | undefined>(), warnings: string[] = [];
  const file = await readFileText(join(claudeDir, 'plugins', 'known_marketplaces.json'), 'known_marketplaces.json');
  if ('missing' in file) return { known, warnings };
  if ('reason' in file) return { known, warnings: [file.reason] };
  const entries = object(parse(file.text));
  if (!entries) return { known, warnings: ['known_marketplaces.json is not a JSON object'] };
  for (const [name, value] of Object.entries(entries)) {
    if (!NAME.test(name)) { warnings.push(`Marketplace ${shown(name)} has an unusable name; skipped`); continue; }
    const location = object(value)?.installLocation;
    known.set(name, typeof location === 'string' && location !== '' ? location : undefined);
  }
  return { known, warnings };
}
