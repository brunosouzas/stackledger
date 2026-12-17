/** Named maps against the built CLI (validate-command: Skills for named maps, Skill folders of validate;
 * catalogue-site: Named map pages, Maps navigation; build-command: Named maps build report). Build first
 * with npm run build. Uses the fictitious examples/northwind-family and variants of it in temporary folders.
 */
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { cli, root, run } from './helpers.js';

const family = join(root, 'examples', 'northwind-family');
const DATE = '2027-06-01';
let base = '';
beforeAll(() => { base = mkdtempSync(join(tmpdir(), 'stackledger-named-')); });
afterAll(() => rmSync(base, { recursive: true, force: true }));
let count = 0;
const fresh = (name: string) => join(base, `${name}-${++count}`);
function build(catalogue: string, args: string[] = [], out = fresh('out')) {
  const result = spawnSync(process.execPath, [cli, 'build', catalogue, '--out', out, '--date', DATE, ...args], { cwd: root, encoding: 'utf8', timeout: 180_000, env: { ...process.env, NODE_OPTIONS: '' } });
  return { ...result, out };
}
/** The example copied with its catalogue changed. */
function variant(change: (path: string) => void): string {
  const copy = fresh('family');
  cpSync(family, copy, { recursive: true });
  change(join(copy, 'catalogue'));
  return join(copy, 'catalogue');
}
const read = (...path: string[]) => readFileSync(join(...path), 'utf8');

