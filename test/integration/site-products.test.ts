/** The Products division of the built site (catalogue-site spec: Products division pages, Product names and
 * order, Products module, Products page, Product page content, Plugins of a product, Family page content,
 * Product of a component on the site, Links on item pages, Item links in a new tab, Internal links; the
 * Hostile link title of site-security). Build first with npm run build. Each build runs the real CLI in a
 * child process into one temporary folder, removed after the file. Fictitious Loomwork catalogues only.
 */
import { afterAll, beforeAll, expect, test } from 'vitest';
import { execFile } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { component, domain, layout, line, licence, set, system, settings } from '../unit/helpers.js';
import { yaml } from './mcp-helpers.js';
import { cli, root } from './helpers.js';

const DATE = '2027-06-01';
const run = (args: string[]): Promise<{ status: number; stderr: string }> => new Promise(resolve => {
  execFile(process.execPath, [cli, 'build', ...args], { cwd: root, env: { ...process.env, NODE_OPTIONS: '' }, timeout: 180_000, maxBuffer: 64 * 1024 * 1024 },
    (error, _stdout, stderr) => resolve({ status: error ? (typeof error.code === 'number' ? error.code : -1) : 0, stderr }));
});
function writeFolder(path: string, files: Record<string, string>): string {
  mkdirSync(path, { recursive: true });
  for (const [file, content] of Object.entries(files)) { mkdirSync(dirname(join(path, file)), { recursive: true }); writeFileSync(join(path, file), content); }
  return path;
}
const files = (dir: string) => readdirSync(dir, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile())
  .map(entry => join(entry.parentPath, entry.name).slice(dir.length + 1).split('\\').join('/'));
const page = (out: string, path: string) => readFileSync(join(out, path, 'index.html'), 'utf8');
const main = (text: string) => /<main[\s\S]*<\/main>/.exec(text)![0];
const tabs = (text: string) => [...(/<ul class="tabs">([\s\S]*?)<\/ul>/.exec(text)![1]!).matchAll(/<a class="tab" href="([^"]*)"( aria-current="page")?>\s*([^<]*?)\s*<\/a>/g)]
  .map(match => `${match[3]} ${match[1]}${match[2] ? ' *' : ''}`);
const note = (value: unknown, annotations: Record<string, string>) => set(value, 'metadata.annotations', annotations);
const titled = (value: unknown, title: string) => set(value, 'metadata.title', title);
const family = () => ({ ...layout('family'), spec: { stations: { 'component:loomwork-cli': [0, 0], 'component:editor': [1, 0] }, lines: ['ship'] } });
const ship = () => set(line('ship'), 'spec.stops', ['component:loomwork-cli', 'component:editor']);
const faultEntry = join(root, 'test', 'integration', 'build-with-faults.mjs');
/** Build the one-component catalogue with `html` added to `page` right after Astro wrote it, as the URL scan sees it. */
const injected = (name: string, page: string, html: string): Promise<{ status: number; stderr: string }> => new Promise(resolve => {
  const out = join(base, `inject-${name}`);
  const plan = JSON.stringify({ out, pageEdit: { page, kind: 'html', html } });
  execFile(process.execPath, [faultEntry, plan, 'build', join(base, 'inject'), '--out', out, '--date', DATE], { cwd: root, env: { ...process.env, NODE_OPTIONS: '' }, timeout: 180_000 },
    (error, _stdout, stderr) => resolve({ status: error ? (typeof error.code === 'number' ? error.code : -1) : 0, stderr }));
});
const LINK = 'https://github.example.com/northwind/editor';
const HOSTILE = '"><script>alert(1)</script>';

