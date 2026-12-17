/** The overview pages and the tab bar that opens them, in the built site (catalogue-site spec: Tab bar, Layout,
 * Software overview page, Workbench module; skills-site spec: Skills overview page). Build first with
 * npm run build. Each build runs the real CLI in a child process into one temporary folder, removed after the
 * file. Fictitious Northwind and Loomwork catalogues and skill sets only.
 */
import { afterAll, beforeAll, expect, test } from 'vitest';
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { component, layout, licence, line, process as processDocument, set, settings, system } from '../unit/helpers.js';
import { yaml } from './mcp-helpers.js';
import { cli, root } from './helpers.js';
import { agent, skill } from '../skills-helpers.js';
import { stateBadge } from '../../src/site/home.js';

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
const page = (out: string, path: string) => readFileSync(join(out, path, 'index.html'), 'utf8');
const main = (text: string) => /<main[\s\S]*<\/main>/.exec(text)![0];
const tabs = (text: string) => [...(/<ul class="tabs">([\s\S]*?)<\/ul>/.exec(text)![1]!).matchAll(/<a class="tab" href="([^"]*)"( aria-current="page")?>\s*([^<]*?)\s*<\/a>/g)]
  .map(match => `${match[3]} ${match[1]}${match[2] ? ' *' : ''}`);
