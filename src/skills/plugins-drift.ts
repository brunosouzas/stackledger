/** Compare the installed Claude Code plugins with the marketplace clones on this machine
 * (skills-drift-command spec, Reading the marketplace clones and Statuses). Used by
 * src/skills/drift-command.ts. Only reads; no program runs and nothing is fetched or written.
 *
 * Why the clone and not the cache: `/plugin` keeps one clone per marketplace under
 * `<claude-dir>/plugins`; its manifest is what the next update would install. "Behind" therefore means
 * behind that clone, as fresh as Claude Code's last update of it. A clone, a plugin folder or a
 * manifest whose real path leaves the folder it must be in is not read (a link cannot send the read
 * elsewhere). The declared version is the plugin's own `plugin.json` version, else the marketplace
 * entry's, as Claude Code resolves them.
 */
import { realpath, stat } from 'node:fs/promises';
import { isAbsolute, join, resolve } from 'node:path';
import { withoutControls } from '../control.js';
import { MAX_PLUGINS, insideRoot } from './marketplace.js';
import { readBounded } from './read.js';
import { NAME, readInstalled, readKnownMarketplaces, type Install } from './plugins-installed.js';

export const STATUSES = ['current', 'behind', 'ahead', 'different', 'unversioned', 'unlisted', 'marketplace-missing', 'marketplace-unreadable'] as const;
export type Status = typeof STATUSES[number];
const MAX_BYTES = 1024 * 1024;

export interface Row { plugin: string; marketplace: string; scope: string; installed: string; declared: string | null; status: Status }
export interface Available { plugin: string; marketplace: string; declared: string | null }
export interface DriftResult { plugins: Row[]; available: Available[]; warnings: string[]; summary: Record<Status | 'plugins' | 'available', number> }

type Clone = { kind: 'ok'; listed: Map<string, string | null> } | { kind: 'missing' } | { kind: 'unreadable' };

const object = (value: unknown): Record<string, unknown> | undefined =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : undefined;
const text = (value: unknown): string | null => typeof value === 'string' && value !== '' ? value : null;
const realOf = async (path: string): Promise<string | undefined> => { try { return await realpath(path); } catch { return undefined; } };
/** A JSON file below `root`: its real path must stay inside `root` too, so a link cannot send the read elsewhere. */
async function json(path: string, name: string, root: string): Promise<{ value: unknown } | { missing: true } | { unreadable: true }> {
  const real = await realOf(path);
  if (real === undefined) return { missing: true };
  if (!insideRoot(root, real)) return { unreadable: true };
  try { if (!(await stat(real)).isFile()) return { unreadable: true }; } catch { return { missing: true }; }
  path = real;
  const read = await readBounded(path, name, { bytes: MAX_BYTES, tooLarge: 'too large', unreadable: 'unreadable' });
  if ('problem' in read) return { unreadable: true };
  try { return { value: JSON.parse(read.text.replace(/^﻿/, '')) }; } catch { return { unreadable: true }; }
}

/** The plugins a clone lists with the version each declares (null when none). */
async function readClone(pluginsReal: string, pluginsLexical: string, name: string, location: string | undefined, warnings: string[]): Promise<Clone> {
  if (location !== undefined && !isAbsolute(location)) { warnings.push(`Marketplace ${name} has a relative location; not read`); return { kind: 'unreadable' }; }
  const folder = location === undefined ? join(pluginsReal, 'marketplaces', name) : resolve(location);
  // Lexical check first, so a path the file chose is never walked by realpath outside the plugins folder.
  if (!insideRoot(pluginsReal, folder) && !insideRoot(pluginsLexical, folder)) { warnings.push(`Marketplace ${name} is outside the plugins folder; not read`); return { kind: 'unreadable' }; }
  const real = await realOf(folder);
  if (real === undefined) return { kind: 'missing' };
  if (!insideRoot(pluginsReal, real)) { warnings.push(`Marketplace ${name} is outside the plugins folder; not read`); return { kind: 'unreadable' }; }
  const manifest = await json(join(real, '.claude-plugin', 'marketplace.json'), 'marketplace.json', real);
  if ('missing' in manifest) return { kind: 'missing' };
  const entries = 'value' in manifest ? object(manifest.value)?.plugins : undefined;
  if (!Array.isArray(entries)) { warnings.push(`Marketplace ${name} has no usable manifest; not read`); return { kind: 'unreadable' }; }
  const listed = new Map<string, string | null>();
  for (const value of entries.slice(0, MAX_PLUGINS)) {
    const entry = object(value);
    if (!entry || typeof entry.name !== 'string' || !NAME.test(entry.name) || listed.has(entry.name)) continue;
    let version: string | null = null;
    if (typeof entry.source === 'string' && entry.source.startsWith('./')) {
      const pluginFolder = resolve(real, entry.source);
      const pluginReal = insideRoot(real, pluginFolder) ? await realOf(pluginFolder) : undefined;
      if (pluginReal !== undefined && insideRoot(real, pluginReal)) {
        const own = await json(join(pluginReal, '.claude-plugin', 'plugin.json'), 'plugin.json', pluginReal);
        if ('value' in own) version = text(object(own.value)?.version);
      }
    }
    listed.set(entry.name, version ?? text(entry.version));
  }
  if (entries.length > MAX_PLUGINS) warnings.push(`Marketplace ${name} lists more than ${MAX_PLUGINS} plugins; the rest are not read`);
  return { kind: 'ok', listed };
}