let stderrs: { full: string; noKit: string } = { full: '', noKit: '' };
let quiet = '', quietOut = '', base = '', full = '', threeOut = '', noKit = '', noSystem = '', bare = '', seven = '', ordered = '';
beforeAll(async () => {
  base = realpathSync(mkdtempSync(join(tmpdir(), 'stackledger-site-products-')));
  const kit = join(base, 'kit');
  cpSync(join(root, 'examples/northwind-family/skills'), kit, { recursive: true });
  // The spec's plugin `loom` holds the agent `reviewer`.
  const agents = join(kit, 'plugins/loom/agents');
  writeFileSync(join(agents, 'reviewer.md'), readFileSync(join(agents, 'connector-reviewer.md'), 'utf8').replace('name: connector-reviewer', 'name: reviewer'));
  rmSync(join(agents, 'connector-reviewer.md'));
  const links = [
    { url: 'https://git.example.com/loomwork/cli', title: HOSTILE, icon: 'github' }, { url: 'https://docs.example.com/loomwork/cli', title: HOSTILE },
    { url: 'https://vendor.example.com/account' }, { url: 'https://bad.example.com/' + 'x'.repeat(2100) }, { url: 'https://long.example.com/', title: 'x'.repeat(61) },
  ];
  const tenth = Array.from({ length: 21 }, (_, i) => ({ url: `https://more.example.com/${i}` }));
  const catalogue = writeFolder(join(base, 'catalogue'), { 'catalog-info.yaml': yaml(
    note(titled(set(domain('loomwork'), 'metadata.links', [{ url: 'https://www.example.com/loomwork', title: 'Website', icon: 'website' }, { url: 'https://dash.example.com/', title: 'Dashboard', icon: 'dashboard' }]), 'Loomwork'), { 'stackledger/map': 'family' }),
    set(titled(set(set(system('Loomwork-CLI'), 'spec.domain', 'loomwork'), 'metadata.links', tenth), 'Loomwork CLI'), 'metadata.annotations', { 'stackledger/channel': 'npm', 'stackledger/spdx': 'Apache-2.0' }),
    set(set(titled(system('loomwork-connectors'), 'Loomwork connectors'), 'spec.domain', 'loomwork'), 'metadata.annotations', { 'stackledger/channel': 'maven-central', 'stackledger/spdx': 'Apache-2.0' }),
    set(set(titled(system('loomwork-skills'), 'Loomwork skills'), 'spec.domain', 'loomwork'), 'metadata.annotations', { 'stackledger/channel': 'maven-central', 'stackledger/spdx': 'MIT', 'stackledger/marketplace': 'Loomwork-Skills' }),
    set(set(system('ghosts'), 'spec.domain', 'domain:ghost'), 'metadata.annotations', { 'stackledger/marketplace': 'ghost' }),
    set(set(titled(system('broken'), 'Broken'), 'spec.owner', undefined), 'spec.type', 'x'),
    set(set(set(component('loomwork-cli'), 'spec.system', 'System:default/Loomwork-CLI'), 'metadata.links', links), 'metadata.title', 'Loomwork CLI tool'),
    set(component('editor'), 'spec.system', 'broken'), set(licence('licence-editor'), 'metadata.links', [{ url: 'https://vendor.example.com/account' }]),
    // A family no system names (Family without products).
    domain('lonely'),
    ship(), family(), settings('settings')) });
  // A family whose named map draws no line (Family map without lines): its one line has only skill items and the build has no skill set.
  quiet = writeFolder(join(base, 'quiet'), { 'catalog-info.yaml': yaml(note(domain('quiet'), { 'stackledger/map': 'quiet' }), set(system('quiet-suite'), 'spec.domain', 'quiet'),
    set(set(line('skills-only'), 'spec.stops', ['skill:one', 'skill:two']), 'spec.color', '#E4002B'), { ...layout('quiet'), spec: { stations: {}, lines: ['skills-only'] } }) });
  // Exactly three modules on /products/ (Last module fills its row): families, products and channels, no licence.
  const three = writeFolder(join(base, 'three'), { 'catalog-info.yaml': yaml(domain('loomwork'),
    ...['a', 'b'].map(name => set(set(system(name), 'spec.domain', 'loomwork'), 'metadata.annotations', { 'stackledger/channel': 'npm' })), component('editor')) });
  writeFolder(join(base, 'inject'), { 'catalog-info.yaml': yaml(set(component('editor'), 'metadata.links', [{ url: LINK, title: 'Source' }]), component('slack'), set(licence('licence-editor'), 'metadata.links', [{ url: LINK }])),
    'stackledger.yaml': yaml(settings('settings', { site: { home: { links: [{ title: 'Articles', url: 'https://example.org/articles/' }] } } })) });
  noSystem = writeFolder(join(base, 'no-system'), { 'catalog-info.yaml': yaml(domain('loomwork'), component('editor')) });
  bare = writeFolder(join(base, 'bare'), { 'catalog-info.yaml': yaml(system('loomwork-cli'), set(system('hostile'), 'metadata.description', '<script>alert(1)</script>'), component('editor')) });
  const order = writeFolder(join(base, 'order'), { 'catalog-info.yaml': yaml(titled(system('s1'), 'beta'), titled(system('s2'), 'Alpha'), titled(system('s3'), 'gamma')) });
  const many = writeFolder(join(base, 'many'), { 'catalog-info.yaml': yaml(...Array.from({ length: 7 }, (_, i) => titled(system(`p${i}`), `Product ${'gfedcba'[i]}`))) });
  const outs = { quiet: join(base, 'quiet-out'), three: join(base, 'three-out'), full: join(base, 'full'), noKit: join(base, 'no-kit'), noSystem: join(base, 'no-system-out'), bare: join(base, 'bare-out'), seven: join(base, 'seven'), ordered: join(base, 'ordered') };
  const results = await Promise.all([
    run([catalogue, '--out', outs.full, '--date', DATE, '--skills', kit]), run([catalogue, '--out', outs.noKit, '--date', DATE]),
    run([noSystem, '--out', outs.noSystem, '--date', DATE]), run([bare, '--out', outs.bare, '--date', DATE]),
    run([three, '--out', outs.three, '--date', DATE]), run([quiet, '--out', outs.quiet, '--date', DATE]),
    run([many, '--out', outs.seven, '--date', DATE]), run([order, '--out', outs.ordered, '--date', DATE]),
  ]);
  for (const result of results) expect(result.status, result.stderr).toBe(0);
  stderrs = { full: results[0]!.stderr, noKit: results[1]!.stderr };
  threeOut = outs.three; quietOut = outs.quiet;
  ({ full, noKit, noSystem, bare, seven, ordered } = { full: outs.full, noKit: outs.noKit, noSystem: outs.noSystem, bare: outs.bare, seven: outs.seven, ordered: outs.ordered });
}, 300_000);
afterAll(() => { if (base) rmSync(base, { recursive: true, force: true }); });

