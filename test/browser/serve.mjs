/** Local host for the browser test (test/browser/site.spec.ts): builds examples/northwind with the
 * built CLI into a new temporary folder, then serves its one site at the root of the origin, as a host
 * behind the proxy would. The example is built with its skill set,
 * examples/northwind-skills (skills-site). A second, small catalogue (a zone named `Team tools`, a skill
 * set with one line, no zones and no rules, one licence, `spec.map.backdrop: london`, a 60-character title) is built too, its site served under /extra/.
 *
 * Run through `npm run test:browser` (Playwright starts it as its webServer); needs `npm run build`
 * first. Port: STACKLEDGER_BROWSER_PORT, default 4410. Like the hosts in docs/site.md it redirects a
 * folder path without a trailing slash to the path with one, serves index.html for folders, sends the
 * headers of `_headers`, and answers 404 for anything else: for the example's site at the root, with its
 * `404.html`, as Cloudflare Pages does (catalogue-site, Not-found page).
 * The temporary folder is removed when the process ends.
 */
import { cpSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const port = Number(process.env.STACKLEDGER_BROWSER_PORT ?? 4410);
const base = mkdtempSync(join(tmpdir(), 'stackledger-browser-'));
const out = join(base, 'out');
execFileSync(process.execPath, [join(root, 'dist', 'cli.js'), 'build', join(root, 'examples', 'northwind'), '--out', out, '--date', '2027-06-01',
  '--skills', join(root, 'examples', 'northwind-skills')], { stdio: 'inherit' });

const extra = join(base, 'extra');
const write = (path, text) => { mkdirSync(join(path, '..'), { recursive: true }); writeFileSync(path, text); };
const doc = (kind, name, spec, metadata = '') => `apiVersion: ${kind === 'Component' || kind === 'Resource' || kind === 'System' ? 'backstage.io/v1alpha1' : 'stackledger/v1alpha1'}\nkind: ${kind}\nmetadata:\n  name: ${name}\n${metadata}spec:\n${spec}`;
const team = '  labels:\n    stackledger/zone: Team tools\n';
const owned = '  type: service\n  lifecycle: production\n  owner: team-a\n';
write(join(extra, 'catalogue', 'catalog-info.yaml'), [
  doc('Component', 'wiki', owned, team), doc('Component', 'chat', owned, team), doc('Component', 'ledger', owned),
  // A licence, so this site has a map, licences, a skill set and links (catalogue-site, Placement drawn as computed).
  doc('Resource', 'licence-chat', '  type: licence\n  owner: team-a\n  licence:\n    vendor: Northwind Chat (fictitious)\n    status: active\n    cycle: monthly\n    cost: 8\n    currency: EUR\n    renewsOn: "2027-06-20"\n'),
  // A system, so this site has the Products tab too (catalogue-site, Four tabs on a phone); /extra-plain/ lacks it.
  doc('System', 'notes-suite', '  owner: team-a\n'),
  doc('Line', 'work', '  color: "#0072CE"\n  stops: ["component:wiki", "component:chat", "component:ledger"]\n'),
  doc('MapLayout', 'layout', '  stations:\n    "component:wiki": [0, 0]\n    "component:chat": [2, 0]\n    "component:ledger": [4, 0]\n  zones:\n    - { name: Team tools, title: Team tools, color: "#F5A623" }\n'),
].join('---\n'));
// Eight icon links, so that 320 pixels forces a second line (catalogue-site, Home link icon row), then
// one text link, Blog (catalogue-site, External links in a new tab), the
// london backdrop (catalogue-site, Map backdrop) and a title of 60 characters, the longest allowed
// (catalogue-site, Wordmark with the longest title).
const iconLinks = [
  ['Source', 'https://github.example.com/northwind/', 'github'], ['Catalogue', 'https://catalogue.example.com/', 'stackledger'],
  ['Profile', 'https://linkedin.example.com/in/northwind/', 'linkedin'], ['Site', 'https://www.example.com/', 'website'],
  ['Mail', 'https://www.example.com/contact/', 'email'], ['Mirror', 'https://github.example.com/mirror/', 'github'],
  ['Docs', 'https://docs.example.com/', 'website'], ['Network', 'https://linkedin.example.com/company/northwind/', 'linkedin'],
].map(([title, url, icon]) => `        - { title: ${title}, url: "${url}", icon: ${icon} }\n`).join('')
  + '        - { title: Blog, url: "https://blog.example.com/" }\n';
write(join(extra, 'catalogue', 'stackledger.yaml'), doc('Settings', 'settings', '  site:\n    title: "Northwind Studio software and licences for the design teams."\n    home:\n      links:\n' + iconLinks + '  map:\n    backdrop: london\n'));
write(join(extra, 'kit', 'notes', 'SKILL.md'), '---\nname: notes\ndescription: Takes Northwind notes.\n---\n');
write(join(extra, 'kit', 'summary', 'SKILL.md'), '---\nname: summary\ndescription: Summarises Northwind notes.\n---\n');
write(join(extra, 'kit', 'stackledger-skills.yaml'), doc('Line', 'notes', '  color: "#E4002B"\n  stops: ["skill:notes", "skill:summary"]\n'));
// A marketplace of two plugins holding an agent with one name (skills-site, Plugin on skills pages), a second skills folder of the small site.
write(join(extra, 'market', '.claude-plugin', 'marketplace.json'), JSON.stringify({ name: 'northwind-skills', plugins: [{ name: 'writing', source: './plugins/writing' }, { name: 'review', source: './plugins/review' }] }));
for (const plugin of ['writing', 'review']) {
  write(join(extra, 'market', 'plugins', plugin, 'agents', 'reviewer.md'), `---\nname: reviewer\ndescription: Reviews Northwind work for the ${plugin} plugin.\n---\n`);
}
execFileSync(process.execPath, [join(root, 'dist', 'cli.js'), 'build', join(extra, 'catalogue'), '--out', join(extra, 'out'), '--date', '2027-06-01',
  '--skills', join(extra, 'kit'), '--skills', join(extra, 'market')], { stdio: 'inherit' });

// The same small site without its system (catalogue-site, Tab bar on a phone: three tabs), served under /extra-plain/.
cpSync(join(extra, 'catalogue'), join(extra, 'plain'), { recursive: true });
const plainFile = join(extra, 'plain', 'catalog-info.yaml');
writeFileSync(plainFile, readFileSync(plainFile, 'utf8').split('---\n').filter(part => !part.includes('kind: System')).join('---\n'));
execFileSync(process.execPath, [join(root, 'dist', 'cli.js'), 'build', join(extra, 'plain'), '--out', join(extra, 'plain-out'), '--date', '2027-06-01',
  '--skills', join(extra, 'kit'), '--skills', join(extra, 'market')], { stdio: 'inherit' });

// The same small site with processes (catalogue-site, Five tabs on a phone, The path), served under /extra-processes/: a process of
// four steps with one gate that the system follows, and a process of twelve steps, all with gates, that nobody follows (a coverage gap).
cpSync(join(extra, 'catalogue'), join(extra, 'with-processes'), { recursive: true });
const twelve = ['Write the proposal', 'Review the spec', 'Implement the change', 'Open a draft pull request', 'Independent review', 'Mark ready for review',
  'Approve and merge', 'Verify after merge', 'Release the package', 'Deploy to production', 'Announce the release', 'Close the card'];
const processFile = join(extra, 'with-processes', 'catalog-info.yaml');
writeFileSync(processFile, readFileSync(processFile, 'utf8').replace('name: notes-suite\n', 'name: notes-suite\n  annotations:\n    stackledger/processes: deliver-change\n') + '---\n' + [
  doc('Process', 'deliver-change', '  owner: team-a\n  lifecycle: active\n  summary: How a change reaches users.\n  source: https://wiki.example.com/handbook/change\n  steps:\n    - { name: Write, uses: ["component:wiki"] }\n    - { name: Review the change, gate: { role: team-a, decides: merge } }\n    - { name: Merge }\n    - { name: Release }\n', '  title: Deliver a change\n'),
  doc('Process', 'long-path', `  owner: team-a\n  lifecycle: active\n  summary: Twelve steps, each with a gate.\n  source: https://wiki.example.com/handbook/long\n  steps:\n${twelve.map(name => `    - { name: ${name}, gate: { role: team-a, decides: merge } }\n`).join('')}`),
].join('---\n'));
execFileSync(process.execPath, [join(root, 'dist', 'cli.js'), 'build', join(extra, 'with-processes'), '--out', join(extra, 'with-processes-out'), '--date', '2027-06-01',
  '--skills', join(extra, 'kit'), '--skills', join(extra, 'market')], { stdio: 'inherit' });

// The journeys example (skills-site, Skills map page): three marketplaces and a loose skill as zones, the map file named by the Settings; its site is served under /skills-journeys/.
execFileSync(process.execPath, [join(root, 'dist', 'cli.js'), 'build', join(root, 'examples', 'northwind-journeys', 'catalogue'), '--out', join(base, 'journeys'), '--date', '2027-06-01'], { stdio: 'inherit' });

// The family example (catalogue-site, Named map pages): a named map of software and skills; its site is served under /family-site/.
execFileSync(process.execPath, [join(root, 'dist', 'cli.js'), 'build', join(root, 'examples', 'northwind-family', 'catalogue'), '--out', join(base, 'family'), '--date', '2027-06-01'], { stdio: 'inherit' });

// The demo (catalogue-site, Products page): a family, three products and their links; its site is served under /demo-site/.
execFileSync(process.execPath, [join(root, 'dist', 'cli.js'), 'build', join(root, 'examples', 'demo', 'catalogue'), '--out', join(base, 'demo'), '--date', '2027-06-01'], { stdio: 'inherit' });

/** `_headers` lines under `/*` as [name, value] pairs. */
const headers = readFileSync(join(out, '_headers'), 'utf8').split('\n').slice(1).filter(Boolean)
  .map(line => {
    const at = line.indexOf(':');
    return [line.slice(0, at).trim(), line.slice(at + 1).trim()];
  });

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain', '.ics': 'text/calendar; charset=utf-8' };

function isFolder(path) {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

const server = createServer((request, response) => {
  const url = new URL(request.url ?? '/', 'http://localhost');
  // The example is also served under /catalogue/, to prove that nothing depends on the site's own path prefix.
  const path = decodeURIComponent(url.pathname).replace(/^\/catalogue(?=\/)/, '');
  const atRoot = path === decodeURIComponent(url.pathname);
  // /extra/ is the small catalogue's site and /skills-journeys/ the journeys example's; everything else is the example's, at the root.
  const prefix = /^\/(extra-plain|extra-processes|extra|skills-journeys|family-site|demo-site)(\/|$)/.exec(path)?.[1];
  const top = prefix === 'extra' ? join(extra, 'out') : prefix === 'extra-plain' ? join(extra, 'plain-out') : prefix === 'extra-processes' ? join(extra, 'with-processes-out') : prefix === 'family-site' ? join(base, 'family') : prefix === 'demo-site' ? join(base, 'demo') : prefix ? join(base, 'journeys') : out;
  // The example's site at the root answers an unknown path with its 404.html; a prefixed site gets plain text.
  const notFound = () => {
    if (prefix || !atRoot) return response.writeHead(404).end('Not found');
    response.writeHead(404, { 'Content-Type': TYPES['.html'], ...Object.fromEntries(headers) }).end(readFileSync(join(out, '404.html')));
  };
  const file = normalize(join(top, prefix ? path.slice(prefix.length + 1) : path));
  if (!file.startsWith(top) || file.includes(`${sep}.`)) {
    notFound();
    return;
  }
  if (isFolder(file) && !path.endsWith('/')) {
    response.writeHead(301, { Location: `${url.pathname}/` }).end();
    return;
  }
  const target = isFolder(file) ? join(file, 'index.html') : file;
  try {
    const body = readFileSync(target);
    response.writeHead(200, { 'Content-Type': TYPES[extname(target)] ?? 'application/octet-stream', ...Object.fromEntries(headers) });
    response.end(body);
  } catch {
    notFound();
  }
});

const stop = () => {
  server.close();
  rmSync(base, { recursive: true, force: true });
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
server.listen(port, '127.0.0.1', () => console.log(`Serving ${out} at http://127.0.0.1:${port}/`));
