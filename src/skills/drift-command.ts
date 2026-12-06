/** `stackledger skills drift [--claude-dir <folder>] [--format text|json]` (skills-drift-command spec).
 * Called by src/skills/command.ts; run `node dist/cli.js skills drift --claude-dir examples/northwind-claude`.
 *
 * Compares the Claude Code plugins installed on this machine with the marketplace clones Claude Code
 * keeps beside them (src/skills/plugins-drift.ts). Read only: no program, no network, nothing written.
 * A usage problem, a missing Claude folder or a missing or unusable installed_plugins.json throws a
 * plain Error before anything is written (src/cli.ts prints it with the usage, exit 2); a failure
 * while comparing is an InternalError (exit 1). Drift itself is not a failure: exit 0.
 *
 * The folder is `--claude-dir`, else CLAUDE_CONFIG_DIR, else `~/.claude`. Text lines lose control
 * characters and JSON has U+007F–U+009F as `\u` escapes (src/control.ts). Warnings go on stderr.
 */
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { escapeJsonControls, withoutControls } from '../control.js';
import { internal } from '../errors.js';
import { writeStdout } from '../stdout.js';
import { pluginDrift, STATUSES, type DriftResult } from './plugins-drift.js';

export const SKILLS_DRIFT_FORMATS = ['text', 'json'] as const;
type Format = typeof SKILLS_DRIFT_FORMATS[number];

const clean = (text: string): string => withoutControls(text).replace(/[\p{Cf}]/gu, '');

export function formatDriftText(result: DriftResult): string {
  const lines = result.plugins.map(row => clean(`${row.plugin}@${row.marketplace} ${row.scope} ${row.installed} -> ${row.declared ?? '-'} ${row.status}`));
  const s = result.summary;
  lines.push(`plugins: ${s.plugins}, ${STATUSES.map(status => `${status}: ${s[status]}`).join(', ')}, available: ${s.available}`);
  return lines.join('\n') + '\n';
}
export function formatDriftJson(result: DriftResult): string {
  return escapeJsonControls(JSON.stringify({ plugins: result.plugins, available: result.available, warnings: result.warnings, summary: result.summary })) + '\n';
}

export async function skillsDriftCommand(args: string[], env: NodeJS.ProcessEnv = process.env): Promise<void> {
  const { values, positionals } = parseArgs({ args, strict: true, allowPositionals: true, options: { 'claude-dir': { type: 'string' }, format: { type: 'string' } } });
  if (positionals.length > 2) throw new Error('skills drift takes no folder; use --claude-dir <folder>');
  const format = values.format ?? 'text';
  if (!SKILLS_DRIFT_FORMATS.includes(format as Format)) throw new Error(`Unknown format; allowed formats: ${SKILLS_DRIFT_FORMATS.join(', ')}`);
  if (values['claude-dir'] === '') throw new Error('--claude-dir needs a folder');
  const claudeDir = resolve(values['claude-dir'] ?? (env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude')));
  let output: string, result: DriftResult;
  try { result = await pluginDrift(claudeDir); } catch (error) {
    // The folder and file checks are usage errors; anything else is a bug.
    if (error instanceof Error && error.constructor === Error) throw error;
    throw internal('skills drift', error);
  }
  try { output = format === 'json' ? formatDriftJson(result) : formatDriftText(result); } catch (error) { throw internal('skills drift', error); }
  if (result.warnings.length) process.stderr.write(result.warnings.map(w => `warning: ${w}\n`).join(''));
  await writeStdout(output, 'stackledger skills drift: cannot write the output');
}
