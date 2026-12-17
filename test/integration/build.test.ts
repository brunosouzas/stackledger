/** `stackledger build` against the built CLI: every build-command scenario (catalogue-site task 4.1).
 * Build first with npm run build. Each case runs the real command in a child process; folders live
 * in one temporary directory removed after the file. Heavy cases run concurrently.
 *
 * Failures and output-folder swaps are injected through build-with-faults.mjs, a test-only entry
 * point that passes a wrapped FsOps (test/fs-wrapper.mjs) to the command. test/unit/site-publish.test.ts
 * covers every publication and undo step in process. Catalogues are fictitious.
 */
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { execFile, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { component, layout, licence, line, set, settings } from '../unit/helpers.js';
import { yaml } from './mcp-helpers.js';
import { cli, netFlags, netTrap, root, trapBound, trapProblems } from './helpers.js';
import { MARKER, MARKER_NAME } from '../../src/site/policy.js';
import { manualRestore } from '../manual-restore.js';
import { largeCatalogue } from '../large-catalogue.js';

const DATE = '2027-06-01';
const PROXY = /serve it only behind a sign-in/;

interface Result { status: number; stdout: string; stderr: string; ms: number }

const faultEntry = join(root, 'test', 'integration', 'build-with-faults.mjs');

/** The plan test/fs-wrapper.mjs documents: calls that fail, and where the output folder is swapped. */
interface Fault { op: 'mkdir' | 'rename' | 'rmdir' | 'rm'; nth: number }
interface Plan {
  out: string;
  /** build-with-faults.mjs build hooks: a font file the packages lack, a page Astro wrote changed. */
  missingFont?: string;
  pageEdit?: { page: string; kind: 'style' | 'font-css' | 'html'; html?: string };
  fail?: Fault[];
  swap?: { to: string; kind: 'link' | 'folder'; after?: Fault; atCheck?: number };
  readOnlyStaging?: boolean;
}

interface BuildOptions { env?: Record<string, string>; flags?: string[]; plan?: Plan }

/** Run the built CLI asynchronously, so several builds can run at the same time. With `plan`, run
 * the test-only entry point instead, which passes a wrapped FsOps to the command. */
function build(args: string[], options: BuildOptions = {}): Promise<Result> {
  const start = performance.now();
  const entry = options.plan ? [faultEntry, JSON.stringify(options.plan)] : [cli];
  return new Promise(resolve => {
    execFile(process.execPath, [...(options.flags ?? []), ...entry, ...args],
      { env: { ...process.env, NODE_OPTIONS: '', ...options.env }, timeout: 180_000, maxBuffer: 64 * 1024 * 1024 },
      (error, stdout, stderr) => {
        const status = error ? (typeof error.code === 'number' ? error.code : -1) : 0;
        resolve({ status, stdout, stderr, ms: performance.now() - start });
      });
  });
}

let base = '';
let counter = 0;
const fresh = (name: string) => join(base, `${name}-${++counter}`);

function writeFolder(path: string, files: Record<string, string>): string {
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(dirname(join(path, file)), { recursive: true });
    writeFileSync(join(path, file), content);
  }
  mkdirSync(path, { recursive: true });
  return path;
}

/** Every entry under `dir` as relative path -> 'dir', 'link:<target>' or the SHA-256 of the file
 * (byte-for-byte comparison). Links are recorded, never followed. */