// Products division pages
test('Product pages', () => {
  for (const path of ['products', 'products/loomwork-cli', 'families/loomwork']) expect(existsSync(join(full, path, 'index.html')), path).toBe(true);
});
test('No system', () => {
  expect(existsSync(join(noSystem, 'products'))).toBe(false);
  expect(existsSync(join(noSystem, 'families'))).toBe(false);
  expect(tabs(page(noSystem, '')).map(tab => tab.split(' ')[0])).toEqual(['Overview', 'Software']);
  expect(page(noSystem, '')).not.toContain('data-module="products"');
});

// Tab bar
test('Products tab', () => {
  expect(tabs(page(full, 'families/loomwork'))).toEqual(['Overview ../../', 'Software ../../overview/software/', 'Skills ../../overview/skills/', 'Products ../../products/ *']);
  expect(tabs(page(full, ''))).toEqual(['Overview ./ *', 'Software overview/software/', 'Skills overview/skills/', 'Products products/']);
  expect(page(full, 'families/loomwork')).not.toContain('class="sub-nav');
});
test('Products without sub-navigation', () => {
  for (const path of ['products', 'products/loomwork-cli', 'families/loomwork']) expect(page(full, path), path).not.toContain('class="sub-nav');
  expect(page(full, 'map')).toContain('class="sub-nav');
});
test('No future divisions', () => {
  for (const file of files(full).filter(name => name.endsWith('.html'))) expect(tabs(readFileSync(join(full, file), 'utf8')).join(), file).not.toMatch(/Processes/);
});

