/** Fictitious Claude Code folders for the skills drift tests, built in a temporary folder (test/helpers.ts
 * removes it after each test). Never the real ~/.claude: the tests only ever name the folder they made.
 *
 * claudeDir({ installed, known, clones, files }): `installed` is the `plugins` member of installed_plugins.json
 * (or a whole text), `known` is known_marketplaces.json (object or text), `clones` maps a marketplace name to
 * its manifest `plugins` list (each `[name, entry fields, plugin.json version]`), written under
 * plugins/marketplaces/<name>, and `files` adds raw files.
 */
import { folder } from './helpers.js';

export type CloneEntry = { name: string; version?: string; source?: unknown; own?: string };
export interface ClaudeDirOptions {
  installed?: Record<string, unknown> | string;
  known?: Record<string, unknown> | string | null;
  clones?: Record<string, CloneEntry[]>;
  files?: Record<string, string>;
}

export function claudeDir(options: ClaudeDirOptions = {}): string {
  const files: Record<string, string> = { ...options.files };
  if (options.installed !== undefined) {
    files['plugins/installed_plugins.json'] = typeof options.installed === 'string' ? options.installed : JSON.stringify({ version: 2, plugins: options.installed });
  }
  const clones = options.clones ?? {};
  if (options.known !== null) {
    const known = options.known ?? Object.fromEntries(Object.keys(clones).map(name => [name, { source: { source: 'github', repo: `northwind/${name}` } }]));
    files['plugins/known_marketplaces.json'] = typeof known === 'string' ? known : JSON.stringify(known);
  }
  for (const [name, entries] of Object.entries(clones)) {
    const plugins = entries.map(entry => ({
      name: entry.name,
      source: entry.source ?? `./plugins/${entry.name}`,
      ...(entry.version === undefined ? {} : { version: entry.version }),
    }));
    files[`plugins/marketplaces/${name}/.claude-plugin/marketplace.json`] = JSON.stringify({ name, owner: { name: 'Northwind' }, plugins });
    for (const entry of entries) {
      if (entry.own !== undefined) files[`plugins/marketplaces/${name}/plugins/${entry.name}/.claude-plugin/plugin.json`] = JSON.stringify({ name: entry.name, version: entry.own });
    }
  }
  return folder(files);
}

export const install = (version: string, scope?: string) => ({ ...(scope === undefined ? {} : { scope }), installPath: '/Users/username/.claude/plugins/cache/x', version });
