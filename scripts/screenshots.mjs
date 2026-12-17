// Takes the README's screenshots of the site (docs/images/site-*.png) from the demo catalogue, examples/demo,
// built by this checkout's dist/cli.js with the date 2027-06-01, so renewals and attention items do not drift
// with the day it runs. It builds into a temporary folder, serves it with stackledger preview on a free port,
// opens each page in Chromium (the browser of npm run test:browser), waits for the fonts, and writes the
// images. Run: npm run build && node scripts/screenshots.mjs after a change the screenshots show (a layout, a
// design system bump, the demo catalogue). Not published (package.json files).
import { chromium } from '@playwright/test';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../', import.meta.url));
const cli = join(repo, 'dist/cli.js');
const date = '2027-06-01';

// name, path, viewport height, device scale, full page, colour scheme
const shots = [
  ['site-home', '/', 900, 1, true, 'light'],
  ['site-map-light', '/map/', 900, 2, false, 'light'],
  ['site-map-dark', '/map/', 900, 2, false, 'dark'],
  ['site-software', '/software/', 800, 1, false, 'light'],
  ['site-component', '/software/github/', 900, 2, true, 'light'],
  ['site-licence', '/licences/licence-github/', 800, 1, false, 'light'],
  ['site-journeys', '/journeys/', 800, 1, false, 'light'],
  ['site-journey', '/journeys/ship/', 960, 2, false, 'light'],
  ['site-reports', '/reports/', 800, 1, false, 'light'],
  ['site-overview-software', '/overview/software/', 800, 1, false, 'light'],
  ['site-overview-skills', '/overview/skills/', 800, 1, false, 'light'],
  ['site-products', '/products/', 800, 1, false, 'light'],
  ['site-process', '/processes/deliver-change/', 900, 1, true, 'light'],
];

const freePort = () => new Promise((resolve, reject) => {
  const server = createServer();
  server.once('error', reject);
  server.listen(0, '127.0.0.1', () => { const { port } = server.address(); server.close(() => resolve(port)); });
});

const work = mkdtempSync(join(tmpdir(), 'stackledger-screenshots-'));
let preview;
try {
  const site = join(work, 'site');
  execFileSync(process.execPath, [cli, 'build', join(repo, 'examples/demo/catalogue'), '--out', site, '--date', date], { cwd: repo, stdio: ['ignore', 'ignore', 'inherit'] });
  const port = await freePort();
  preview = spawn(process.execPath, [cli, 'preview', site, '--port', String(port)], { stdio: 'ignore' });
  // Ready when the home page answers; give up after ten seconds.
  for (let attempt = 0; ; attempt++) {
    if (preview.exitCode !== null) throw new Error(`stackledger preview stopped (${preview.exitCode})`);
    if (await fetch(`http://127.0.0.1:${port}/`).then(response => response.ok, () => false)) break;
    if (attempt === 50) throw new Error('stackledger preview did not answer');
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  const browser = await chromium.launch();
  try {
    for (const [name, path, height, scale, fullPage, colorScheme] of shots) {
      const page = await browser.newPage({ viewport: { width: 1280, height }, deviceScaleFactor: scale, colorScheme });
      await page.goto(`http://127.0.0.1:${port}${path}`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: join(repo, 'docs/images', `${name}.png`), fullPage });
      await page.close();
      console.log(`docs/images/${name}.png`);
    }
  } finally {
    await browser.close();
  }
} finally {
  preview?.kill();
  rmSync(work, { recursive: true, force: true });
}
