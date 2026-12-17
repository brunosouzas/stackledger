/** The public demo's catalogue (examples/demo, docs/demo.md): it validates with no warning, reads every skill
 * set it names, and its site has the features the demo is there to show. Run npm run build && npm test.
 */
import { afterAll, beforeAll, expect, test } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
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
  const folders = ['studio', 'foundry', 'integration', 'loose'].map(name => `examples/northwind-journeys/${name}`);
  const out = cli('skills', 'validate', ...folders, 'examples/northwind-family/skills', '--map', 'examples/demo/catalogue/stackledger-skills.yaml');
  expect(out).toMatch(/errors: 0, warnings: 0/);
});

test('Demo shows every division and both named maps', () => {
  const files = pages(site);
  for (const page of ['index.html', 'map/index.html', 'skill-map/index.html', 'maps/family/index.html', 'maps/delivery/index.html', 'reports/index.html'])
    expect(files).toContain(page);
  const home = read(site, 'index.html');
  expect(home).toContain('data-module="links"');
  expect(home).toContain('href="https://github.com/brunosouzas/stackledger"');
  expect(read(site, 'map/index.html')).toContain('OpenStreetMap');
});

test('Demo links skills and software', () => {
  // A journeys skill declares northwind-orders; the component follows skill journeys and is on the delivery map.
  const orders = read(site, 'software/northwind-orders/index.html');
  expect(orders).toMatch(/href="[^"]*skills\/mule--munit\/"/);
  expect(orders).toMatch(/href="[^"]*maps\/delivery\/"/);
  expect(read(site, 'software/github/index.html')).toMatch(/href="[^"]*skill-map\/#journey-change"/);
});