function snapshot(dir: string): Record<string, string> {
  const result: Record<string, string> = {};
  const walk = (relative: string) => {
    for (const entry of readdirSync(join(dir, relative), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const path = join(relative, entry.name);
      if (entry.isSymbolicLink()) {
        result[path] = `link:${readlinkSync(join(dir, path))}`;
      } else if (entry.isDirectory()) {
        result[path] = 'dir';
        walk(path);
      } else {
        result[path] = createHash('sha256').update(readFileSync(join(dir, path))).digest('hex');
      }
    }
  };
  walk('');
  return result;
}

/** Number of HTML pages under a site folder. */
const pagesIn = (dir: string) => readdirSync(dir, { recursive: true }).filter(file => String(file).endsWith('.html')).length;
const staging = (out: string) => readdirSync(out).filter(name => name.startsWith('.stackledger-tmp-'));
const lines = (text: string) => text.trimEnd().split('\n');

const depends = (document: unknown, refs: string[]) => set(document, 'spec.dependsOn', refs);
const stops = (name: string, names: string[]) => set(line(name), 'spec.stops', names.map(item => `component:${item}`));

function smallCatalogue(extra: unknown[] = []): Record<string, string> {
  return {
    'catalog-info.yaml': yaml(
      depends(component('editor'), ['resource:licence-editor', 'component:forge']),
      component('forge'),
      component('linear'),
      set(licence('licence-editor'), 'spec.licence.cost', 98765),
      stops('ship', ['linear', 'editor', 'forge']),
      ...extra,
    ),
  };
}

let catalogue = '';
let oneSite: { out: string; result: Result };

beforeAll(async () => {
  // The real path: the permission model grants paths as written, and macOS links /var to /private/var.
  base = realpathSync(mkdtempSync(join(tmpdir(), 'stackledger-build-')));
  catalogue = writeFolder(join(base, 'catalogue'), smallCatalogue());
  const out = join(base, 'public');
  oneSite = { out, result: await build(['build', catalogue, '--out', out, '--date', DATE]) };
}, 120_000);

afterAll(() => {
  // Unreadable fixtures need their modes back before the recursive removal.
  const restore = (path: string) => {
    chmodSync(path, 0o755);
    for (const entry of readdirSync(path, { withFileTypes: true })) if (entry.isDirectory()) restore(join(path, entry.name));
  };
  if (base) {
    restore(base);
    rmSync(base, { recursive: true, force: true });
  }
});

describe('Command', () => {
  test('One site at the root', () => {
    const { out, result } = oneSite;
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toBe('');
    expect(existsSync(join(out, 'index.html'))).toBe(true);
    expect(existsSync(join(out, 'software', 'forge', 'index.html'))).toBe(true);
    expect(existsSync(join(out, 'full'))).toBe(false);
    expect(existsSync(join(out, 'staff'))).toBe(false);
    const names = readdirSync(out);
    for (const name of ['.stackledger-build', '_headers', '_redirects', 'robots.txt', 'index.html', 'map', 'reports', 'renewals.ics']) expect(names).toContain(name);
    // The report date is the build date too (licence-reports, Site report date).
    expect(readFileSync(join(out, 'reports', 'index.html'), 'utf8')).toContain(`renewals on ${DATE},`);
  });

  test('Proxy reminder', () => {
    const { out, result } = oneSite;
    const report = lines(result.stderr);
    expect(report.at(-1)).toMatch(PROXY);
    expect(pagesIn(out)).toBeGreaterThanOrEqual(8);
    expect(report).toContain(`Built the site in ${out} (${pagesIn(out)} pages)`);
  });

  test('Old addresses redirect', () => {
    expect(readFileSync(join(oneSite.out, '_redirects'), 'utf8')).toBe('/full / 301\n/full/* /:splat 301\n');
  });
});

describe('Earlier builds', () => {
  test.concurrent('Stale full and staff sites removed', async () => {
    const out = fresh('from-two-sites');
    writeFolder(out, { [MARKER_NAME]: MARKER, 'full/index.html': 'old full\n', 'staff/index.html': 'old staff\n', '_headers': 'old\n', 'robots.txt': 'old\n', '_redirects': '/ /staff/ 302\n' });
    const result = await build(['build', catalogue, '--out', out, '--date', DATE]);
    expect(result.status, result.stderr).toBe(0);
    expect(existsSync(join(out, 'full'))).toBe(false);
    expect(existsSync(join(out, 'staff'))).toBe(false);
    expect(staging(out)).toEqual([]);
    const clean = fresh('clean-one-site');
    expect((await build(['build', catalogue, '--out', clean, '--date', DATE])).status).toBe(0);
    expect(snapshot(out)).toEqual(snapshot(clean));
  }, 180_000);

  test.concurrent('Deprecated site settings warn and change nothing', async () => {
    const folder = writeFolder(fresh('deprecated'), { ...smallCatalogue(), 'stackledger.yaml': yaml(settings('settings', { sites: ['full'] })) });
    const out = fresh('deprecated-out');
    const result = await build(['build', folder, '--out', out, '--date', DATE]);
    expect(result.status, result.stderr).toBe(0);
    const warnings = (text: string) => Number(/(\d+) warnings?/.exec(text)![1]);
    expect(warnings(result.stderr)).toBe(warnings(oneSite.result.stderr) + 1);
    expect(existsSync(join(out, 'index.html'))).toBe(true);
    expect(existsSync(join(out, 'full'))).toBe(false);
  }, 120_000);
});

describe('Usage errors', () => {
  test('Missing out', async () => {
    const before = snapshot(base);
    const result = await build(['build', catalogue]);
    expect(result.status).toBe(2);
    expect(result.stdout).toBe('');
    expect(result.stderr).toMatch(/^--out is required\nUsage:/);
    expect(snapshot(base)).toEqual(before);
  });

  test('Impossible date', async () => {
    const before = snapshot(base);
    const out = fresh('date');
    const result = await build(['build', catalogue, '--out', out, '--date', '2027-02-30']);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('real YYYY-MM-DD');
    expect(existsSync(out)).toBe(false);
    expect(snapshot(base)).toEqual(before);
  });

  test('Date too late for the report window', async () => {
    const out = fresh('late-date');
    const result = await build(['build', catalogue, '--out', out, '--date', '9999-12-01']);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('no later than 9999-12-30');
    expect(existsSync(out)).toBe(false);
  });

  test('Every usage error prints a reason and usage, and creates or changes nothing', async () => {
    const out = join(base, 'never');
    const file = join(base, 'catalogue', 'catalog-info.yaml');
    const locked = join(base, 'locked');
    mkdirSync(locked);
    chmodSync(locked, 0);
    const outFile = join(base, 'out-file.txt');
    writeFileSync(outFile, 'not a folder\n');
    const before = snapshot(join(base, 'catalogue'));
    const cases = [
      ['build'],
      ['build', '--out', out],
      ['build', catalogue, '--out'],
      ['build', catalogue, '--out', out, '--fast'],
      ['build', catalogue, '--out', out, '--view', 'staff'],
      ['build', catalogue, catalogue, '--out', out],
      ['build', catalogue, '--out', out, '--date', '2027-6-01'],
      ['build', join(base, 'absent'), '--out', out],
      ['build', file, '--out', out],
      ['build', locked, '--out', out],
      ['build', catalogue, '--out', outFile],
    ];
    const results = await Promise.all(cases.map(args => build(args)));
    results.forEach((result, i) => {
      const label = cases[i]!.join(' ');
      expect(result.status, label).toBe(2);
      expect(result.stdout, label).toBe('');
      expect(result.stderr, label).toMatch(/.+\nUsage:/);
    });
    expect(existsSync(out)).toBe(false);
    expect(readFileSync(outFile, 'utf8')).toBe('not a folder\n');
    expect(snapshot(join(base, 'catalogue'))).toEqual(before);
  });

  test('Help wins over invalid arguments', async () => {
    const out = fresh('help');
    for (const args of [['build', '--help'], ['build', catalogue, '--out', out, '--date', 'never', '--help']]) {
      const result = await build(args);
      expect(result.status).toBe(0);
      expect(result.stdout).toContain('stackledger build <folder> --out <dir> [--date YYYY-MM-DD] [--skills <folder>]...');
      expect(result.stderr).toBe('');
    }
    expect(existsSync(out)).toBe(false);
  });
});

describe('Safe output folder', () => {
  test('Output inside the catalogue', async () => {
    const before = snapshot(catalogue);
    const result = await build(['build', catalogue, '--out', join(catalogue, 'site')]);
    expect(result.status).toBe(2);
    expect(result.stderr).toMatch(/^Output folder must not be the catalogue folder or inside it\nUsage:/);
    expect(snapshot(catalogue)).toEqual(before);
  });

  test('Output is the catalogue, contains it, or reaches it through a link', async () => {
    const parent = writeFolder(fresh('parent'), { '.stackledger-build': 'marker\n' });
    const inner = writeFolder(join(parent, 'catalogue'), smallCatalogue());
    const link = join(base, `link-${++counter}`);
    symlinkSync(inner, link);
    const before = snapshot(parent);
    const cases: [string, RegExp][] = [
      [inner, /inside it/],
      [parent, /must not contain the catalogue folder/],
      [link, /inside it/],
      [join(link, 'site'), /inside it/],
    ];
    for (const [out, message] of cases) {
      const result = await build(['build', inner, '--out', out]);
      expect(result.status, out).toBe(2);
      expect(result.stderr, out).toMatch(message);
    }
    expect(snapshot(parent)).toEqual(before);
  });

  test('Names that begin with two dots are still inside the folder', async () => {
    // `..review-probe` is a child of the catalogue, not its parent: relative() gives '..review-probe'.
    const folder = writeFolder(fresh('dots'), smallCatalogue());
    const beforeFolder = snapshot(folder);
    const inside = await build(['build', folder, '--out', join(folder, '..review-probe')]);
    expect(inside.status, inside.stderr).toBe(2);
    expect(inside.stderr).toMatch(/inside it/);
    expect(snapshot(folder)).toEqual(beforeFolder);

    // The other direction: a marked output folder holding a catalogue named `..catalogue`.
    const parent = writeFolder(fresh('dots-parent'), { [MARKER_NAME]: MARKER });
    const inner = writeFolder(join(parent, '..catalogue'), smallCatalogue());
    const beforeParent = snapshot(parent);
    const containing = await build(['build', inner, '--out', parent]);
    expect(containing.status, containing.stderr).toBe(2);
    expect(containing.stderr).toMatch(/must not contain the catalogue folder/);
    expect(snapshot(parent)).toEqual(beforeParent);
  });

  test.concurrent('A sibling whose name begins with two dots is outside and accepted', async () => {
    const folder = writeFolder(fresh('dots-sibling'), smallCatalogue());
    const out = join(dirname(folder), `..sibling-${++counter}`);
    const result = await build(['build', folder, '--out', out, '--date', DATE]);
    expect(result.status, result.stderr).toBe(0);
    expect(existsSync(join(out, 'index.html'))).toBe(true);
  }, 120_000);

  test('Unrelated non-empty folder', async () => {
    const out = writeFolder(fresh('notes'), { 'notes.txt': 'keep me\n' });
    const result = await build(['build', catalogue, '--out', out]);
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('not empty');
    expect(readdirSync(out)).toEqual(['notes.txt']);
    expect(readFileSync(join(out, 'notes.txt'), 'utf8')).toBe('keep me\n');
  });
});

describe('Marker and published entries', () => {
  const NOT_OURS = /not written by stackledger build/;

  test('A marker that is not the regular file stackledger writes is refused', async () => {
    const elsewhere = writeFolder(fresh('real-marker'), { [MARKER_NAME]: MARKER });
    const cases: [string, (out: string) => void][] = [
      ['directory', out => mkdirSync(join(out, MARKER_NAME))],
      ['symbolic link', out => symlinkSync(join(elsewhere, MARKER_NAME), join(out, MARKER_NAME))],
      ['wrong content', out => writeFileSync(join(out, MARKER_NAME), 'marker\n')],
    ];
    const outs = cases.map(([, make]) => {
      const out = writeFolder(fresh('marker'), { 'notes.txt': 'keep me\n' });
      make(out);
      return { out, before: snapshot(out) };
    });
    const results = await Promise.all(outs.map(({ out }) => build(['build', catalogue, '--out', out, '--date', DATE])));
    results.forEach((result, i) => {
      const label = cases[i]![0];
      expect(result.status, `${label}: ${result.stderr}`).toBe(2);
      expect(result.stderr, label).toMatch(NOT_OURS);
      expect(snapshot(outs[i]!.out), label).toEqual(outs[i]!.before);
    });
    expect(snapshot(elsewhere)).toEqual({ [MARKER_NAME]: expect.any(String) });
  }, 120_000);

  test('A published entry that is a symbolic link is refused', async () => {
    const names = ['index.html', 'map', '_headers', 'robots.txt'];
    const cases = names.map(name => {
      const out = writeFolder(fresh('linked'), { [MARKER_NAME]: MARKER });
      const target = writeFolder(fresh('link-target'), { 'keep.txt': 'keep me\n' });
      symlinkSync(target, join(out, name));
      return { name, out, target, before: snapshot(out), targetBefore: snapshot(target) };
    });
    const results = await Promise.all(cases.map(({ out }) => build(['build', catalogue, '--out', out, '--date', DATE])));
    results.forEach((result, i) => {
      const { name, out, target, before, targetBefore } = cases[i]!;
      expect(result.status, `${name}: ${result.stderr}`).toBe(2);
      expect(result.stderr, name).toContain(`${name} is a symbolic link`);
      expect(snapshot(out), name).toEqual(before);
      expect(snapshot(target), name).toEqual(targetBefore);
    });
  }, 120_000);
});

describe('Atomic replace', () => {
  test.concurrent('Rebuild', async () => {
    const out = fresh('rebuild');
    const first = await build(['build', catalogue, '--out', out, '--date', DATE]);
    expect(first.status, first.stderr).toBe(0);
    expect(existsSync(join(out, 'software', 'forge', 'index.html'))).toBe(true);
    // A crashed earlier build left a staging folder: the next build removes it first.
    writeFolder(join(out, '.stackledger-tmp-crashed'), { 'site/secret.html': 'old file\n' });
    const smaller = writeFolder(fresh('smaller'), {
      'catalog-info.yaml': yaml(component('editor'), component('linear'), stops('ship', ['linear', 'editor'])),
    });
    const second = await build(['build', smaller, '--out', out, '--date', DATE]);
    expect(second.status, second.stderr).toBe(0);
    expect(existsSync(join(out, 'software', 'forge'))).toBe(false);
    expect(staging(out)).toEqual([]);
    // Nothing of the first build remains: the output equals a build into an empty folder.
    const clean = fresh('clean');
    expect((await build(['build', smaller, '--out', clean, '--date', DATE])).status).toBe(0);
    expect(snapshot(out)).toEqual(snapshot(clean));
  }, 120_000);

  describe('Failure leaves the old site', () => {
    let seed = '';
    beforeAll(async () => {
      seed = fresh('seed');
      const result = await build(['build', catalogue, '--out', seed, '--date', DATE]);
      expect(result.status, result.stderr).toBe(0);
    }, 120_000);

    const copySeed = (name: string) => {
      const out = fresh(name);
      cpSync(seed, out, { recursive: true });
      return out;
    };
    const otherCatalogue = () => writeFolder(fresh('other'), smallCatalogue([component('extra')]));

    // A rebuild over an earlier build creates the staging folder (mkdir 1) and its old/ (mkdir 2),
    // then renames twice per entry (the old one into old/, the new one into place) and twice for the
    // marker, which comes last: the last rename is the commit point.
    let renames = 0;
    beforeAll(() => { renames = 2 * (readdirSync(seed).filter(name => name !== MARKER_NAME).length + 1); });
    test('Failure leaves the old site at every step', async () => {
      const steps: [string, Omit<Plan, 'out'>][] = [
        ['prepare', { readOnlyStaging: true }],
        ['old/', { fail: [{ op: 'mkdir', nth: 2 }] }],
        ...Array.from({ length: renames }, (_, i): [string, Omit<Plan, 'out'>] => [`rename ${i + 1}`, { fail: [{ op: 'rename', nth: i + 1 }] }]),
      ];
      expect(steps.length).toBeGreaterThan(20);
      for (let from = 0; from < steps.length; from += 6) {
        await Promise.all(steps.slice(from, from + 6).map(async ([label, plan]) => {
          const out = copySeed('fail');
          const before = snapshot(out);
          const result = await build(['build', otherCatalogue(), '--out', out, '--date', '2031-01-01'], { plan: { out, ...plan } });
          expect(result.status, `${label}: ${result.stderr}`).toBe(1);
          expect(result.stderr, label).toMatch(/^stackledger build: internal error: /);
          expect(staging(out), label).toEqual([]);
          expect(snapshot(out), label).toEqual(before);
        }));
      }
    }, 600_000);

    test.concurrent('Undo failed; Next build after a failed undo; the documented manual restore', async () => {
      const out = copySeed('undo');
      const before = snapshot(out);
      // Rename 5 (the old _redirects into old/) fails, then the first undo rename fails too.
      const failed = await build(['build', otherCatalogue(), '--out', out, '--date', '2031-01-01'], { plan: { out, fail: [{ op: 'rename', nth: 5 }, { op: 'rename', nth: 6 }] } });
      expect(failed.status, failed.stderr).toBe(1);
      expect(staging(out)).toHaveLength(1);
      const kept = join(out, staging(out)[0]!);
      expect(failed.stderr).toMatch(/^stackledger build: publication failed \(injected rename failure \(call 5\)\) and could not be undone/);
      expect(failed.stderr).toContain(`The staging folder ${kept} was kept: restore by hand as docs/site.md, section "Restoring after a failed publication" explains`);
      expect(readdirSync(join(kept, 'old')).length).toBeGreaterThan(0);

      // The next build refuses the output folder, naming the staging folder, and changes nothing.
      const stuck = snapshot(out);
      const next = await build(['build', catalogue, '--out', out, '--date', DATE]);
      expect(next.status, next.stderr).toBe(1);
      expect(next.stderr).toBe(`stackledger build: ${kept} holds entries that an earlier publication replaced (its old/ folder); nothing was changed. Restore them by hand as docs/site.md, section "Restoring after a failed publication" explains, then remove that folder\n`);
      expect(snapshot(out)).toEqual(stuck);

      // Following docs/site.md brings the earlier build back byte for byte; then builds work again.
      manualRestore(out, kept);
      expect(snapshot(out)).toEqual(before);
      const again = await build(['build', catalogue, '--out', out, '--date', DATE]);
      expect(again.status, again.stderr).toBe(0);
      expect(snapshot(out)).toEqual(snapshot(seed));
    }, 120_000);

    test.concurrent('Stale staging before publication', async () => {
      // A build that crashed before publishing left staging folders without old/, one holding a link.
      const elsewhere = writeFolder(fresh('elsewhere'), { 'keep.txt': 'keep me\n' });
      const elsewhereBefore = snapshot(elsewhere);
      const rebuilt = copySeed('stale');
      const first = fresh('stale-first');
      for (const out of [rebuilt, first]) {
        writeFolder(join(out, '.stackledger-tmp-crashed'), { 'site/secret.html': 'a file\n' });
        symlinkSync(elsewhere, join(out, '.stackledger-tmp-crashed', 'link'));
      }
      // `first` holds only the staging folder: a first build that crashed, so there is no marker yet.
      const results = await Promise.all([rebuilt, first].map(out => build(['build', catalogue, '--out', out, '--date', DATE])));
      for (const result of results) expect(result.status, result.stderr).toBe(0);
      for (const out of [rebuilt, first]) {
        expect(staging(out)).toEqual([]);
        expect(snapshot(out)).toEqual(snapshot(seed));
      }
      expect(snapshot(elsewhere)).toEqual(elsewhereBefore);
    }, 120_000);

    test('Staging folders that are not removable: old/ of any kind (exit 1), a link or a file (exit 2), nothing changes', async () => {
      const elsewhere = writeFolder(fresh('elsewhere'), { 'keep.txt': 'keep me\n' });
      const cases: [string, number, (out: string) => void][] = [
        ['old/ is a file', 1, out => writeFolder(join(out, '.stackledger-tmp-a'), { old: 'x\n' })],
        ['old/ is a link', 1, out => symlinkSync(elsewhere, join(writeFolder(join(out, '.stackledger-tmp-a'), {}), 'old'))],
        ['staging is a link', 2, out => symlinkSync(elsewhere, join(out, '.stackledger-tmp-a'))],
        ['staging is a file', 2, out => writeFileSync(join(out, '.stackledger-tmp-a'), 'x\n')],
      ];
      const outs = cases.map(([, , make]) => {
        const out = copySeed('refused');
        make(out);
        return { out, before: snapshot(out) };
      });
      const elsewhereBefore = snapshot(elsewhere);
      const results = await Promise.all(outs.map(({ out }) => build(['build', catalogue, '--out', out, '--date', DATE])));
      results.forEach((result, i) => {
        const [label, status] = cases[i]!;
        expect(result.status, `${label}: ${result.stderr}`).toBe(status);
        expect(result.stderr, label).toContain('.stackledger-tmp-a');
        expect(snapshot(outs[i]!.out), label).toEqual(outs[i]!.before);
      });
      expect(snapshot(elsewhere)).toEqual(elsewhereBefore);
    }, 120_000);

    // The build cannot hold the output folder open; it re-checks the folder's real path and identity
    // immediately before each change, and stops when the folder was swapped for a link or for another
    // real folder. Check 1 records the identity; check 2 comes before the staging folder is created,
    // check 3 after the site is prepared (before old/); the last rename is the commit, before the cleanup.
    const swaps: [string, 'link' | 'folder', { atCheck?: number; afterCommit?: true }][] = [];
    for (const kind of ['link', 'folder'] as const) {
      swaps.push([`${kind}, before the staging folder`, kind, { atCheck: 2 }]);
      swaps.push([`${kind}, before publication`, kind, { atCheck: 3 }]);
      swaps.push([`${kind}, before the cleanup`, kind, { afterCommit: true }]);
    }
    test.concurrent.each(swaps)('Folder swapped during a build (%s)', async (label, kind, point) => {
      const out = copySeed('swapped');
      const other = writeFolder(fresh('elsewhere'), { [MARKER_NAME]: MARKER, 'index.html': 'another site\n' });
      const otherBefore = snapshot(other);
      const swap = { to: other, kind, ...(point.afterCommit ? { after: { op: 'rename' as const, nth: renames } } : { atCheck: point.atCheck }) };
      const result = await build(['build', otherCatalogue(), '--out', out, '--date', DATE], { plan: { out, swap } });
      expect(result.status, result.stderr).toBe(1);
      expect(result.stderr).toBe(`stackledger build: the output folder ${out} was moved or replaced during the build; stopped without further changes\nchanges after the swap: none\n`);
      expect(snapshot(kind === 'link' ? other : out)).toEqual(otherBefore);
      // The real folder, now at <out>-moved, holds a complete build (the earlier one, or the new one
      // after the commit) and, from the publication on, the staging folder left as it was.
      const moved = `${out}-moved`;
      expect(readFileSync(join(moved, MARKER_NAME), 'utf8')).toBe(MARKER);
      expect(staging(moved)).toHaveLength(point.atCheck === 2 ? 0 : 1);
      if (!point.afterCommit) {
        const published = (dir: string) => Object.fromEntries(Object.entries(snapshot(dir)).filter(([path]) => !path.startsWith('.stackledger-tmp-')));
        expect(published(moved), label).toEqual(snapshot(seed));
      }
    }, 120_000);

    test.concurrent('There is no step after the marker rename', async () => {
      const out = copySeed('after-marker');
      const result = await build(['build', catalogue, '--out', out, '--date', DATE], { plan: { out, fail: [{ op: 'rename', nth: renames + 1 }] } });
      expect(result.status, result.stderr).toBe(0);
      expect(snapshot(out)).toEqual(snapshot(seed));
    }, 120_000);

    // After the commit the cleanup removes old/ (rm 1), then the staging folder (rm 2).
    test.concurrent('A cleanup failure after the commit is a warning', async () => {
      const [partly, kept] = [copySeed('cleanup'), copySeed('cleanup-old')];
      const [result, keptResult] = await Promise.all([
        build(['build', catalogue, '--out', partly, '--date', DATE], { plan: { out: partly, fail: [{ op: 'rm', nth: 2 }] } }),
        build(['build', catalogue, '--out', kept, '--date', DATE], { plan: { out: kept, fail: [{ op: 'rm', nth: 1 }] } }),
      ]);
      expect(result.status, result.stderr).toBe(0);
      expect(result.stderr).toMatch(/Warning: the build is published, but .*\.stackledger-tmp-\w+ could not be removed \(injected rm failure \(call 2\)\); the next build removes it/);
      expect(lines(result.stderr).at(-1)).toMatch(PROXY);
      expect(staging(partly)).toHaveLength(1);
      // Without old/, the leftover staging folder is removed by the next build.
      expect((await build(['build', catalogue, '--out', partly, '--date', DATE])).status).toBe(0);
      expect(staging(partly)).toEqual([]);
      expect(snapshot(partly)).toEqual(snapshot(seed));

      // With old/ still there, the warning says to remove it by hand; the next build refuses meanwhile.
      expect(keptResult.status, keptResult.stderr).toBe(0);
      expect(keptResult.stderr).toMatch(/could not be removed \(injected rm failure \(call 1\)\); it holds only the entries this build replaced: remove it by hand/);
      expect((await build(['build', catalogue, '--out', kept, '--date', DATE])).status).toBe(1);
    }, 120_000);
  });
});

test.concurrent('Catalogue text that mentions staging folders builds', async () => {
  const text = 'Clean up .stackledger-tmp-* after a crashed build';
  const folder = writeFolder(fresh('mentions-staging'), smallCatalogue([set(component('janitor'), 'metadata.description', text)]));
  const out = fresh('mentions-staging-out');
  const result = await build(['build', folder, '--out', out, '--date', DATE]);
  expect(result.status, result.stderr).toBe(0);
  expect(readFileSync(join(out, 'software', 'janitor', 'index.html'), 'utf8')).toContain(text);
}, 120_000);

test.concurrent('The shipped CLI ignores the old STACKLEDGER_TEST_FAIL variable', async () => {
  const out = fresh('no-env-hook');
  const result = await build(['build', catalogue, '--out', out, '--date', DATE], { env: { STACKLEDGER_TEST_FAIL: 'prepare' } });
  expect(result.status, result.stderr).toBe(0);
  expect(existsSync(join(out, 'index.html'))).toBe(true);
}, 120_000);

test('Documented', () => {
  const text = readFileSync(join(root, 'docs', 'site.md'), 'utf8').replace(/\s+/g, ' ');
  expect(text).toMatch(/Never serve the output folder while a build runs/);
  expect(text).toMatch(/Publish only the site's files, and only after the command exits with code 0/);
  expect(text).toMatch(/every entry of the output folder except the `\.stackledger-build` marker/);
  // The manual restore that an Undo failed message points to.
  expect(text).toContain('### Restoring after a failed publication');
});

const permission = spawnSync(process.execPath, ['--help'], { encoding: 'utf8' }).stdout;
const sandboxSupported = /\s--permission\b/.test(permission) && permission.includes('--allow-addons');

test.concurrent('Sandboxed build', async context => {
  if (!sandboxSupported) {
    context.skip('This Node version has no stable --permission flag with --allow-addons (Node >= 22.13 has them)');
    return;
  }
  const folder = writeFolder(fresh('sandbox-catalogue'), smallCatalogue());
  const out = fresh('sandbox-out');
  // The command must read the staging folder back, so --out is readable too; it is the only writable path.
  mkdirSync(out);
  const before = snapshot(folder);
  const flags = ['--permission', `--allow-fs-read=${folder}`, `--allow-fs-read=${root}`, `--allow-fs-read=${out}`, `--allow-fs-write=${out}`,
    // Vite 8.4 probes these two paths unguarded to detect WSL; the Linux sandbox would throw.
    '--allow-fs-read=/proc/sys/fs/binfmt_misc/WSLInterop', '--allow-fs-read=/run/WSL',
    '--allow-addons', '--allow-child-process', '--allow-worker', ...netFlags()];
  const fakeHome = fresh('home');
  const result = await build(['build', folder, '--out', out, '--date', DATE], { flags, env: { HOME: fakeHome, TMPDIR: fakeHome } });
  expect(result.status, result.stderr).toBe(0);
  expect(result.stderr).not.toContain('ERR_ACCESS_DENIED');
  // No connection to a host other than loopback was attempted, and no server listened elsewhere
  // or stayed open (test/helpers/net-trap.mjs).
  expect(trapProblems(result.stderr)).toEqual([]);
  expect(existsSync(fakeHome)).toBe(false);
  expect(snapshot(folder)).toEqual(before);
  // The same files as the unrestricted build of the same catalogue and date.
  expect(snapshot(out)).toEqual(snapshot(oneSite.out));
}, 120_000);

// Every server the build opens (Astro's Fonts API opens one per site) listens on 127.0.0.1 and is
// closed by the end: the trap records each listen and reports one elsewhere or still open at exit.
test.concurrent('Font server on loopback', async () => {
  const out = fresh('loopback-out');
  const result = await build(['build', join(root, 'examples', 'northwind'), '--out', out, '--date', DATE], { flags: netTrap() });
  expect(result.status, result.stderr).toBe(0);
  expect(trapProblems(result.stderr)).toEqual([]);
  const bound = trapBound(result.stderr);
  expect(bound.length).toBeGreaterThanOrEqual(1);
  for (const address of bound) expect(address).toMatch(/^127\.0\.0\.1:\d+$/);
}, 120_000);

test.concurrent('One error', async () => {
  const folder = writeFolder(fresh('one-error'), smallCatalogue([set(component('broken'), 'spec.owner', undefined)]));
  const out = fresh('one-error-out');
  const [result, map] = await Promise.all([
    build(['build', folder, '--out', out, '--date', DATE]),
    build(['map', folder, '--date', DATE]),
  ]);
  expect(result.status, result.stderr).toBe(0);
  expect(existsSync(join(out, 'index.html'))).toBe(true);
  // The report: counts with the hint, the map's lines as `stackledger map` writes them, the sites, the reminder.
  const mapLines = lines(map.stderr);
  expect(mapLines[0]).toMatch(/^stackledger map: 1 error, \d+ warnings?; run stackledger validate for details$/);
  expect(mapLines).toContain('Suggested positions for MapLayout spec.stations:');
  expect(lines(result.stderr)).toEqual([
    mapLines[0]!.replace('stackledger map:', 'stackledger build:'),
    ...mapLines.slice(1),
    `Built the site in ${out} (${pagesIn(out)} pages)`,
    expect.stringMatching(PROXY),
  ]);
}, 120_000);

// catalogue-site "Missing font file", "Other style still fails" and "Font CSS differs between pages":
// the build fails naming the file or the page, and nothing is published. The reference page is the first
// in sorted order, 404.html since the not-found page.
describe('Font delivery faults', () => {
  const faults: [string, Omit<Plan, 'out'>, RegExp][] = [
    ['Missing font file', { missingFont: 'ibm-plex-serif-latin-700-italic.woff2' }, /@fontsource\/ibm-plex-serif\/files\/ibm-plex-serif-latin-700-italic\.woff2 is missing/],
    ['Other style still fails', { pageEdit: { page: 'map/index.html', kind: 'style' } }, /The site has style the build does not allow: map\/index\.html: a <style> element with "p"/],
    ['Font CSS differs between pages', { pageEdit: { page: 'software/index.html', kind: 'font-css' } }, /The site has style the build does not allow: software\/index\.html: font CSS differs from 404\.html's/],
  ];
  test.concurrent.each(faults)('%s', async (_, plan, message) => {
    const out = fresh('font-fault');
    const result = await build(['build', catalogue, '--out', out, '--date', DATE], { plan: { out, ...plan } });
    expect(result.status, result.stderr).toBe(1);
    expect(result.stderr).toMatch(/^stackledger build: internal error: /);
    expect(result.stderr).toMatch(message);
    // Nothing is published and no staging folder is left.
    expect(existsSync(out) ? readdirSync(out) : []).toEqual([]);
  }, 120_000);
});

test.concurrent('Built twice', async () => {
  // Same documents, other order and other file names: the build is still identical.
  const documents = [
    depends(component('editor'), ['resource:licence-editor', 'component:forge']),
    component('forge'), component('linear'), set(licence('licence-editor'), 'spec.licence.cost', 98765),
    stops('ship', ['linear', 'editor', 'forge']),
  ];
  const reordered = writeFolder(fresh('reordered'), {
    'z/later.yaml': yaml(...documents.slice(2).reverse()),
    'a.yaml': yaml(...documents.slice(0, 2).reverse()),
  });
  const outs = [fresh('twice'), fresh('twice'), fresh('twice-reordered')];
  const results = await Promise.all([
    build(['build', catalogue, '--out', outs[0]!, '--date', DATE]),
    build(['build', catalogue, '--out', outs[1]!, '--date', DATE]),
    build(['build', reordered, '--out', outs[2]!, '--date', DATE]),
  ]);
  for (const result of results) expect(result.status, result.stderr).toBe(0);
  const first = snapshot(outs[0]!);
  expect(Object.keys(first).length).toBeGreaterThan(20);
  expect(snapshot(outs[1]!)).toEqual(first);
  expect(snapshot(outs[2]!)).toEqual(first);
}, 120_000);

/** 280 components, 20 licences and 20 lines of 12 stops, with stored positions (a fixed seed). */
test('Large catalogue', async () => {
  const folder = writeFolder(fresh('large'), largeCatalogue());
  const out = fresh('large-out');
  const result = await build(['build', folder, '--out', out, '--date', DATE]);
  console.info(`build-command: 300 items, 20 lines: ${(result.ms / 1000).toFixed(1)} s`);
  expect(result.status, result.stderr).toBe(0);
  // At least 280 components + 20 licences + 20 journeys + map, software list and journeys list.
  expect(pagesIn(out)).toBeGreaterThanOrEqual(323);
  expect(result.stderr).toContain(`Built the site in ${out} (${pagesIn(out)} pages)`);
  expect(result.ms).toBeLessThan(90_000);
}, 180_000);