describe('validate with skills', () => {
  const catalogue = join(family, 'catalogue');
  test('Skill found', () => {
    const result = run(['validate', catalogue, '--skills', join(family, 'skills')]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('errors: 0, warnings: 0');
  });
  test('Configured folders are read', () => expect(run(['validate', catalogue]).stdout).toContain('errors: 0, warnings: 0'));
  test('Skill missing', () => {
    const changed = variant(path => writeFileSync(join(path, 'lines.yaml'), read(path, 'lines.yaml').replace('skill:use-cli,', 'skill:ghost,')));
    const result = run(['validate', changed]);
    expect(result.status).toBe(1);
    expect(result.stdout).toMatch(/error spec\.stops\[1\] No skill named ghost in the set/);
  });
  test('No skill set', () => {
    const changed = variant(path => writeFileSync(join(path, 'catalog-info.yaml'), read(path, 'catalog-info.yaml').replace(/---\napiVersion: stackledger[\s\S]*$/, '')));
    const result = run(['validate', changed]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('warning spec.stops[1] Skill item not checked');
  });
  test('Folder that cannot be read', () => {
    const result = run(['validate', catalogue, '--skills', join(base, 'nothing-here')]);
    expect(result.status).toBe(2);
    expect(result.stdout).toBe('');
    expect(result.stderr).toContain('nothing-here');
  });
  test('Read-only', () => {
    const before = read(catalogue, 'maps.yaml');
    run(['validate', catalogue, '--skills', join(family, 'skills')]);
    expect(read(catalogue, 'maps.yaml')).toBe(before);
  });
});

describe('build with named maps', () => {
  let site: ReturnType<typeof build>;
  beforeAll(() => { site = build(join(family, 'catalogue')); });
  test('List and page', () => {
    expect(site.status).toBe(0);
    const list = read(site.out, 'maps', 'index.html');
    expect(list).toContain('Loomwork family');
    expect(list).toContain('href="../maps/family/"');
    const page = read(site.out, 'maps', 'family', 'index.html');
    expect(page).toContain('data-zone-mode="list"');
    expect(page).toContain('href="../../skills/loom--use-cli/"');
    expect(page).toContain('href="../../software/loomwork-cli/"');
    expect(page).toContain('data-ref="skill:loom--use-cli"');
  });
  test('The Maps entry follows Map in the sub-navigation', () => {
    expect(read(site.out, 'map', 'index.html')).toMatch(/Map<\/a>[\s\S]*?href="\.\.\/maps\/"[^>]*>\s*Maps/);
  });
  test('The software map has no named lines and no named map has a backdrop', () => {
    const software = read(site.out, 'map', 'index.html');
    expect(software).toContain('data-line="line:platform"');
    expect(software).not.toContain('data-line="line:tools"');
    expect(read(site.out, 'maps', 'family', 'index.html')).not.toContain('OpenStreetMap');
  });
  test('Report with suggested positions', () => {
    const changed = variant(path => writeFileSync(join(path, 'maps.yaml'), read(path, 'maps.yaml').replace('    "skill:use-cli": [2, 4]\n', '')));
    const result = build(changed);
    expect(result.stderr).toContain('Suggested positions for map family (MapLayout family spec.stations):');
    expect(result.stderr).toMatch(/\n {4}skill:loom:use-cli: \[\d+, \d+\]/);
  });
  test('Skill not in the set, with control characters removed', () => {
    const changed = variant(path => writeFileSync(join(path, 'lines.yaml'), read(path, 'lines.yaml').replace('skill:use-cli,', '"skill:ghost\\x1b[31m",')));
    const result = build(changed);
    expect(result.status).toBe(0);
    expect(result.stderr).toContain('Map family: skill:ghost[31m is not drawn: not in the skill set');
    // eslint-disable-next-line no-control-regex
    expect(result.stderr).not.toMatch(/\u001b/);
    // eslint-disable-next-line no-control-regex
    expect(read(result.out, 'maps', 'family', 'index.html')).not.toMatch(/\u001b/);
  });
  test('No skill set', () => {
    const changed = variant(path => writeFileSync(join(path, 'catalog-info.yaml'), read(path, 'catalog-info.yaml').replace(/---\napiVersion: stackledger[\s\S]*$/, '')));
    const result = build(changed);
    expect(result.stderr).toContain('Map family: skill:use-cli is not drawn: no skill set is read');
  });
  test('No named map', () => {
    const plain = variant(path => {
      writeFileSync(join(path, 'maps.yaml'), read(path, 'maps.yaml').split('---\n# A named map')[0]!);
      writeFileSync(join(path, 'lines.yaml'), read(path, 'lines.yaml').split('---\napiVersion: stackledger/v1alpha1\nkind: Line\nmetadata:\n  name: tools')[0]!);
    });
    const result = build(plain);
    expect(result.status).toBe(0);
    expect(existsSync(join(result.out, 'maps'))).toBe(false);
    expect(read(result.out, 'map', 'index.html')).not.toContain('>Maps<');
    expect(result.stderr).not.toContain('Map family');
  });
  test('No backdrop, even when the software map has one', () => {
    const changed = variant(path => writeFileSync(join(path, 'catalog-info.yaml'), read(path, 'catalog-info.yaml') + '  map:\n    backdrop: london\n'));
    const result = build(changed);
    expect(read(result.out, 'map', 'index.html')).toContain('OpenStreetMap');
    expect(read(result.out, 'maps', 'family', 'index.html')).not.toContain('OpenStreetMap');
  });
  test('Empty map', () => {
    const changed = variant(path => {
      writeFileSync(join(path, 'catalog-info.yaml'), read(path, 'catalog-info.yaml').replace(/---\napiVersion: stackledger[\s\S]*$/, ''));
      writeFileSync(join(path, 'maps.yaml'), read(path, 'maps.yaml').replace('lines: [tools, connectors]', 'lines: [tools]'));
    });
    const page = read(build(changed).out, 'maps', 'family', 'index.html');
    expect(page).toContain('No journeys are drawn on this map yet');
    expect(page).not.toContain('data-map-tools');
  });
  test('Behind the same sign-in', () => {
    expect(read(site.out, 'maps', 'family', 'index.html')).not.toMatch(/https?:\/\/(?!www\.w3\.org)/);
  });
});

// catalogue-site "Named map lines on item pages" and "Named map page words" (workbench-layout task 4.1).
describe('named map lines on item pages', () => {
  const extra = `---
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: forge
spec:
  type: tool
  lifecycle: active
  owner: user:alex
---
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: editor
spec:
  type: tool
  lifecycle: active
  owner: user:alex
---
apiVersion: backstage.io/v1alpha1
kind: Resource
metadata:
  name: orders-db
spec:
  type: database
  owner: user:alex
---
apiVersion: backstage.io/v1alpha1
kind: Resource
metadata:
  name: licence-forge
  title: Forge seats
spec:
  type: licence
  owner: user:alex
  licence:
    vendor: Northwind Forge (fictitious)
    status: active
    cycle: yearly
    cost: 10
    currency: EUR
    renewsOn: "2027-09-01"
`;
  let out = '';
  beforeAll(() => {
    const catalogue = variant(path => {
      writeFileSync(join(path, 'catalog-info.yaml'), read(path, 'catalog-info.yaml').trimEnd() + '\n' + extra);
      writeFileSync(join(path, 'lines.yaml'), read(path, 'lines.yaml').replace('agent:connector-reviewer]', 'agent:connector-reviewer, component:forge, resource:orders-db, component:forge, resource:licence-forge]'));
    });
    const result = build(catalogue);
    expect(result.status, result.stderr).toBe(0);
    out = result.out;
  }, 240_000);
  const page = (path: string) => read(out, path, 'index.html');

  test('Line drawn on a named map', () => {
    const html = page('software/loomwork-queue-connector');
    expect(html).toMatch(/<li data-named-line><a href="\.\.\/\.\.\/maps\/family\/">Connectors<\/a> <span class="muted">\(Loomwork family\)<\/span><\/li>/);
    expect(html).not.toContain('not drawn');
  });
  test('Skill on a named map', () => {
    const html = page('skills/loom--build-connector');
    const named = [...html.matchAll(/<li data-named-line><a class="btn" href="\.\.\/\.\.\/maps\/family\/">[\s\S]*?<\/li>/g)];
    expect(named).toHaveLength(2);
    expect(html).not.toContain('No journey stops here.');
  });
  test('Agent on a named map', () => {
    expect(page('agents/loom--connector-reviewer')).toMatch(/<li data-named-line><a class="btn" href="\.\.\/\.\.\/maps\/family\/">/);
  });
  test('Item on no named map', () => {
    const html = page('software/editor');
    expect(html).not.toContain('maps/family/');
    expect(html).not.toContain('data-journeys-section');
  });
  test('Stops by title', () => {
    const stops = /<section aria-labelledby="stops">([\s\S]*?)<\/section>/.exec(page('maps/family'))![1]!;
    expect(stops).toContain('<h2 id="stops">Journeys</h2>');
    expect(stops).toContain('<a href="../../software/loomwork-http-connector/">Loomwork HTTP connector</a>');
  });
  test('Stop without a title or page', () => {
    const stops = /<section aria-labelledby="stops">([\s\S]*?)<\/section>/.exec(page('maps/family'))![1]!;
    expect(stops).toContain('<a href="../../software/forge/">forge</a>');
    // A resource is never a station, so orders-db is plain text, where the line lists it.
    expect(stops).toContain('<li><span>orders-db</span> <span class="muted">(resource)</span></li>');
    expect(stops).not.toMatch(/<a [^>]*>orders-db</);
    expect(stops.indexOf('>forge<')).toBeLessThan(stops.indexOf('>orders-db<'));
    // A licence is listed by its title, linking its page; forge, repeated with only orders-db between, is listed once, as drawn.
    expect(stops).toContain('<a href="../../licences/licence-forge/">Forge seats</a>');
    expect(stops.match(/>forge</g)).toHaveLength(1);
  });
});
