/** The built Workbench home (catalogue-site: Workbench module, Home grid, Map module, Needs attention, Needs
 * attention order, Cost and renewals modules, Tab bar; workbench-layout tasks 3.1 and 3.2). Build first with
 * npm run build. Fictitious Northwind catalogues, each built once into a temporary folder.
 */
import { afterAll, beforeAll, expect, test } from 'vitest';
import { component, licence, line, set, settings } from '../unit/helpers.js';
import { yaml } from './mcp-helpers.js';
import { buildSites, cleanup, pages, read, type Built } from './site-helpers.js';
import { stateBadge } from '../../src/site/home.js';

const lic = (name: string, fields: Record<string, unknown> = {}) => {
  let document: unknown = licence(name);
  for (const [field, value] of Object.entries(fields)) document = set(document, `spec.licence.${field}`, value);
  return document;
};
const stops = (name: string, names: string[]) => set(line(name), 'spec.stops', names.map(item => `component:${item}`));
const uses = (name: string, refs: string[]) => set(component(name), 'spec.dependsOn', refs);

let attention: Built, six: Built, bare: Built, city: Built, broken: Built, cancelled: Built;
beforeAll(async () => {
  [attention, six, bare, city, broken, cancelled] = await Promise.all([
    buildSites({ 'catalogue.yaml': yaml(
      lic('a', { renewsOn: '2027-05-01' }), lic('b', { cost: 'unknown', renewsOn: '2028-01-01' }), lic('c', { renewsOn: '2027-06-20' }),
      set(component('old'), 'spec.lifecycle', 'deprecated'), uses('editor', ['component:old', 'resource:a', 'resource:b', 'resource:c']), component('forge'),
      stops('ship', ['editor', 'forge'])) }),
    buildSites({ 'catalogue.yaml': yaml(...Array.from({ length: 6 }, (_, i) => lic(`l${i}`, { renewsOn: `2027-06-1${i}` })), component('editor')) }),
    buildSites({ 'catalogue.yaml': yaml(component('editor')) }),
    buildSites({ 'catalogue.yaml': yaml(component('editor'), component('forge'), stops('ship', ['editor', 'forge']), settings('settings', { map: { backdrop: 'london' } })) }),
    buildSites({ 'catalogue.yaml': yaml(component('editor'), settings('settings', { site: { title: 'Northwind', colors: { accent: 'red' } } })) }),
    buildSites({ 'catalogue.yaml': yaml(lic('a', { status: 'cancelled' }), component('editor')) }),
  ]);
}, 180_000);
afterAll(cleanup, 60_000);

