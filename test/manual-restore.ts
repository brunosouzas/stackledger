/** The manual restore of docs/site.md ("Restoring after a failed publication"), step by step, so the
 * tests prove that following the documentation brings the previous build back byte for byte.
 * Used by test/unit/site-publish.test.ts and test/integration/build.test.ts.
 */
import { existsSync, readdirSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';

export function manualRestore(out: string, staging: string): void {
  // Step 1: no staged marker means the publication had committed; only the staging folder goes.
  if (existsSync(join(staging, 'root', '.stackledger-build'))) {
    // Step 2: a name listed in `entries` whose staged copy left the staging folder came from the
    // failed build: delete it from <out>.
    for (const name of readFileSync(join(staging, 'entries'), 'utf8').split('\n').filter(Boolean)) {
      if (!existsSync(join(staging, 'site', name))) rmSync(join(out, name), { recursive: true, force: true });
    }
    // Step 3: move every entry of old/ back.
    for (const name of readdirSync(join(staging, 'old'))) renameSync(join(staging, 'old', name), join(out, name));
  }
  // Step 4: remove the staging folder.
  rmSync(staging, { recursive: true });
}
