/** Atomic publication of a prepared build into the output folder (build-command: Atomic replace,
 * Replace the whole folder and Interrupted publication; design D8). Called by src/site/command.ts.
 *
 * The staged site is `<staging>/site/`: the top-level entries of the one site (index.html, the pages'
 * folders, `_astro/`, `renewals.ics`, `_headers`, `robots.txt`, `_redirects`). Every entry of a marked
 * output folder other than the marker and the staging folders belongs to the build, so for each name
 * in the union of the existing entries and the staged ones, in sorted order, the existing entry (if
 * any) is renamed into `<staging>/old/` and the staged one (if any) is renamed into place. The
 * staged marker, in `<staging>/root/`, is the last: its rename is the commit point. `old/` is created
 * just before the first rename, so a staging folder without it never held a published entry
 * (staging.ts). The renames done are recorded in memory only. A failure before the commit undoes
 * them in reverse, so the output folder is byte for byte what it was. Renames stay on one filesystem
 * because the staging folder is inside the output folder, and none goes through a symbolic link.
 *
 * The output folder's identity (paths.ts) is checked immediately before creating `old/` and before
 * every rename, the undo's included. A mismatch (FolderChanged) stops at once: no further rename,
 * not even to undo, because the paths may now lead somewhere else.
 *
 * What can go wrong: an undo rename can fail too (a folder made read-only meanwhile). The undo then
 * stops and throws UndoFailed; the previous entries are in `<staging>/old/`, the command keeps the
 * staging folder and the person running the build restores them by hand (RESTORE_GUIDE).
 */
import { join } from 'node:path';
import { InternalError } from '../errors.js';
import { NODE_FS, type FsOps } from './fs-ops.js';
import { assertSameFolder, FolderChanged, lstatOrUndefined, type FolderIdentity } from './paths.js';
import { MARKER_NAME } from './policy.js';
import { OLD_NAME, RESTORE_GUIDE, ROOT_NAME, SITE_NAME, STAGING_PREFIX } from './staging.js';

/** A publication failed and its undo failed too: the staging folder must be kept. */
export class UndoFailed extends InternalError {}

interface Move { from: string; to: string }

/** The entries of `out` that belong to a build: everything but the marker and the staging folders. */
export function buildEntries(names: readonly string[]): string[] {
  return names.filter(name => name !== MARKER_NAME && !name.startsWith(STAGING_PREFIX)).sort();
}

/** Publish the staged entries of `staging` into `out`. On a failure before the commit, undo every
 * rename and rethrow; throws FolderChanged or UndoFailed when that is not possible. */
export function publish(out: string, staging: string, identity: FolderIdentity, ops: FsOps = NODE_FS): void {
  const done: Move[] = [];
  const move = (from: string, to: string): void => {
    assertSameFolder(identity, ops);
    ops.rename(from, to);
    done.push({ from, to });
  };
  try {
    // Reads first, the identity check right before the first change: a swap after it is caught by the next rename.
    const staged = new Set(buildEntries(ops.readdir(join(staging, SITE_NAME))));
    const names = [...new Set([...buildEntries(ops.readdir(out)), ...staged])].sort();
    assertSameFolder(identity, ops);
    ops.mkdir(join(staging, OLD_NAME));
    for (const name of [...names, MARKER_NAME]) {
      const target = join(out, name);
      const existing = lstatOrUndefined(target, ops);
      // Never rename through a link (command.ts refuses them before the build; this is the last check).
      if (existing?.isSymbolicLink()) throw new Error(`${target} is a symbolic link`);
      if (existing) move(target, join(staging, OLD_NAME, name));
      if (name === MARKER_NAME) move(join(staging, ROOT_NAME, MARKER_NAME), target);
      else if (staged.has(name)) move(join(staging, SITE_NAME, name), target);
    }
  } catch (error) {
    if (error instanceof FolderChanged) throw error;
    undo(staging, done, identity, ops, error);
    throw error;
  }
}

/** Put back the renames in `done`, latest first. Stops at the first failure: the remaining entries
 * stay where they are, which is the state the manual restore in docs/site.md starts from. */
function undo(staging: string, done: readonly Move[], identity: FolderIdentity, ops: FsOps, cause: unknown): void {
  for (const step of [...done].reverse()) {
    assertSameFolder(identity, ops);
    try {
      ops.rename(step.to, step.from);
    } catch (error) {
      throw new UndoFailed(undoFailedMessage(staging, cause, error));
    }
  }
}

function undoFailedMessage(staging: string, cause: unknown, error: unknown): string {
  const reason = (value: unknown) => (value instanceof Error ? value.message : String(value)).replace(/\s+/g, ' ').trim();
  return `stackledger build: publication failed (${reason(cause)}) and could not be undone (${reason(error)}); `
    + `the previous entries are in ${join(staging, OLD_NAME)}. The staging folder ${staging} was kept: `
    + `restore by hand as ${RESTORE_GUIDE} explains; until that folder is removed, stackledger build refuses this output folder`;
}
