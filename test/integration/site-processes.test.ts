/** The Processes division of the built site (catalogue-site spec: Tab bar, Layout, Processes division pages,
 * Processes page, Process coverage, Process page content, The path, Processes on item pages, Process names and
 * order; build-command: Processes build report; site-security: Item links on item pages, Escaped catalogue text,
 * Catalogue values in URLs). Build first with npm run build. Each build runs the real CLI in a child process into
 * one temporary folder, removed after the file. Fictitious Loomwork catalogues only.
 */
import { afterAll, beforeAll, expect, test } from 'vitest';
import { execFile } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { component, layout, line, process, set, system } from '../unit/helpers.js';
import { activeParts } from '../unit/svg-helpers.js';
import { yaml } from './mcp-helpers.js';
import { cli, root } from './helpers.js';
import { stateBadge } from '../../src/site/home.js';

const DATE = '2027-06-01';
interface Result { status: number; stderr: string }
const run = (args: string[]): Promise<Result> => new Promise(resolve => {
  execFile(process_.execPath, [cli, 'build', ...args], { cwd: root, env: { ...process_.env, NODE_OPTIONS: '' }, timeout: 180_000, maxBuffer: 64 * 1024 * 1024 },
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
const block = (html: string, name: string) => new RegExp(`<article class="module[^"]*" data-module="${name}"[\\s\\S]*?</article>`).exec(html)?.[0];
/** The flow drawings of a page, as written: wide light, wide dark, standing light, standing dark. */
const drawings = (html: string) => [...html.matchAll(/<svg [^>]*aria-labelledby="process-path[^"]*"[\s\S]*?<\/svg>/g)].map(match => match[0]);
const nodes = (svg: string) => [...svg.matchAll(/<rect x="/g)].length;
const decisions = (svg: string) => [...svg.matchAll(/M0 -10L10 0L0 10L-10 0z/g)].length;
const note = (value: unknown, text: string) => set(value, 'metadata.annotations', { 'stackledger/processes': text });
const titled = (value: unknown, title: string) => set(value, 'metadata.title', title);
const gate = (decides = 'merge') => ({ role: 'group:loomwork', decides });
const process_ = globalThis.process;
const faultEntry = join(root, 'test', 'integration', 'build-with-faults.mjs');
/** Build the one-process catalogue with `html` added to `page` right after Astro wrote it, as the URL scan sees it. */
const injected = (name: string, page: string, html: string): Promise<Result> => new Promise(resolve => {
  const out = join(base, `inject-${name}`), plan = JSON.stringify({ out, pageEdit: { page, kind: 'html', html } });
  execFile(process_.execPath, [faultEntry, plan, 'build', join(base, 'clean'), '--out', out, '--date', DATE], { cwd: root, env: { ...process_.env, NODE_OPTIONS: '' }, timeout: 180_000 },
    (error, _stdout, stderr) => resolve({ status: error ? (typeof error.code === 'number' ? error.code : -1) : 0, stderr }));
});
const HOSTILE = '<svg onload=alert(1)>';

const outs: Record<string, string> = {};
let base = '', stderrs: Record<string, string> = {};
const names = ['full', 'noKit', 'noProcess', 'clean', 'parts', 'noProduct', 'hostile', 'twelve', 'long', 'seven', 'ordered', 'withError', 'noGate'];

beforeAll(async () => {
  base = realpathSync(mkdtempSync(join(tmpdir(), 'stackledger-site-processes-')));
  const kit = join(base, 'kit');
  cpSync(join(root, 'examples/northwind-family/skills'), kit, { recursive: true });
  // The plugin `loom` holds the agent `reviewer` and the skill `build-connector`.
  const agents = join(kit, 'plugins/loom/agents');
  writeFileSync(join(agents, 'reviewer.md'), readFileSync(join(agents, 'connector-reviewer.md'), 'utf8').replace('name: connector-reviewer', 'name: reviewer'));
  rmSync(join(agents, 'connector-reviewer.md'));
  const deliver = set(titled(process('deliver-change'), 'Deliver a change'), 'spec', {
    owner: 'group:loomwork', lifecycle: 'active', summary: 'How a change reaches users.', source: 'skill:build-connector',
    steps: [{ name: 'Plan' }, { name: 'Build', uses: ['component:github'] }, { name: 'Review', gate: gate(), uses: ['agent:reviewer'] }, { name: 'Merge', gate: gate(), uses: ['component:github'] }],
  });
  const release = set(set(process('release'), 'spec.lifecycle', 'deprecated'), 'spec.steps', [{ name: 'Tag' }, { name: 'Publish', gate: gate('production') }]);
  const catalogue = writeFolder(join(base, 'catalogue'), { 'catalog-info.yaml': yaml(
    set(titled(component('github'), 'GitHub'), 'spec.type', 'service'), note(set(component('editor'), 'spec.dependsOn', ['component:github']), 'deliver-change'), note(set(component('forge'), 'metadata.title', 'Forge'), 'release'),
    set(note(set(component('loomwork-cli'), 'spec.system', 'loomwork-cli'), 'Deliver-Change'), 'metadata.title', 'Loomwork CLI tool'),
    note(titled(system('loomwork-cli'), 'Loomwork CLI'), 'Deliver-Change'), titled(system('loomwork-skills'), 'Loomwork skills'),
    deliver, release, process('audit')) });
  const only = (name: string, ...documents: unknown[]) => writeFolder(join(base, name), { 'catalog-info.yaml': yaml(...documents) });
  const folders: Record<string, string> = {
    noProcess: only('no-process', component('editor'), system('loomwork-cli')),
    clean: only('clean', note(system('loomwork-cli'), 'deliver-change'), process('deliver-change')),
    parts: only('parts', system('loomwork-cli'), set(note(component('loomwork-cli'), 'deliver-change'), 'spec.system', 'loomwork-cli'), process('deliver-change')),
    noProduct: only('no-product', note(component('forge'), 'deliver-change'), process('deliver-change')),
    hostile: only('hostile', set(titled(component('editor'), HOSTILE), 'metadata.links', [{ url: 'https://git.example.com/editor', title: '"><script>alert(1)</script>' }]),
      set(set(titled(process('deliver-change'), HOSTILE), 'spec.summary', '</script><script>alert(1)</script>'), 'spec.steps', [{ name: '<script>x</script>', uses: ['component:editor'] }, { name: 'Run `npm test`', gate: gate() }]),
      note(titled(system('loomwork-cli'), HOSTILE), 'deliver-change')),
    twelve: only('twelve', set(process('deliver-change'), 'spec.steps', ['Write the proposal', 'Review the spec', 'Implement the change', 'Open a draft pull request', 'Independent review', 'Mark ready for review',
      'Approve and merge', 'Verify after merge', 'Release the package', 'Deploy to production', 'Announce the release', 'Close the card'].map(name => ({ name, gate: gate() })))),
    long: only('long', set(process('deliver-change'), 'spec.steps', [{ name: 'x'.repeat(40) }, { name: 'Merge' }]),
      // A named map whose skill stop is not drawn, so its report line comes before the process line.
      component('a'), set(line('tools'), 'spec.stops', ['component:a', 'skill:writer']),
      set(set(layout('family'), 'spec.lines', ['tools']), 'spec.stations', { 'component:a': [0, 0] })),
    seven: only('seven', ...Array.from({ length: 7 }, (_, i) => titled(process(`p${i}`), `Process ${'gfedcba'[i]}`))),
    ordered: only('ordered', titled(process('p1'), 'beta'), titled(process('p2'), 'Alpha'), titled(process('p3'), 'gamma'), process('release'),
      set(process('audit'), 'spec.steps', [{ name: 'Look', gate: gate() }, { name: 'Report' }]),
      set(process('deliver-change'), 'spec.steps', [{ name: 'A' }, { name: 'B', gate: gate() }, { name: 'C' }, { name: 'D', gate: gate() }])),
    withError: only('with-error', component('editor'), set(process('deliver-change'), 'spec.owner', undefined)),
    noGate: only('no-gate', process('deliver-change')),
  };
  const results: Record<string, Result> = {};
  const targets: [string, string, string[]][] = [['full', catalogue, ['--skills', kit]], ['noKit', catalogue, []], ...Object.entries(folders).map(([name, folder]) => [name, folder, []] as [string, string, string[]])];
  await Promise.all(targets.map(async ([name, folder, extra]) => {
    outs[name] = join(base, `${name}-out`);
    results[name] = await run([folder, '--out', outs[name]!, '--date', DATE, ...extra]);
  }));
  for (const name of names) expect(results[name]!.status, `${name}: ${results[name]!.stderr}`).toBe(0);
  stderrs = Object.fromEntries(Object.entries(results).map(([name, result]) => [name, result.stderr]));
}, 400_000);
afterAll(() => { if (base) rmSync(base, { recursive: true, force: true }); });

// Processes division pages
test('Process pages', () => {
  for (const path of ['processes', 'processes/deliver-change', 'processes/release', 'processes/audit']) expect(existsSync(join(outs.full!, path, 'index.html')), path).toBe(true);
  // The name is lower-cased in the path whatever its case in the catalogue.
  expect(existsSync(join(outs.clean!, 'processes/deliver-change/index.html'))).toBe(true);
});
test('Process with an error', () => {
  expect(existsSync(join(outs.withError!, 'processes'))).toBe(false);
  expect(tabs(page(outs.withError!, '')).map(tab => tab.split(' ')[0])).toEqual(['Overview', 'Software']);
});

// Tab bar
test('Processes tab', () => {
  expect(tabs(page(outs.full!, 'processes/deliver-change'))).toEqual(['Overview ../../', 'Software ../../overview/software/', 'Skills ../../overview/skills/', 'Products ../../products/', 'Processes ../../processes/ *']);
  expect(tabs(page(outs.full!, ''))).toEqual(['Overview ./ *', 'Software overview/software/', 'Skills overview/skills/', 'Products products/', 'Processes processes/']);
});
test('Processes tab comes after Products', () => {
  expect(tabs(page(outs.full!, 'processes'))).toEqual(['Overview ../', 'Software ../overview/software/', 'Skills ../overview/skills/', 'Products ../products/', 'Processes ../processes/ *']);
});
test('No future divisions', () => {
  for (const name of ['noProcess', 'withError']) for (const file of files(outs[name]!).filter(entry => entry.endsWith('.html'))) {
    expect(tabs(readFileSync(join(outs[name]!, file), 'utf8')).join(), file).not.toMatch(/Processes/);
  }
  expect(existsSync(join(outs.noProcess!, 'processes'))).toBe(false);
  expect(page(outs.noProcess!, '')).not.toContain('data-module="processes"');
});

// Layout
test('Processes without sub-navigation', () => {
  for (const path of ['processes', 'processes/deliver-change']) expect(page(outs.full!, path), path).not.toContain('class="sub-nav');
  expect(page(outs.full!, 'map')).toContain('class="sub-nav');
});

// Processes page
test('Two processes', () => {
  const html = main(page(outs.full!, 'processes'));
  expect(html).toContain('<a href="../processes/deliver-change/">Deliver a change</a> <span class="muted">active, 4 steps, 3 followers</span>');
  expect(html).toContain('<a href="../processes/release/">release</a> <span class="muted">deprecated, 2 steps, 1 follower</span>');
  const gates = block(html, 'gates')!;
  expect([...gates.matchAll(/<li>/g)]).toHaveLength(3);
  expect(gates).toContain('step 3, Review: group:loomwork decides merge');
  expect(gates).toContain('step 2, Publish: group:loomwork decides production');
});
test('No gate', () => {
  expect(main(page(outs.noGate!, 'processes'))).not.toContain('data-module="gates"');
  expect(main(page(outs.noGate!, 'processes'))).toContain('data-module="coverage"');
});

// Process coverage
test('Gaps', () => {
  const coverage = block(page(outs.full!, 'processes'), 'coverage')!;
  expect(coverage).toContain('<h2>Declared in the catalogue</h2>');
  expect(coverage).not.toMatch(/compliant/i);
  expect([...coverage.matchAll(/<li>/g)]).toHaveLength(3);
  expect(coverage).toContain('<a href="../products/loomwork-skills/">Loomwork skills</a> <span class="muted">declares no process</span>');
  expect(coverage).toContain('<a href="../processes/audit/">audit</a> <span class="muted">has no follower</span>');
  expect(coverage).toContain('<a href="../software/forge/">Forge</a> <span class="muted">follows the deprecated</span> <a href="../processes/release/">release</a>');
  const home = block(page(outs.full!, ''), 'processes')!;
  expect(home).toContain('3 gaps');
  expect(home).toContain(stateBadge('transitional'));
});
test('No gap', () => {
  expect(block(page(outs.clean!, 'processes'), 'coverage')).toContain('Every product declares a process');
  const home = block(page(outs.clean!, ''), 'processes')!;
  expect(home).toContain('All declared');
  expect(home).toContain(stateBadge('healthy'));
});
test('Parts do not cover a product', () => {
  const coverage = block(page(outs.parts!, 'processes'), 'coverage')!;
  expect(coverage).toContain('<a href="../products/loomwork-cli/">loomwork-cli</a>');
  expect([...coverage.matchAll(/<li>/g)]).toHaveLength(1);
  expect(main(page(outs.parts!, 'software/loomwork-cli'))).toContain('<dt>Follows</dt><dd data-follows><a href="../../processes/deliver-change/">deliver-change</a></dd>');
  expect(main(page(outs.parts!, 'products/loomwork-cli'))).not.toContain('Follows');
});
test('No product', () => {
  const html = main(page(outs.noProduct!, 'processes'));
  expect(html).toContain('Every product declares a process');
  expect(html).not.toContain('declares no process');
});

// Process page content
test('Process page', () => {
  const html = main(page(outs.full!, 'processes/deliver-change'));
  expect(html).toContain('<h1>Deliver a change</h1>');
  expect(html).toContain('How a change reaches users.');
  expect(html).toContain('<dt>Owner</dt>');
  // github is used by two steps and listed once, with the one component that depends on it.
  const software = /<section class="card" aria-labelledby="software"[\s\S]*?<\/section>/.exec(html)![0];
  expect(software).toContain('<a href="../../software/github/">GitHub</a>');
  expect([...software.matchAll(/<li>/g)]).toHaveLength(1);
  expect(software).toContain('(1 depends on it)');
  expect(/<section class="card" aria-labelledby="skills"[\s\S]*?<\/section>/.exec(html)![0]).toContain('<a href="../../agents/loom--reviewer/">loom:reviewer</a>');
  const followers = /<section class="card" aria-labelledby="followers"[\s\S]*?<\/section>/.exec(html)![0];
  for (const name of ['Loomwork CLI', 'Loomwork CLI tool']) expect(followers).toContain(`>${name}</a>`);
  expect(/<dd data-source><a href="\.\.\/\.\.\/skills\/loom--build-connector\/">loom:build-connector<\/a><\/dd>/.test(html)).toBe(true);
});
test('Deprecated process', () => {
  const old = page(outs.full!, 'processes/release'), current = page(outs.full!, 'processes/deliver-change');
  expect(/<p class="module-state" data-lifecycle>([\s\S]*?)<\/p>/.exec(old)![1]).toBe(`${stateBadge('transitional')}<span>Deprecated</span>`);
  expect(/<p class="module-state" data-lifecycle>([\s\S]*?)<\/p>/.exec(current)![1]).toBe(`${stateBadge('healthy')}<span>Active</span>`);
});
test('Skill source without a skill set', () => {
  const html = main(page(outs.noKit!, 'processes/deliver-change'));
  expect(html).toContain('<dd data-source><span>build-connector</span></dd>');
  expect(html).toContain('<span>reviewer</span>');
  expect(html).not.toContain('href="../../skills/');
  expect(html).not.toContain('href="../../agents/');
  // Without a skill set the source and the agent are each a warning, never an error.
  expect(stderrs.noKit).toContain('0 errors, 2 warnings');
});
test('Nothing used', () => {
  const html = main(page(outs.noGate!, 'processes/deliver-change'));
  for (const module of ['Gates', 'Software used', 'Skills used']) expect(html).not.toContain(module);
  expect(html).toContain('The path');
});
test('Link source shows its host', () => {
  expect(main(page(outs.clean!, 'processes/deliver-change'))).toContain('<a href="https://wiki.example.com/handbook/change" target="_blank" rel="noopener noreferrer">wiki.example.com<span class="visually-hidden"> (opens in a new tab)</span></a>');
});

// The path
test('Path on a desktop and a phone', () => {
  const html = page(outs.full!, 'processes/deliver-change');
  const found = drawings(html);
  expect(found).toHaveLength(4);
  for (const svg of found) { expect(nodes(svg), svg.slice(0, 80)).toBe(4); expect(decisions(svg)).toBe(2); }
  // Wide in a wrapper shown from 1024 px, standing in the other; each wrapper holds a light and a dark one (the page picks by theme).
  const wide = /<div class="path-wide" data-path-wide>([\s\S]*?)<\/div><\/div>/.exec(html)![1]!, standing = /<div class="path-standing" data-path-standing>([\s\S]*?)<\/div><\/div>/.exec(html)![1]!;
  expect(wide.match(/viewBox="0 0 (\d+) /)![1]).toMatch(/^[89]\d\d$/);
  expect(standing.match(/viewBox="0 0 343 /)).toBeTruthy();
  expect(wide.match(/themed-light/g)).toHaveLength(1);
  expect(wide.match(/themed-dark/g)).toHaveLength(1);
  expect(standing.match(/themed-light/g)).toHaveLength(1);
  expect(standing.match(/themed-dark/g)).toHaveLength(1);
  expect(html).toContain('<ol data-steps>');
});
test('Twelve steps', () => {
  const html = page(outs.twelve!, 'processes/deliver-change');
  expect(drawings(html)).toHaveLength(4);
  const wide = drawings(html)[0]!;
  expect(nodes(wide)).toBe(12);
  expect(decisions(wide)).toBe(12);
  // Three rows of four: the node y positions take 3 values.
  expect(new Set([...wide.matchAll(/<rect x="[\d.]+" y="([\d.]+)"/g)].map(match => match[1])).size).toBe(3);
  expect([...html.matchAll(/<ol data-steps>([\s\S]*?)<\/ol>/g)][0]![1]!.match(/<li>/g)).toHaveLength(12);
  expect(stderrs.twelve).not.toMatch(/^Process /m);
});
test('Path that does not fit', () => {
  const html = main(page(outs.long!, 'processes/deliver-change'));
  expect(drawings(html)).toHaveLength(0);
  expect(html).toContain('<ol data-steps>');
  expect(stderrs.long).toMatch(/^Process deliver-change: drawn as a list: .+/m);
  expect(stderrs.long.split('\n').filter(line => line.startsWith('Process '))).toHaveLength(1);
});
// Processes build report
test('Step name too long for its node', () => {
  const lines = stderrs.long.split('\n');
  const at = lines.findIndex(line => line.startsWith('Process deliver-change: drawn as a list: '));
  expect(at).toBeGreaterThanOrEqual(0);
  expect(lines[at]).not.toMatch(/[\u0000-\u001f\u007f-\u009f]/);
  // After the named-maps lines and before the line of the site built.
  const map = lines.findIndex(line => line.startsWith('Map family: skill:writer is not drawn'));
  expect(map).toBeGreaterThanOrEqual(0);
  expect(at).toBeGreaterThan(map);
  expect(lines.findIndex(line => line.startsWith('Built the site'))).toBeGreaterThan(at);
});
test('Every process drawn', () => {
  for (const name of ['full', 'clean', 'twelve', 'ordered']) expect(stderrs[name], name).not.toMatch(/^Process /m);
});

// Processes on item pages
test('Component used in a step', () => {
  const html = main(page(outs.full!, 'software/github'));
  expect(html).not.toContain('<dt>Follows</dt>');
  const used = /<section aria-labelledby="used-in" data-used-in>[\s\S]*?<\/section>/.exec(html)![0];
  expect([...used.matchAll(/<li>([^<]*) of <a href="([^"]*)">([^<]*)<\/a><\/li>/g)].map(match => [match[1], match[2], match[3]])).toEqual([
    ['Build', '../../processes/deliver-change/', 'Deliver a change'], ['Merge', '../../processes/deliver-change/', 'Deliver a change']]);
});
test('Product that follows a process', () => {
  expect(main(page(outs.full!, 'products/loomwork-cli'))).toContain('<dt>Follows</dt><dd data-follows><a href="../../processes/deliver-change/">Deliver a change</a></dd>');
  expect(main(page(outs.full!, 'software/editor'))).toContain('<dt>Follows</dt><dd data-follows><a href="../../processes/deliver-change/">Deliver a change</a></dd>');
  expect(main(page(outs.full!, 'products/loomwork-skills'))).not.toContain('Follows');
});

// Process names and order
test('Name without a title', () => {
  expect(main(page(outs.full!, 'processes/release'))).toContain('<h1>release</h1>');
});
test('Order', () => {
  const list = block(page(outs.ordered!, 'processes'), 'processes')!;
  expect([...list.matchAll(/<a href="\.\.\/processes\/[^"]*\/">([^<]*)<\/a>/g)].map(match => match[1])).toEqual(['Alpha', 'audit', 'beta', 'deliver-change', 'gamma', 'release']);
});
test('Gates in order', () => {
  const gates = block(page(outs.ordered!, 'processes'), 'gates')!;
  expect([...gates.matchAll(/<li><a [^>]*>([^<]*)<\/a> <span class="muted">step (\d+),/g)].map(match => `${match[1]} ${match[2]}`)).toEqual(['audit 1', 'deliver-change 2', 'deliver-change 4']);
});

// Processes module
test('Processes on the home', () => {
  const html = block(page(outs.ordered!, ''), 'processes')!;
  expect(html).toContain('<h2>How do we work?</h2>');
  expect(html).toContain('6 processes and 3 gates.');
});
test('Seven processes', () => {
  const html = block(page(outs.seven!, ''), 'processes')!;
  expect(html).toContain('7 processes');
  expect([...html.matchAll(/<li><a href="processes\/[^"]*\/">([^<]*)<\/a>/g)].map(match => match[1])).toEqual(['Process a', 'Process b', 'Process c', 'Process d', 'Process e']);
});
test('Processes module link', () => {
  const anchors = [...block(page(outs.full!, ''), 'processes')!.matchAll(/<a href="([^"]*)">([^<]*)<\/a>/g)];
  expect([anchors.at(-1)![1], anchors.at(-1)![2]]).toEqual(['processes/', 'See all processes']);
});

// site-security: Item links on item pages, Catalogue values in URLs
test('Process source on its page', () => {
  const built = readFileSync(join(outs.clean!, 'processes/deliver-change/index.html'), 'utf8');
  expect(built.match(/href="https:\/\/wiki\.example\.com\/handbook\/change"/g)).toHaveLength(1);
  for (const file of files(outs.clean!).filter(name => name.endsWith('.html') && name !== 'processes/deliver-change/index.html')) {
    expect(readFileSync(join(outs.clean!, file), 'utf8'), file).not.toContain('wiki.example.com');
  }
});

// site-security: Escaped catalogue text
test('Hostile title', () => {
  for (const path of ['processes/deliver-change', 'processes', '', 'products/loomwork-cli', 'software/editor']) {
    const html = page(outs.hostile!, path);
    expect(html, path).not.toContain(HOSTILE);
    expect(html, path).not.toMatch(/<svg[^>]*onload/);
  }
  expect(main(page(outs.hostile!, 'processes/deliver-change'))).toContain('&lt;svg onload=alert(1)&gt;');
});
test('No icon from catalogue text', () => {
  for (const file of files(outs.hostile!).filter(name => name.endsWith('.html'))) {
    const html = readFileSync(join(outs.hostile!, file), 'utf8');
    for (const [tag] of html.matchAll(/<svg\b[^>]*>/g)) expect(tag, file).not.toMatch(/\sonload/);
    expect(html, file).not.toContain('<svg onload');
  }
});
test('Hostile link title', () => {
  const html = page(outs.hostile!, 'software/editor');
  expect(html).toContain('&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;');
  expect(html).not.toMatch(/<script[^>]*>[^<]*alert/);
  expect(page(outs.hostile!, 'processes/deliver-change')).not.toMatch(/<script[^>]*>[^<]*alert/);
});
test('Path drawing is inert', () => {
  for (const name of ['full', 'hostile', 'twelve']) {
    const found = drawings(page(outs[name]!, 'processes/deliver-change'));
    expect(found.length, name).toBe(4);
    for (const svg of found) expect(activeParts(svg), name).toEqual([]);
  }
});
test('Hostile step name', () => {
  const html = page(outs.hostile!, 'processes/deliver-change');
  const list = /<ol data-steps>([\s\S]*?)<\/ol>/.exec(html)![1]!;
  expect(list).toContain('&lt;script&gt;x&lt;/script&gt;');
  expect(list).toContain('Run `npm test`');
  expect(html).not.toMatch(/<script>x/);
  for (const svg of drawings(html)) {
    expect(svg).toContain('&lt;script&gt;x&lt;/script&gt;');
    expect(svg).toContain("Run 'npm test'");
    expect(svg).not.toContain('`');
    expect(svg).not.toContain('<script');
  }
  expect(html.match(/<script\b[^>]*>/g)!.every(tag => /src="/.test(tag) || /type="module"/.test(tag))).toBe(true);
});
test('Source link elsewhere', async () => {
  // The URL scan allows a source link on its own page only: the same URL in the home's href fails the build before publication.
  const source = 'https://wiki.example.com/handbook/change';
  const result = await injected('home', 'index.html', `<a href="${source}">x</a>`);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(`index.html: href="${source}"`);
  const other = await injected('other', 'processes/index.html', `<a href="${source}">x</a>`);
  expect(other.status).toBe(1);
  expect(other.stderr).toContain(`processes/index.html: href="${source}"`);
  const own = await injected('own', 'processes/deliver-change/index.html', `<a href="${source}">y</a>`);
  expect(own.status).toBe(0);
});