const SEMVER = /^(\d{1,15})\.(\d{1,15})\.(\d{1,15})(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;
interface Semver { core: number[]; pre: string[] | undefined }
function semver(version: string): Semver | undefined {
  const match = SEMVER.exec(version);
  return match ? { core: [Number(match[1]), Number(match[2]), Number(match[3])], pre: match[4]?.split('.') } : undefined;
}
function comparePre(a: string[], b: string[]): number {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i], y = b[i];
    if (x === undefined) return -1;
    if (y === undefined) return 1;
    const numeric = /^\d+$/.test(x) && /^\d+$/.test(y);
    const order = numeric ? Number(x) - Number(y) : (x < y ? -1 : x > y ? 1 : 0);
    if (order !== 0) return order < 0 ? -1 : 1;
  }
  return 0;
}
/** -1, 0 or 1 when both are semantic versions, undefined otherwise. */
export function compareVersions(a: string, b: string): number | undefined {
  const x = semver(a), y = semver(b);
  if (!x || !y) return undefined;
  for (let i = 0; i < 3; i++) if (x.core[i] !== y.core[i]) return x.core[i]! < y.core[i]! ? -1 : 1;
  if (!x.pre && !y.pre) return 0;
  if (!x.pre) return 1;
  if (!y.pre) return -1;
  return comparePre(x.pre, y.pre);
}

function statusOf(install: Install, declared: string | null): Status {
  if (declared === null) return 'unversioned';
  if (declared === install.version) return 'current';
  const order = compareVersions(install.version, declared);
  return order === undefined ? 'different' : order === 0 ? 'current' : order < 0 ? 'behind' : 'ahead';
}
const MAX_WARNINGS = 50;
const capWarnings = (all: string[]): string[] => all.length <= MAX_WARNINGS ? all : [...all.slice(0, MAX_WARNINGS), `${all.length - MAX_WARNINGS} more warnings are not shown`];
const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Compare the installs of `claudeDir` with the clones. Throws a plain Error (usage) for a missing folder or file. */
export async function pluginDrift(claudeDir: string): Promise<DriftResult> {
  const { installs, warnings } = await readInstalled(claudeDir);
  const { known, warnings: knownWarnings } = await readKnownMarketplaces(claudeDir);
  warnings.push(...knownWarnings);
  const pluginsReal = (await realOf(join(claudeDir, 'plugins'))) ?? join(claudeDir, 'plugins');
  const clones = new Map<string, Clone>();
  for (const name of [...new Set(installs.map(install => install.marketplace))].sort(byText)) {
    clones.set(name, known.has(name) ? await readClone(pluginsReal, join(claudeDir, 'plugins'), name, known.get(name), warnings) : { kind: 'missing' });
  }
  const plugins: Row[] = installs.map((install): Row => {
    const clone = clones.get(install.marketplace)!;
    const base = { plugin: install.plugin, marketplace: install.marketplace, scope: install.scope, installed: install.version };
    if (clone.kind !== 'ok') return { ...base, declared: null, status: clone.kind === 'missing' ? 'marketplace-missing' : 'marketplace-unreadable' };
    if (!clone.listed.has(install.plugin)) return { ...base, declared: null, status: 'unlisted' };
    const declared = clone.listed.get(install.plugin) ?? null;
    return { ...base, declared, status: statusOf(install, declared) };
  }).sort((a, b) => byText(a.marketplace, b.marketplace) || byText(a.plugin, b.plugin) || byText(a.scope, b.scope) || byText(a.installed, b.installed));
  const installedKeys = new Set(installs.map(install => `${install.plugin}@${install.marketplace}`));
  const available: Available[] = [];
  for (const [marketplace, clone] of clones) {
    if (clone.kind !== 'ok') continue;
    for (const [plugin, declared] of clone.listed) if (!installedKeys.has(`${plugin}@${marketplace}`)) available.push({ plugin, marketplace, declared });
  }
  available.sort((a, b) => byText(a.marketplace, b.marketplace) || byText(a.plugin, b.plugin));
  const summary = { plugins: plugins.length, available: available.length, ...Object.fromEntries(STATUSES.map(status => [status, plugins.filter(row => row.status === status).length])) } as DriftResult['summary'];
  return { plugins, available, warnings: capWarnings(warnings).map(withoutControls), summary };
}