const home = (built: Built) => read(built.site, 'index.html');
const modules = (html: string) => [...html.matchAll(/<article class="module[^"]*" data-module="([a-z]+)"/g)].map(match => match[1]);
const module = (html: string, name: string) => new RegExp(`<article class="module[^"]*" data-module="${name}"[\\s\\S]*?</article>`).exec(html)?.[0];
const items = (block: string) => [...block.matchAll(/<li data-state="([a-z]+)">(<svg[\s\S]*?<\/svg>)(?:<a href="([^"]*)">|<span>)([^<]*)(?:<\/a>|<\/span>)<span class="muted">([^<·]*)/g)]
  .map(match => ({ state: match[1], badge: match[2], href: match[3], title: match[4], word: match[5]!.trim() }));
const state = (block: string) => /<p class="module-state">(<svg[\s\S]*?<\/svg>)<span>([^<]*)<\/span><\/p>/.exec(block);
const lastLink = (block: string) => [...block.matchAll(/<a [^>]*href="([^"]*)"/g)].at(-1)?.[1];

// catalogue-site "Needs attention": Four kinds in order, on the built home.
test('Four kinds in order (built home)', () => {
  const block = module(home(attention), 'attention')!;
  expect(block).toContain('<h2>What needs attention?</h2>');
  expect(items(block).map(item => [item.title, item.word, item.href])).toEqual([
    ['a', 'Overdue', 'licences/a/'], ['b', 'Incomplete', 'licences/b/'], ['c', 'Renews', 'licences/c/'], ['old', 'Deprecated', 'software/old/']]);
  expect(items(block).map(item => item.badge)).toEqual(['failure', 'blocked', 'transitional', 'transitional'].map(name => stateBadge(name as never)));
  expect(state(block)!.slice(1)).toEqual([stateBadge('failure'), 'Overdue']);
  expect(lastLink(block)).toBe('reports/');
});

test('Nothing needs attention (built home)', () => {
  const block = module(home(bare), 'attention')!;
  expect(state(block)!.slice(1)).toEqual([stateBadge('healthy'), 'Nothing needs attention']);
  expect(block).not.toContain('<li data-state');
});

// catalogue-site "Workbench module": Module parts (the HTML half), Sign never alone, Module without a state.
test('Module parts and words', () => {
  const html = home(attention);
  const cost = module(html, 'cost')!;
  expect(cost).toMatch(/^<article class="module [^"]*" data-module="cost"[^>]*>\s*<h2>What does it cost\?<\/h2>\s*<p class="module-state"><svg [^>]*aria-hidden="true"/);
  expect(state(cost)!.slice(1)).toEqual([stateBadge('blocked'), '1 incomplete']);
  expect(lastLink(cost)).toBe('reports/');
  const renewals = module(html, 'renewals')!;
  expect(state(renewals)![2]).toBe('Overdue');
  for (const name of ['software', 'map']) {
    const block = module(html, name)!;
    expect(block, name).not.toContain('module-state');
    expect(block, name).not.toContain('state-badge');
  }
});

// catalogue-site "Cost and renewals modules".
test('Renewals with the calendar', () => {
  const block = module(home(six), 'renewals')!;
  expect([...block.matchAll(/<li><a href="licences\/(l\d)\/">/g)].map(match => match[1])).toEqual(['l0', 'l1', 'l2', 'l3', 'l4']);
  expect(block).toContain('<p class="muted">1 more</p>');
  expect(state(block)!.slice(1)).toEqual([stateBadge('transitional'), 'Renews']);
  expect(block).toMatch(/<a href="renewals\.ics" download="renewals\.ics">/);
  expect(state(module(home(six), 'cost')!)![2]).toBe('Complete');
});

// catalogue-site "Cost and renewals modules": Nothing recurring, on the built home.
test('Nothing recurring (built home)', () => {
  const cost = module(home(cancelled), 'cost')!;
  expect(cost).toContain('<p>No recurring cost.</p>');
  expect(cost).not.toContain('<table');
  expect(state(cost)!.slice(1)).toEqual([stateBadge('healthy'), 'Complete']);
  expect(state(module(home(cancelled), 'renewals')!)!.slice(1)).toEqual([stateBadge('healthy'), 'Nothing renews']);
});

// catalogue-site "Map module".
test('Map on the home', () => {
  const block = module(home(attention), 'map')!;
  expect(block).toContain('<h2>What does it look like?</h2>');
  expect(block).toMatch(/<div class="module-map themed-light"><svg [^>]*role="img"/);
  expect(block).toContain('data-line="line:ship"');
  expect(block).not.toMatch(/<button\b|<select\b/);
  expect([...block.matchAll(/<a [^>]*href="([^"]*)"/g)].map(match => match[1])).toEqual(['map/']);
  expect(lastLink(block)).toBe('map/');
});

test('Backdrop left on the map page', () => {
  const block = module(home(city), 'map')!;
  expect(block).not.toContain('OpenStreetMap');
  expect(block).not.toContain('data-backdrop');
  const map = read(city.site, 'map/index.html');
  expect(map).toContain('OpenStreetMap');
});

test('No line, no map module', () => {
  expect(modules(home(six))).not.toContain('map');
  expect(home(six)).not.toContain('module-map');
});

// catalogue-site "Home grid": Module without data.
test('Module without data', () => {
  expect(modules(home(bare))).toEqual(['attention', 'software']);
  expect(modules(home(attention))).toEqual(['attention', 'map', 'cost', 'renewals', 'software']);
});

// catalogue-site "Home page chrome", Home chrome with broken settings; "Tab bar", Overview marked on the home.
test('Home chrome with broken settings', () => {
  const html = home(broken);
  expect(html).toContain('<title>stackledger</title>');
  const header = /<header[\s\S]*?<\/header>/.exec(html)![0];
  expect([...header.matchAll(/<a [^>]*aria-current="page"[^>]*>\s*([^<]*?)\s*</g)].map(match => match[1])).toEqual(['Overview']);
});

test('No future divisions', () => {
  for (const built of [attention, bare, broken]) for (const page of pages(built.site)) {
    const header = /<header[\s\S]*?<\/header>/.exec(read(built.site, page))![0];
    expect(header, page).not.toMatch(/>\s*(?:Products|Processes)\s*</);
  }
});

// catalogue-site "Workbench module": State badge is inert.
test('State badge is inert', () => {
  for (const built of [attention, six, bare]) {
    for (const [badge] of home(built).matchAll(/<svg [^>]*class="state-badge"[\s\S]*?<\/svg>/g)) {
      expect(badge).not.toMatch(/<(?:script|foreignObject|style)\b/i);
      expect(badge).not.toMatch(/\s(?:on[a-z]+|style)=/i);
      expect(badge).not.toMatch(/href|url\(/i);
    }
  }
});