const subNav = (text: string, label: string) => {
  const nav = new RegExp(`<nav class="sub-nav[^"]*" aria-label="${label}">[\\s\\S]*?</nav>`).exec(text)?.[0] ?? '';
  return { links: [...nav.matchAll(/<a class="sub-link" href="([^"]*)"[^>]*>\s*([^<]+?)\s*</g)].map(match => `${match[2]} ${match[1]}`),
    marked: [...nav.matchAll(/aria-current="page"[^>]*>\s*([^<]+?)\s*</g)].map(match => match[1]) };
};
const modules = (html: string) => [...html.matchAll(/<article class="module[^"]*" data-module="([a-z]+)"/g)].map(match => match[1]);
const module = (html: string, name: string) => new RegExp(`<article class="module[^"]*" data-module="${name}"[\\s\\S]*?</article>`).exec(html)?.[0] ?? '';
const links = (html: string) => [...html.matchAll(/<a [^>]*href="([^"]*)"/g)].map(match => match[1]);
const titled = (value: unknown, title: string) => set(value, 'metadata.title', title);
const stops = (name: string, names: string[]) => set(line(name), 'spec.stops', names.map(item => `component:${item}`));
const lic = (name: string, fields: Record<string, unknown> = {}) => {
  let document: unknown = licence(name);
  for (const [field, value] of Object.entries(fields)) document = set(document, `spec.licence.${field}`, value);
  return document;
};

let base = '', complete = '', products = '', full = '', phone = '', noLines = '', rejected = '', plain = '', empty = '', named = '';
beforeAll(async () => {
  base = realpathSync(mkdtempSync(join(tmpdir(), 'stackledger-site-overview-')));
  // A marketplace of one plugin whose skill declares the component `editor`; a line of the skills map; an agent.
  const kit = writeFolder(join(base, 'kit'), {
    '.claude-plugin/marketplace.json': JSON.stringify({ name: 'loom', owner: { name: 'Loomwork' }, plugins: [{ name: 'loom', source: './plugins/loom' }] }),
    'plugins/loom/skills/writer/SKILL.md': skill('writer', { metadata: { 'stackledger-software': 'editor' } }),
    'plugins/loom/agents/checker.md': agent('checker'),
    'stackledger-skills.yaml': `apiVersion: stackledger/v1alpha1\nkind: Line\nmetadata:\n  name: publish\nspec:\n  color: "#E4002B"\n  stops: ["skill:writer", "agent:checker"]\n`,
  });
  const noLinesKit = writeFolder(join(base, 'no-lines-kit'), { 'writer/SKILL.md': skill('writer') });
  const rejectedKit = writeFolder(join(base, 'rejected-kit'), { 'notes/SKILL.md': '# no frontmatter\n' });
  const one = (name: string, documents: unknown[]) => writeFolder(join(base, name), { 'catalog-info.yaml': yaml(...documents) });
  const base2 = [component('editor'), component('forge'), stops('ship', ['editor', 'forge'])];
  const loomwork = [
    ...base2, stops('tour', ['editor', 'forge']), set(component('app'), 'spec.dependsOn', ['component:editor']),
    lic('a', { cost: 10, currency: 'EUR', cycle: 'monthly' }), lic('b', { cost: 'unknown' }),
    // An owner whose only licence has an unknown cost: its cost row is `—` and `1 incomplete`.
    set(lic('d', { cost: 'unknown' }), 'spec.owner', 'user:sam'),
    set(set(titled(system('loomwork-skills'), 'Loomwork skills'), 'metadata.annotations', { 'stackledger/marketplace': 'loom' }), 'spec.owner', 'group:loomwork'),
    set(set(processDocument('deliver-change'), 'spec.steps', [{ name: 'Write', uses: ['skill:writer'] }, { name: 'Review' }]), 'metadata.title', 'Deliver a change'),
    { ...layout('family'), spec: { stations: { 'component:editor': [0, 0], 'component:forge': [1, 0] }, lines: ['ship'] } },
  ];
  const outs = { complete: join(base, 'complete'), products: join(base, 'products'), full: join(base, 'full'), phone: join(base, 'phone'), noLines: join(base, 'no-lines'), rejected: join(base, 'rejected'), plain: join(base, 'plain'), empty: join(base, 'empty'), named: join(base, 'named') };
  const results = await Promise.all([
    // Complete licences, one with an unknown renewal date, a dependant and a journey: no missing-fields module.
    run([one('c-complete', [...base2, stops('tour', ['editor', 'forge']), set(component('app'), 'spec.dependsOn', ['component:editor']),
      lic('a', { cost: 10, currency: 'EUR', cycle: 'monthly' }), lic('c', { cost: 5, currency: 'EUR', cycle: 'monthly', renewsOn: 'unknown' })]), '--out', outs.complete, '--date', DATE]),
    run([one('c-full', loomwork), '--out', outs.full, '--date', DATE, '--skills', kit]),
    run([one('c-products', [...base2, titled(system('loomwork-skills'), 'Loomwork skills')]), '--out', outs.products, '--date', DATE, '--skills', kit]),
    run([one('c-phone', [...base2, settings('settings', { site: { title: 'T'.repeat(60) } })]), '--out', outs.phone, '--date', DATE, '--skills', kit]),
    run([one('c-nolines', base2), '--out', outs.noLines, '--date', DATE, '--skills', noLinesKit]),
    run([one('c-rejected', base2), '--out', outs.rejected, '--date', DATE, '--skills', rejectedKit]),
    run([one('c-plain', base2), '--out', outs.plain, '--date', DATE]),
    run([one('c-empty', [component('editor')]), '--out', outs.empty, '--date', DATE]),
    run([one('c-named', [component('overview'), component('editor')]), '--out', outs.named, '--date', DATE]),
  ]);
  for (const result of results) expect(result.status, result.stderr).toBe(0);
  ({ complete, products, full, phone, noLines, rejected, plain, empty, named } = outs);
}, 300_000);
afterAll(() => { if (base) rmSync(base, { recursive: true, force: true }); });

// catalogue-site "Tab bar".
test('Tabs with a skill set', () => {
  expect(tabs(page(phone, 'software/editor'))).toEqual(['Overview ../../', 'Software ../../overview/software/ *', 'Skills ../../overview/skills/']);
});
test('Skills tab without skill lines', () => {
  expect(tabs(page(noLines, ''))).toContain('Skills overview/skills/');
  expect(links(main(page(noLines, 'overview/skills')))).not.toContain('../../skill-map/');
  expect(page(noLines, 'overview/skills')).not.toContain('skill-map/#journey');
});
test('Skill set with no item', () => {
  expect(tabs(page(rejected, 'map'))).toEqual(['Overview ../', 'Software ../overview/software/ *', 'Skills ../overview/skills/']);
  expect(page(rejected, 'skills')).toContain('No skills');
});
test('Products tab', () => {
  expect(tabs(page(products, 'products'))).toEqual(['Overview ../', 'Software ../overview/software/', 'Skills ../overview/skills/', 'Products ../products/ *']);
});
test('Processes tab', () => {
  expect(tabs(page(full, 'processes/deliver-change'))).toEqual(['Overview ../../', 'Software ../../overview/software/', 'Skills ../../overview/skills/', 'Products ../../products/', 'Processes ../../processes/ *']);
});

// catalogue-site "Layout".
test('Software sub-navigation', () => {
  const nav = subNav(page(full, 'journeys'), 'Software');
  expect(nav.links).toEqual(['Overview ../overview/software/', 'Map ../map/', 'Maps ../maps/', 'List ../software/', 'Journeys ../journeys/', 'Reports ../reports/']);
  expect(nav.marked).toEqual(['Journeys']);
  const item = page(full, 'journeys/tour');
  expect(tabs(item).filter(tab => tab.endsWith('*'))).toEqual(['Software ../../overview/software/ *']);
  expect(subNav(item, 'Software').links[0]).toBe('Overview ../../overview/software/');
  expect(subNav(item, 'Software').marked).toEqual([]);
});
test('Software overview marked', () => {
  const html = page(full, 'overview/software');
  expect(tabs(html).filter(tab => tab.endsWith('*'))).toEqual(['Software ../../overview/software/ *']);
  expect(subNav(html, 'Software').marked).toEqual(['Overview']);
});
test('Reports link', () => {
  for (const path of ['overview/software', 'map', 'software', 'software/editor', 'journeys', 'reports']) expect(subNav(page(full, path), 'Software').links.join(' '), path).toContain('Reports ');
});
// skills-site "Skills sub-navigation", Skills overview marked.
test('Skills overview marked', () => {
  const html = page(full, 'overview/skills');
  expect(tabs(html).filter(tab => tab.endsWith('*'))).toEqual(['Skills ../../overview/skills/ *']);
  expect(subNav(html, 'Skills').marked).toEqual(['Overview']);
  expect(subNav(html, 'Skills').links[0]).toBe('Overview ../../overview/skills/');
});

// catalogue-site "Software overview page".
test('Three modules in order', () => {
  expect(modules(page(complete, 'overview/software'))).toEqual(['cost', 'depended', 'journeys']);
  const html = page(phone, 'overview/software');
  expect(modules(html)).toEqual(['journeys']);
  const withCost = page(full, 'overview/software');
  expect(modules(withCost)).toEqual(['cost', 'depended', 'missing', 'journeys']);
  expect(withCost).toContain('<h2>Who owns the cost?</h2>'); expect(withCost).toContain('<h2>What would hurt most to remove?</h2>');
  expect(withCost).toContain('<h2>What is missing from the licences?</h2>'); expect(withCost).toContain('<h2>Which journeys and maps are there?</h2>');
  expect(module(withCost, 'depended')).toContain('1 depends on it');
  expect(links(module(withCost, 'missing'))).toContain('../../licences/b/');
  expect(module(withCost, 'missing')).toContain('cost');
  expect(links(module(withCost, 'journeys'))).toEqual(expect.arrayContaining(['../../journeys/tour/', '../../maps/family/', '../../journeys/', '../../maps/']));
});
test('Only incomplete licences', () => {
  const row = [...module(page(full, 'overview/software'), 'cost').matchAll(/<li>[\s\S]*?<\/li>/g)].map(match => match[0]).find(text => text.includes('sam'))!;
  expect(row).toBeDefined();
  expect(row).toContain('—');
  expect(row).toContain('1 incomplete');
  expect(row).not.toContain('per month');
  expect(row.replace(/<[^>]+>/g, '')).toMatch(/sam\S* — 1 incomplete/);
});
test('No incomplete licence', () => {
  // Every licence complete, one with the renewal date `unknown`.
  expect(modules(page(complete, 'overview/software'))).not.toContain('missing');
});
test('Empty catalogue', () => {
  const html = main(page(empty, 'overview/software'));
  expect(modules(html)).toEqual([]);
  expect(html).toContain('Nothing to show yet');
  expect(links(html)).toContain('../../software/');
});
test('Component named overview', () => {
  expect(existsSync(join(named, 'software/overview/index.html'))).toBe(true);
  expect(page(named, 'software/overview')).toContain('overview');
  expect(modules(page(named, 'overview/software'))).toEqual([]);
  expect(page(named, 'overview/software')).toContain('Software overview');
  expect(existsSync(join(named, 'overview/index.html'))).toBe(false);
});

// catalogue-site "Workbench module".
test('Module without a state', () => {
  const html = page(full, 'overview/software');
  for (const name of ['cost', 'depended', 'journeys']) expect(module(html, name), name).not.toMatch(/state-badge|module-state|color-state|#[0-9a-f]{6}/i);
  const skills = page(full, 'overview/skills');
  expect(skills).not.toContain('state-badge');
});
test('Missing-fields module holds the blocked badge and its word', () => {
  const block = module(page(full, 'overview/software'), 'missing');
  expect(block).toContain(`<p class="module-state">${stateBadge('blocked')}<span>2 incomplete</span></p>`);
});
test('State badge is inert', () => {
  const html = module(page(full, 'overview/software'), 'missing');
  const badges = [...html.matchAll(/<svg[\s\S]*?<\/svg>/g)].map(match => match[0]);
  expect(badges.length).toBe(1);
  for (const badge of badges) {
    expect(badge).toContain('aria-hidden="true"');
    expect(badge).not.toMatch(/<script|<foreignObject|<style|\sstyle=|\son[a-z]+=|href=|url\(/i);
  }
});

// skills-site "Skills overview page".
test('Four modules in order', () => {
  const html = page(full, 'overview/skills');
  expect(modules(html)).toEqual(['marketplaces', 'software', 'journeys', 'processes']);
  expect(module(html, 'marketplaces')).toContain('loom'); expect(module(html, 'marketplaces')).toContain('Loomwork skills');
  expect(links(module(html, 'marketplaces'))).toContain('../../products/loomwork-skills/');
  expect(links(module(html, 'software'))).toContain('../../software/editor/');
  expect(links(module(html, 'journeys'))).toContain('../../skill-map/#journey-publish');
  expect(module(html, 'processes')).toContain('Write of'); expect(links(module(html, 'processes'))).toContain('../../processes/deliver-change/');
});
test('Set with no item', () => {
  const html = main(page(rejected, 'overview/skills'));
  expect(modules(html)).toEqual([]);
  expect(html).toContain('Nothing to show yet');
  expect(links(html)).toContain('../../skills/');
});
// skills-site "Skills pages", No skill set.
test('No skill set', () => {
  expect(existsSync(join(plain, 'overview/skills'))).toBe(false);
  expect(existsSync(join(plain, 'overview/software/index.html'))).toBe(true);
  expect(tabs(page(plain, '')).map(tab => tab.split(' ')[0])).toEqual(['Overview', 'Software']);
});