// Product names and order
test('Name without a title', () => {
  const html = main(page(bare, 'products/loomwork-cli'));
  expect(html).toContain('<h1>loomwork-cli</h1>');
  for (const word of ['Family', 'Channels', 'Published under']) expect(html).not.toContain(word);
});
test('Order', () => {
  const list = main(page(ordered, 'products'));
  expect([...list.matchAll(/<a href="\.\.\/products\/[^"]*\/">([^<]*)<\/a>/g)].map(match => match[1])).toEqual(['Alpha', 'beta', 'gamma']);
  expect([...main(page(ordered, '')).matchAll(/<a href="products\/[^"]*\/">([^<]*)<\/a>/g)].map(match => match[1])).toEqual(['Alpha', 'beta', 'gamma']);
});

// Products module
test('Products on the home', () => {
  const block = /<article class="module[^"]*" data-module="products"[\s\S]*?<\/article>/.exec(page(full, ''))![0];
  expect(block).toContain('<h2>What do we build?</h2>');
  expect(block).toContain('4 products and 2 families.');
  expect(block).toContain('href="products/loomwork-cli/">Loomwork CLI</a>');
  expect(block).toContain('<a href="products/">See all products</a>');
  expect(block).not.toContain('module-state');
});
test('Products module link', () => {
  const block = /<article class="module[^"]*" data-module="products"[\s\S]*?<\/article>/.exec(page(full, ''))![0];
  const anchors = [...block.matchAll(/<a href="([^"]*)">([^<]*)<\/a>/g)];
  expect([anchors.at(-1)![1], anchors.at(-1)![2]]).toEqual(['products/', 'See all products']);
});
test('No family', () => {
  const block = /<article class="module[^"]*" data-module="products"[\s\S]*?<\/article>/.exec(page(bare, ''))![0];
  expect(block).toContain('2 products and 0 families.');
});
test('Seven products', () => {
  const block = /<article class="module[^"]*" data-module="products"[\s\S]*?<\/article>/.exec(page(seven, ''))![0];
  expect(block).toContain('7 products');
  expect([...block.matchAll(/<li><a href="products\/[^"]*\/">([^<]*)<\/a>/g)].map(match => match[1])).toEqual(['Product a', 'Product b', 'Product c', 'Product d', 'Product e']);
});

// Products page
test('Products of a family', () => {
  const html = main(page(full, 'products'));
  expect(html).toContain('<a href="../families/loomwork/">Loomwork</a> <span class="muted">3 products</span>');
  for (const name of ['Loomwork CLI', 'Loomwork connectors', 'Loomwork skills']) expect(html).toContain(`>${name}</a>`);
  // The parts of a row are separated by a space, so copied or spoken text does not run together.
  expect(html).toContain('>Loomwork CLI</a> <span class="muted">Loomwork</span>');
  // Two systems on maven-central and one on npm: the larger count first.
  const mavenAt = html.indexOf('<span>maven-central</span> <span class="muted">2 products</span>'), npmAt = html.indexOf('<span>npm</span> <span class="muted">1 product</span>');
  expect(mavenAt).toBeGreaterThan(-1);
  expect(npmAt).toBeGreaterThan(mavenAt);
  expect(html).toContain('<span>Apache-2.0</span> <span class="muted">2 products</span>');
});
test('No domain and no annotation', () => {
  const html = main(page(bare, 'products'));
  expect(html).toContain('data-module="products"');
  for (const name of ['families', 'channels', 'published']) expect(html).not.toContain(`data-module="${name}"`);
});
test('Last module fills its row', () => {
  // Families, products and channels (no SPDX): the third spans the last 2 of the 4 columns, in row 1.
  const html = main(page(threeOut, 'products'));
  expect([...html.matchAll(/data-module="([a-z]+)"/g)].map(match => match[1])).toEqual(['families', 'products', 'channels']);
  const third = /<article[^>]*data-module="channels"[^>]*>/.exec(html)![0];
  expect(/data-place="([^"]*)"/.exec(third)![1]!.split(' ')).toContain('4:1,3,2,1');
});

// Product page content
test('Product with parts', () => {
  const html = main(page(full, 'products/loomwork-cli'));
  expect(html).toContain('<dt>Published under</dt><dd>Apache-2.0</dd>');
  expect(html).toContain('<a href="../../software/loomwork-cli/">Loomwork CLI tool</a>');
  expect(html).toContain('<dt>Family</dt><dd><a href="../../families/loomwork/">Loomwork</a></dd>');
});
test('Product without parts', () => { expect(main(page(full, 'products/loomwork-connectors'))).toContain('This product has no parts.'); });
test('Hostile description', () => {
  const html = page(bare, 'products/hostile');
  expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  expect(html).not.toMatch(/<script[^>]*>[^<]*alert/);
});

// Plugins of a product
test('Product with a marketplace', () => {
  const html = main(page(full, 'products/loomwork-skills'));
  expect(html).toContain('<h3>loom</h3>');
  expect(html).toContain('href="../../skills/loom--build-connector/"');
  expect(html).toContain('href="../../agents/loom--reviewer/"');
});
test('Marketplace without a skill set', () => {
  const html = main(page(noKit, 'products/loomwork-skills'));
  expect(html).toContain('Loomwork-Skills');
  expect(html).not.toContain('<h3>loom</h3>');
});
test('Marketplace the set lacks', () => {
  const html = main(page(full, 'products/ghosts'));
  expect(html).toContain('<dt>Marketplace</dt><dd>ghost</dd>');
  expect(html).not.toContain('<h3>');
});

// Family page content
test('Family with a map', () => {
  const html = main(page(full, 'families/loomwork'));
  expect(html).toContain('data-map');
  expect(html).toContain('href="../../maps/family/"');
  for (const name of ['Loomwork CLI', 'Loomwork connectors', 'Loomwork skills']) expect(html).toContain(`>${name}</a>`);
  expect(html).toContain('<span class="muted"> (npm)</span>');
});
test('Family without products', () => {
  const html = main(page(full, 'families/lonely'));
  expect(html).toContain('<h1>lonely</h1>');
  expect(html).toContain('This family has no products.');
});
test('Family map without lines', () => {
  const html = main(page(quietOut, 'families/quiet'));
  expect(html).toContain('draws no journey');
  expect(html).not.toContain('data-map-tools');
  expect(html).toContain('href="../../maps/quiet/"');
});

// Product of a component on the site; Software list
test('Part on its page', () => {
  const html = main(page(full, 'software/loomwork-cli'));
  expect(html).toContain('<dt>Product</dt><dd><a href="../../products/loomwork-cli/">Loomwork CLI</a></dd>');
});
test('Product with an error', () => {
  const html = main(page(full, 'software/editor'));
  expect(html).not.toContain('<dt>Product</dt>');
  expect(html).not.toContain('products/');
});
test('Product column', () => {
  const html = main(page(full, 'software'));
  expect(html).toMatch(/Owner<\/th>\s*<th role="columnheader" scope="col">Product<\/th>/);
  expect(html).toMatch(/<td role="cell" data-label="Product" data-column="product"><a href="\.\.\/products\/loomwork-cli\/">Loomwork CLI<\/a><\/td>/);
});
test('No product anywhere', () => { expect(main(page(noSystem, 'software'))).not.toContain('Product'); });

// Links on item pages; External links in a new tab
test('Links on item pages', () => {
  const html = main(page(full, 'software/loomwork-cli'));
  expect(html).toContain('<h2 id="links" class="card-title">Links</h2>');
  expect([...html.matchAll(/<li><a href="(https:[^"]*)"/g)].map(match => match[1])).toEqual(['https://git.example.com/loomwork/cli', 'https://docs.example.com/loomwork/cli', 'https://vendor.example.com/account']);
  expect(main(page(full, 'software/editor'))).not.toContain('Links');
});
test('Unknown icon', () => {
  const html = main(page(full, 'families/loomwork'));
  expect(html).toMatch(/<a href="https:\/\/dash\.example\.com\/"[^>]*>Dashboard<span class="visually-hidden">/);
  expect(html).not.toContain('dashboard-light');
});
test('Link without a title', () => {
  expect(main(page(full, 'licences/licence-editor'))).toMatch(/>vendor\.example\.com<span class="visually-hidden"> \(opens in a new tab\)<\/span><\/a>/);
});
test('Item link in a new tab', () => {
  const html = main(page(full, 'licences/licence-editor'));
  expect(html).toContain('<a href="https://vendor.example.com/account" target="_blank" rel="noopener noreferrer">');
  expect(html).not.toMatch(/<a [^>]*title=/);
});
test('Hostile link title', () => {
  const html = page(full, 'software/loomwork-cli');
  expect(html).toContain('&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;');
  expect(html).not.toContain('<script>alert');
  expect(html).not.toMatch(/<script[^>]*>[^<]*alert/);
  for (const anchor of main(html).matchAll(/<a [^>]*href="https:[^>]*>/g)) expect(anchor[0]).not.toContain('aria-label');
  expect(main(html)).toContain('<span class="visually-hidden"> (opens in a new tab)</span>');
});
test('Warned links are not shown', () => {
  const html = page(full, 'software/loomwork-cli');
  expect(html).not.toContain('bad.example.com');
  expect(html).not.toContain('long.example.com');
  const systemPage = page(full, 'products/loomwork-cli');
  expect(systemPage).toContain('more.example.com/19');
  expect(systemPage).not.toContain('more.example.com/20');
});
test('Item links are on their own page only', () => {
  for (const file of files(full).filter(name => name.endsWith('.html') && name !== 'software/loomwork-cli/index.html')) {
    expect(readFileSync(join(full, file), 'utf8'), file).not.toContain('git.example.com/loomwork/cli');
  }
});

// Internal links in the same tab
test('Only external anchors open a new tab (Products pages)', () => {
  for (const file of files(full).filter(name => name.endsWith('.html'))) {
    const text = readFileSync(join(full, file), 'utf8');
    for (const [anchor] of text.matchAll(/<a\b(?:"[^"]*"|'[^']*'|[^>"'])*>/g)) {
      const absolute = /href="https?:/.test(anchor);
      expect(/\starget="_blank"/.test(anchor), `${file} ${anchor}`).toBe(absolute);
      if (absolute) expect(anchor).toContain('rel="noopener noreferrer"');
    }
  }
  for (const file of files(bare).filter(name => name.endsWith('.html'))) expect(readFileSync(join(bare, file), 'utf8'), file).not.toContain('opens in a new tab');
});

// site-security: Item links on item pages, Home links on the home (the scan's negative controls, on the built pages).
test('Link on its own page', () => {
  const built = readFileSync(join(full, 'software/loomwork-cli/index.html'), 'utf8');
  expect(built.match(/href="https:\/\/git\.example\.com\/loomwork\/cli"/g)).toHaveLength(1);
});
test("Link on another item's page", async () => {
  const result = await injected('other', 'software/slack/index.html', `<a href="${LINK}">x</a>`);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(`software/slack/index.html: href="${LINK}"`);
});
test('Link in another attribute', async () => {
  const result = await injected('attribute', 'software/editor/index.html', `<img src="${LINK}" alt="">`);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(`software/editor/index.html: src="${LINK}"`);
});
test('Link that was not shown', async () => {
  const result = await injected('unshown', 'software/editor/index.html', `<a href="${LINK}/21">x</a>`);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(`software/editor/index.html: href="${LINK}/21"`);
});
test('Home link elsewhere', async () => {
  const result = await injected('home', 'software/editor/index.html', `<a href="https://example.org/articles/">x</a>`);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain('software/editor/index.html: href="https://example.org/articles/"');
});

// validate-command: Build counts the warning.
test('Build counts the warning', () => {
  const warnings = (text: string) => Number(/(\d+) warnings?/.exec(text)![1]);
  expect(warnings(stderrs.full)).toBe(warnings(stderrs.noKit) + 1);
});
