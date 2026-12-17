/** The public demo's catalogue (examples/demo, docs/demo.md): it validates with no warning, reads every skill
 * set it names, and its site has the features the demo is there to show. Run npm run build && npm test.
 */
import { afterAll, beforeAll, expect, test } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { pages, read } from './site-helpers.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const catalogue = join(root, 'examples/demo/catalogue');
const cli = (...args: string[]) => execFileSync(process.execPath, [join(root, 'dist/cli.js'), ...args], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
let dir: string, site: string;
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'stackledger-demo-'));
  site = join(dir, 'site');
  cli('build', catalogue, '--out', site, '--date', '2027-06-01');
}, 180_000);
afterAll(() => rmSync(dir, { recursive: true, force: true }));

test('Demo catalogue has no error or warning', () => {
  const result = JSON.parse(cli('validate', catalogue, '--json')) as { summary: { errors: number; warnings: number } };
  expect(result.summary).toMatchObject({ errors: 0, warnings: 0 });
});

test('Demo skill set has no error or warning', () => {
  // The folders the demo's settings name (spec.skills.folders), relative to the repository.
  const settings = parse(readFileSync(join(catalogue, 'stackledger.yaml'), 'utf8')) as { spec: { skills: { folders: string[] } } };
  const folders = settings.spec.skills.folders.map(folder => join('examples/demo/catalogue', folder));
  const out = cli('skills', 'validate', ...folders, '--map', 'examples/demo/catalogue/stackledger-skills.yaml');
  expect(out).toMatch(/errors: 0, warnings: 0/);
});

test('Demo shows every division and both named maps', () => {
  const files = pages(site);
  for (const page of ['index.html', 'map/index.html', 'skill-map/index.html', 'maps/family/index.html', 'maps/delivery/index.html', 'reports/index.html'])
    expect(files).toContain(page);
  expect(read(site, 'renewals.ics')).toContain('BEGIN:VCALENDAR');
  const home = read(site, 'index.html');
  const modules = [...home.matchAll(/data-module="([a-z]+)"/g)].map(match => match[1]);
  expect(modules).toEqual(expect.arrayContaining(['attention', 'map', 'cost', 'renewals', 'software', 'skills', 'links']));
  expect(home).toContain('href="https://github.com/brunosouzas/stackledger"');
  expect(read(site, 'map/index.html')).toContain('OpenStreetMap');
});

test('Demo draws marketplaces as zones of the skills map', () => {
  const map = read(site, 'skill-map/index.html');
  for (const zone of ['marketplace--northwind-studio', 'marketplace--northwind-foundry', 'marketplace--northwind-integration', 'loose'])
    expect(map).toContain(`data-zone="${zone}"`);
});

test('Demo links skills and software both ways', () => {
  // A journeys skill declares northwind-orders; the component follows skill journeys and is on the delivery map.
  const orders = read(site, 'software/northwind-orders/index.html');
  expect(orders).toMatch(/href="[^"]*skills\/mule--munit\/"/);
  expect(orders).toMatch(/href="[^"]*maps\/delivery\/"/);
  expect(read(site, 'skills/mule--munit/index.html')).toMatch(/href="[^"]*software\/northwind-orders\/"/);
  expect(read(site, 'software/github/index.html')).toMatch(/href="[^"]*skill-map\/#journey-change"/);
});

test('Delivery map mixes software and skills', () => {
  const delivery = read(site, 'maps/delivery/index.html');
  expect(delivery).toMatch(/href="[^"]*software\/github\/"/);
  expect(delivery).toMatch(/href="[^"]*skills\/release--ship\/"/);
  expect(delivery).toMatch(/href="[^"]*agents\/engineering--reviewer\/"/);
});

test('Demo has products and a family', () => {
  const files = pages(site);
  for (const page of ['products/index.html', 'products/loomwork-cli/index.html', 'products/loomwork-connectors/index.html', 'products/loomwork-skills/index.html', 'families/loomwork/index.html'])
    expect(files).toContain(page);
  expect(read(site, 'index.html')).toContain('data-module="products"');
  // The family draws its named map, and the skills product lists the plugin of its marketplace.
  expect(read(site, 'families/loomwork/index.html')).toContain('href="../../maps/family/"');
  expect(read(site, 'products/loomwork-skills/index.html')).toMatch(/href="[^"]*skills\/loom--build-connector\//);
  expect(read(site, 'software/loomwork-cli/index.html')).toMatch(/href="[^"]*products\/loomwork-cli\//);
});

test('Demo has processes, two followed and one product that follows none', () => {
  const files = pages(site);
  for (const page of ['processes/index.html', 'processes/deliver-change/index.html', 'processes/deliver-integration/index.html'])
    expect(files).toContain(page);
  const home = read(site, 'index.html');
  expect(home).toContain('data-module="processes"');
  // Two products follow a process, the third does not: coverage shows that gap, and the home module says so.
  expect(home).toMatch(/How do we work\?[\s\S]*1 gap/);
  const processes = read(site, 'processes/index.html');
  expect(processes).toMatch(/Loomwork skills<\/a> <span class="muted">declares no process/);
  expect(processes.match(/declares no process/g)).toHaveLength(1);
  // The change process draws its path, uses demo components and skills, and its gates are listed.
  const change = read(site, 'processes/deliver-change/index.html');
  expect(change).toContain('process-path-title');
  expect(change).toMatch(/href="[^"]*software\/github\//);
  expect(change).toMatch(/href="[^"]*agents\/engineering--reviewer\//);
  expect(processes).toContain('step 6, Release: group:loomwork decides release');
  expect(change).toContain('group:loomwork decides release');
  expect(read(site, 'products/loomwork-cli/index.html')).toMatch(/href="[^"]*processes\/deliver-change\//);
  expect(read(site, 'products/loomwork-skills/index.html')).not.toContain('Follows');
});
