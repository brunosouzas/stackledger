/** Build-output tests of the site (catalogue-site task 3.4): every catalogue-site and site-security
 * scenario that can be checked on the built files, and the site scenarios of licence-reports (task 3.1). Build first with npm run build; the sites are
 * built once per fixture in beforeAll (in parallel child processes) and then only read.
 * Fixtures are fictitious; hidden values are distinctive so that any leak shows.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { join } from 'node:path';
import { component, licence, line, set, settings } from '../unit/helpers.js';
import { yaml } from './mcp-helpers.js';
import { root } from './helpers.js';
import { buildSites, cleanup, pages, read, tree, type Built } from './site-helpers.js';
import { siteIcons } from '../../src/site/ui-icons.js';
import { stateBadge, STATES } from '../../src/site/home.js';

const POLICY = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
const DEFAULT_HIDDEN = { cycle: 'one-off', cost: 98765, currency: 'QZX', renewsOn: '2031-07-19', seats: 97531, paidBy: 'PAYER-OMEGA', vaultItem: 'VAULT-SIGMA', note: 'ZETA-NOTE' };
const OTHER_HIDDEN = { cycle: 'monthly', cost: 12, currency: 'EUR', renewsOn: '2027-06-10', seats: 2, paidBy: 'PAYER-B', vaultItem: 'VAULT-B', note: 'NOTE-B' };

const depends = (document: unknown, refs: string[]) => set(document, 'spec.dependsOn', refs);
const stops = (name: string, names: string[]) => set(line(name), 'spec.stops', names.map(item => `component:${item}`));
const settingsFile = (spec: unknown) => yaml(settings('settings', spec));

function licenceWith(name: string, fields: Record<string, unknown>): unknown {
  let document: unknown = licence(name);
  for (const [field, value] of Object.entries(fields)) document = set(document, `spec.licence.${field}`, value);
  return document;
}

/** The main fixture: editor -> forge -> vault, forge -> orders-db, lines ship, design and old. */
function mainCatalogue(hidden: Record<string, unknown>): Record<string, string> {
  return {
    'catalogue.yaml': yaml(
      depends(set(component('editor'), 'metadata.title', 'Northwind Editor'), ['resource:licence-editor', 'component:forge']),
      depends(component('forge'), ['component:vault', 'resource:orders-db']),
      component('vault'), component('slack'), component('linear'), component('figma'),
      { apiVersion: 'backstage.io/v1alpha1', kind: 'Resource', metadata: { name: 'orders-db' }, spec: { type: 'database', owner: 'user:alex' } },
      licenceWith('licence-editor', hidden),
      stops('ship', ['linear', 'editor', 'slack']),
      set(stops('design', ['figma', 'editor', 'slack']), 'spec.color', '#0098D4'),
      // "old" keeps one served stop: ghost does not exist (an error), so the line is not drawn.
      set(stops('old', ['editor', 'ghost']), 'spec.color', '#00782A'),
    ),
    'stackledger.yaml': settingsFile({ site: { title: 'Northwind software', colors: { accent: '#E4002B' } } }),
  };
}

function customHidden(vendor: string, status: string): Record<string, string> {
  const lifecycle = (name: string) => set(component(name), 'spec.lifecycle', 'production');
  return {
    'catalogue.yaml': yaml(depends(lifecycle('editor'), ['resource:licence-editor']), lifecycle('forge'),
      licenceWith('licence-editor', { vendor, status }), stops('ship', ['editor', 'forge'])),
    'stackledger.yaml': settingsFile({ views: { staff: { hide: ['vendor', 'status'] } } }),
  };
}

const brokenCatalogue = {
  'catalogue.yaml': yaml(depends(component('editor'), ['resource:licence-editor']), component('forge'), licenceWith('licence-editor', DEFAULT_HIDDEN)),
  // Valid home links next to the colour error: the error drops them too (Broken settings, no links).
  'stackledger.yaml': settingsFile({ site: { title: 'Northwind software', colors: { primary: 'red', accent: '#E4002B' },
    home: { links: [{ title: 'Articles', url: 'https://example.org/articles/', icon: 'github' }] } } }),
};

const hostileComponent = '<img src=x onerror=alert(1)>';
const hostileLine = '</script><script>alert(1)</script>';
// catalogue-site, Home link icons, "Hostile icon title": a title that closes the attribute and opens a script.
const HOSTILE_ICON = '"><script>alert(1)</script>';
const hostileCatalogue = {
  'catalogue.yaml': yaml(set(component('editor'), 'metadata.title', hostileComponent), component('forge'),
    set(stops('ship', ['editor', 'forge']), 'metadata.title', hostileLine)),
  'stackledger.yaml': settingsFile({ site: { home: { links: [{ title: HOSTILE_ICON, url: 'https://github.example.com/hostile/', icon: 'github' }] } } }),
};

// catalogue-site, Home page and Home links: the example with home text and links, and a catalogue with nothing in it.
const HOSTILE_LINK = '<script>alert(1)</script>';
// The fictitious example with home text and links added to its Settings (spec.site.home).
const HOME_SETTINGS = `  site:
    home:
      text: Northwind tools
      links:
        - { title: Articles, url: "https://example.org/articles/", description: What I write }
        - { title: Team wiki, url: "http://wiki.example.org/" }
        - { title: "${HOSTILE_LINK}", url: "https://example.org/?a=1&b=2" }
`;
// catalogue-site "Home links" and "Home link icons": icon links (github twice, stackledger) around one
// text link; the description of an icon link is not shown.
const ICON_SETTINGS = `  site:
    home:
      links:
        - { title: Source, url: "https://github.example.com/northwind/", icon: github, description: Our code }
        - { title: Blog, url: "https://blog.example.com/", description: Posts }
        - { title: Catalogue, url: "https://catalogue.example.com/", icon: stackledger }
        - { title: Mirror, url: "https://github.example.com/mirror/", icon: github }
        - { title: Bruno Souza, url: "https://www.example.com/", icon: brunosouzas }
`;
// catalogue-site "Only icon links" and "Each icon link holds only its own icon": every link has an icon.
const ICON_ONLY_SETTINGS = `  site:
    home:
      links:
        - { title: Site, url: "https://www.example.com/", icon: website }
        - { title: Source, url: "https://github.example.com/northwind/", icon: github }
        - { title: Catalogue, url: "https://catalogue.example.com/", icon: stackledger }
`;
const CITY_SETTINGS = '  map:\n    backdrop: london\n';
const emptyCatalogue = { 'stackledger.yaml': settingsFile({}) };

// site-security "No icon from catalogue text": catalogue text shaped like an inline SVG.
const HOSTILE_SVG = '<svg onload=alert(1)>';
const svgCatalogue = {
  'catalogue.yaml': yaml(set(component('editor'), 'metadata.title', HOSTILE_SVG), component('forge'), set(stops('ship', ['editor', 'forge']), 'metadata.title', HOSTILE_SVG)),
  'stackledger.yaml': settingsFile({ site: { title: HOSTILE_SVG } }),
};

// catalogue-site "Diagram box titles": a title of spaces is valid in the catalogue.
const blankCatalogue = { 'catalogue.yaml': yaml(set(depends(component('forge'), ['component:vault']), 'metadata.title', ' '), component('vault'), depends(component('editor'), ['component:forge'])) };

let main: Built, withStaffSettings: Built, other: Built, customA: Built, customB: Built, broken: Built, hostile: Built, example: Built, linked: Built, empty: Built, blank: Built, iconed: Built, svgHostile: Built, city: Built, iconOnly: Built;

beforeAll(async () => {
  const exampleFiles = Object.fromEntries(['catalog-info.yaml', 'stackledger.yaml'].map(file => [file, read(join(root, 'examples/northwind'), file)]));
  // The example's Settings is `spec: {}`; the cases below put their settings under it.
  const withSpec = (extra: string) => exampleFiles['stackledger.yaml']!.replace('spec: {}\n', `spec:\n${extra}`);
  [main, withStaffSettings, other, customA, customB, broken, hostile, example, linked, empty, blank, iconed, svgHostile, city, iconOnly] = await Promise.all([
    buildSites(mainCatalogue(DEFAULT_HIDDEN), '2027-06-01'),
    // The same catalogue with the two deprecated settings: they must change nothing in the site.
    buildSites({ ...mainCatalogue(DEFAULT_HIDDEN), 'stackledger.yaml': settingsFile({ site: { title: 'Northwind software', colors: { accent: '#E4002B' } },
      sites: ['full', 'staff'], views: { staff: { hide: ['cost', 'note'] } } }) }, '2027-06-01'),
    buildSites(mainCatalogue(OTHER_HIDDEN), '2031-01-01'),
    buildSites(customHidden('Northwind Studio', 'to-confirm'), '2027-06-01'),
    buildSites(customHidden('Zeta Supplies', 'expired'), '2027-06-01'),
    buildSites(brokenCatalogue),
    buildSites(hostileCatalogue),
    buildSites(exampleFiles),
    buildSites({ ...exampleFiles, 'stackledger.yaml': withSpec(HOME_SETTINGS) }),
    buildSites(emptyCatalogue),
    buildSites(blankCatalogue),
    buildSites({ ...exampleFiles, 'stackledger.yaml': withSpec(ICON_SETTINGS) }),
    buildSites(svgCatalogue),
    buildSites({ ...exampleFiles, 'stackledger.yaml': withSpec(HOME_SETTINGS + CITY_SETTINGS) }),
    buildSites({ ...exampleFiles, 'stackledger.yaml': withSpec(ICON_ONLY_SETTINGS) }),
  ]);
}, 180_000);

// Removing fourteen built sites can take more than the default 10 s while other test files run.
afterAll(cleanup, 60_000);

// A tag's attributes may hold < and > inside quotes (Astro escapes only " and & in a quoted value, as
// HTML allows), so a quoted value is read whole, as a browser does.
const tagsOf = (html: string) => [...html.matchAll(/<([A-Za-z][A-Za-z0-9:-]*)((?:\s(?:"[^"]*"|'[^']*'|[^<>"'])*?)?)\/?>/g)].map(match => ({ name: match[1]!.toLowerCase(), attrs: match[2] ?? '' }));
const attrsOf = (text: string) => [...text.matchAll(/([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)].map(match => ({ name: match[1]!.toLowerCase(), value: match[2] ?? match[3] ?? match[4] ?? '' }));
const decode = (value: string) => value.replaceAll('&#39;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&');
/** The start of a site URL on `page`, as a regex source: '/' on the not-found page (site-security, Not-found page
 * URLs), '../' per folder level on every other page. */
const rootIn = (page: string) => (page === '404.html' ? '\\/' : '(?:\\.\\.\\/)*');
const wordmark = (page: string, title: string) => new RegExp(`<a class="wordmark" href="[^"]*"><img class="themed-light" src="${rootIn(page)}signature-light\\.svg" alt="" width="28" height="28"><img class="themed-dark" src="${rootIn(page)}signature-dark\\.svg" alt="" width="28" height="28">${title}<\\/a>`);

// catalogue-site

test('Item pages', () => {
  for (const site of [main.site]) {
    for (const page of ['software/editor/index.html', 'software/forge/index.html', 'licences/licence-editor/index.html']) expect(pages(site)).toContain(page);
  }
  expect(pages(main.site)).not.toContain('licences/orders-db/index.html');
});

test('No journeys', () => {
  for (const site of [broken.site]) {
    expect(read(site, 'map/index.html')).toContain('No journeys yet');
    expect(read(site, 'journeys/index.html')).toContain('There are no journeys yet.');
  }
});

test('Site title', () => {
  for (const site of [main.site]) {
    for (const page of pages(site)) {
      const html = read(site, page);
      // The home's title is the site title alone (catalogue-site, Home page chrome).
      expect(html, page).toMatch(page === 'index.html' ? /<title>Northwind software<\/title>/ : /<title>[^<]* \| Northwind software<\/title>/);
      expect(html, page).toMatch(wordmark(page, 'Northwind software'));
    }
  }
});

test('View in the footer', () => {
  // The footer says the stackledger version and no view name (catalogue-site, Layout).
  for (const page of pages(main.site)) {
    const footer = /<footer[\s\S]*<\/footer>/.exec(read(main.site, page))![0];
    expect(footer, page).toMatch(/stackledger \d+\.\d+\.\d+/);
    expect(footer, page).not.toMatch(/\b(full|staff) view\b/);
  }
});

// catalogue-site "Parent brand endorsement".
test('Footer endorsement', () => {
  for (const site of [main.site]) {
    for (const page of pages(site)) {
      const footer = /<footer[\s\S]*<\/footer>/.exec(read(site, page))![0];
      const depth = rootIn(page);
      expect(footer, page).toMatch(new RegExp(`<p class="container">stackledger \\d+\\.\\d+\\.\\d+ · <span class="endorsement">`
        + `<img class="symbol-mark themed-light" src="${depth}symbol-light\\.svg" alt="" width="16" height="16">`
        + `<img class="symbol-mark themed-dark" src="${depth}symbol-dark\\.svg" alt="" width="16" height="16"> by Bruno Souza</span>`));
      // No link holds the symbols or the words.
      for (const anchor of footer.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/g)) expect(anchor[1], page).not.toMatch(/symbol-|Bruno Souza/);
    }
  }
});

test('No SVG of the sites holds a style', () => {
  for (const site of [iconed.site]) {
    const svgs = [...tree(site)].filter(([file]) => file.endsWith('.svg'));
    expect(svgs.map(([file]) => file)).toEqual(expect.arrayContaining(['symbol-light.svg', 'symbol-dark.svg', 'signature-light.svg', 'signature-dark.svg', 'part-light.svg', 'part-dark.svg', 'favicon.svg', 'link-icons/github-light.svg']));
    for (const [file, content] of svgs) expect(content, file).not.toMatch(/<style\b/i);
  }
});

// catalogue-site "Family mark": the templates write img elements only for these files.
test('No other images', () => {
  const allowed = (page: string) => new RegExp(`^${rootIn(page)}(?:signature-(?:light|dark)\\.svg|part-(?:light|dark)\\.svg|symbol-light\\.svg|symbol-dark\\.svg|link-icons\\/[a-z]+-(?:light|dark)\\.svg)$`);
  for (const site of [iconed.site]) {
    let icons = 0;
    for (const page of pages(site)) {
      for (const tag of tagsOf(read(site, page)).filter(tag => tag.name === 'img')) {
        const src = attrsOf(tag.attrs).find(attr => attr.name === 'src')!.value;
        expect(src, page).toMatch(allowed(page));
        if (src.includes('link-icons/')) { icons++; expect(page).toBe('index.html'); }
        if (/part-(?:light|dark)\.svg$/.test(src)) expect(page).toBe('index.html');
      }
    }
    // Two img (light and dark) per icon link: Source, Catalogue, Mirror and Bruno Souza.
    expect(icons).toBe(2 * 4);
  }
});

/** A custom property of the light theme (top-level :root rules, last wins) and of the chosen dark theme. */
function themeVar(site: string, name: string): { light: string | undefined; dark: string | undefined } {
  const css = [...tree(site)].filter(([file]) => file.endsWith('.css')).map(([, text]) => text).join('\n');
  let light: string | undefined, dark: string | undefined, depth = 0, selector = '';
  for (const match of css.matchAll(/([^{}]*)([{}])/g)) {
    if (match[2] === '{') {
      if (depth === 0) selector = match[1]!.trim();
      depth++;
      continue;
    }
    if (depth === 1) {
      const value = new RegExp(`${name}:\\s*([^;}]+)`).exec(match[1]!)?.[1]?.trim().toLowerCase();
      if (value && selector === ':root') light = value;
      if (value && /^:root\[data-theme=("?)dark\1\]$/.test(selector)) dark = value;
    }
    depth--;
  }
  return { light, dark };
}
const accents = (site: string) => themeVar(site, '--color-accent');
const DEFAULT_ACCENTS = { light: 'var(--ds-brand-light-stackledger-accent)', dark: 'var(--ds-brand-dark-stackledger-accent)' };
/** A theme's value of a custom property with every var() resolved through the site's :root rules (the
 * design system's variables are all top-level :root values). */
function resolved(site: string, name: string, theme: 'light' | 'dark'): string | undefined {
  let value = themeVar(site, name)[theme] ?? themeVar(site, name).light;
  for (let depth = 0; value?.startsWith('var(') && depth < 10; depth++) value = themeVar(site, /^var\((--[\w-]+)\)$/.exec(value)![1]!).light;
  return value;
}
/** The value of a custom property under prefers-color-scheme: dark when the reader made no choice. */
function systemDark(site: string, name: string): string | undefined {
  const css = [...tree(site)].filter(([file]) => file.endsWith('.css')).map(([, text]) => text).join('\n');
  const block = /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*:root:not\(\[data-theme=("?)light\1\]\)\s*\{([^}]*)\}/.exec(css)?.[2];
  return block === undefined ? undefined : new RegExp(`${name}:\\s*([^;}]+)`).exec(block)?.[1]?.trim().toLowerCase();
}

test('Accent override', () => {
  expect(accents(main.site)).toEqual({ light: '#e4002b', dark: DEFAULT_ACCENTS.dark });
});

// catalogue-site "No Astroplate base": Colour override still written (the bundle's last rule, after site.css).
test('Colour override still written', () => {
  const css = [...tree(main.site)].filter(([file]) => file.endsWith('.css') && !file.endsWith('fonts.css')).map(([, text]) => text);
  expect(css).toHaveLength(1);
  const rules = [...css[0]!.matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  expect(rules.at(-1)![2]).toMatch(/--color-accent:\s*#e4002b/i);
  expect(css[0]!.indexOf('.home-grid')).toBeLessThan(css[0]!.lastIndexOf('#e4002b'));
  const links = [...read(main.site, 'index.html').matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(match => match[1]);
  expect(links.filter(link => !link!.endsWith('fonts.css'))).toHaveLength(1);
});

// catalogue-site "Override keeps the dark accent".
test('Override keeps the dark accent', () => {
  for (const site of [main.site]) {
    expect(resolved(site, '--color-accent', 'light')).toBe('#e4002b');
    expect(resolved(site, '--color-accent', 'dark')).toBe('#5b7bff');
  }
});

test('Broken settings', () => {
  for (const site of [broken.site]) {
    expect(accents(site)).toEqual(DEFAULT_ACCENTS);
    expect(read(site, 'map/index.html')).toContain('<title>Map | stackledger</title>');
    expect(read(site, 'map/index.html')).not.toContain('Northwind software');
  }
});

// catalogue-site "Site tokens from the design system".
test('Palette from the design system', () => {
  for (const site of [example.site]) {
    expect(themeVar(site, '--ds-site-light-body').light).toBe('#f6f3ec');
    expect(themeVar(site, '--ds-site-dark-body').light).toBe('#121110');
    expect(themeVar(site, '--color-body')).toEqual({ light: 'var(--ds-site-light-body)', dark: 'var(--ds-site-dark-body)' });
  }
});

test("Accent stays stackledger's", () => {
  for (const site of [example.site]) {
    expect(accents(site)).toEqual(DEFAULT_ACCENTS);
    expect(systemDark(site, '--color-accent')).toBe(DEFAULT_ACCENTS.dark);
    expect([resolved(site, '--color-accent', 'light'), resolved(site, '--color-accent', 'dark')]).toEqual(['#0019a8', '#5b7bff']);
  }
});

// catalogue-site "Family mark": the header shows the mark before a custom title.
test('Header mark with a custom title', () => {
  for (const site of [main.site]) {
    for (const page of ['index.html', 'map/index.html', 'software/editor/index.html']) {
      const html = read(site, page);
      expect(html, page).toMatch(/<a class="wordmark" href="[^"]*"><img class="themed-light" src="(?:\.\.\/)*signature-light\.svg" alt="" width="28" height="28"><img class="themed-dark" src="(?:\.\.\/)*signature-dark\.svg" alt="" width="28" height="28">Northwind software<\/a>/);
      // The two header Signatures and the two footer symbols; the home adds its two Parts (Home page content).
      expect([...html.matchAll(/<img\b/g)], page).toHaveLength(page === 'index.html' ? 6 : 4);
    }
  }
});

// catalogue-site "Diagram box titles": the build succeeds and every neighbourhood diagram shows the reference.
test('Blank title', () => {
  for (const site of [blank.site]) {
    for (const page of ['software/forge/index.html', 'software/vault/index.html', 'software/editor/index.html']) {
      const html = read(site, page);
      const box = /<g data-ref="component:forge">[\s\S]*?<\/g>/.exec(html)![0];
      expect(box, page).toContain('>component:forge</text>');
    }
  }
});

test('Journeys', () => {
  const html = read(main.site, 'software/editor/index.html');
  expect(html).toContain('href="../../journeys/design/"');
  expect(html).toContain('href="../../journeys/ship/"');
});

test('Line with one served stop', () => {
  for (const site of [main.site]) {
    const html = read(site, 'software/editor/index.html');
    expect(html).toContain('<span>old</span>');
    expect(html).not.toContain('journeys/old/');
    expect(pages(site)).not.toContain('journeys/old/index.html');
  }
});

test('Every licence field', () => {
  // catalogue-site, Licence page content: the site shows every field, the default-hidden ones too.
  const html = read(main.site, 'licences/licence-editor/index.html');
  for (const label of ['Vendor', 'Status', 'Cost', 'Currency', 'Cycle', 'Renews on', 'Paid by', 'Seats', 'Vault item', 'Note']) expect(html).toContain(`<dt>${label}</dt>`);
  expect(html).toContain('<dt>Cost</dt><dd>98765</dd>');
  for (const value of Object.values(DEFAULT_HIDDEN)) expect(html).toContain(String(value));
});

test('Indirect dependant', () => {
  const html = read(main.site, 'software/vault/index.html');
  expect(html).toContain('<td><a href="../../software/forge/">forge</a></td><td>1</td>');
  expect(html).toContain('<td><a href="../../software/editor/">Northwind Editor</a></td><td>2</td>');
});

test('Interchange on a strip', () => {
  const html = read(main.site, 'journeys/ship/index.html');
  // The strip shows slack's stop with the design badge, which links to the design journey.
  expect(html).toMatch(/<g data-ref="component:slack" data-line="line:ship line:design">/);
  expect(html).toMatch(/<g data-ref="line:design" data-line="line:design"><title>design<\/title>/);
  const list = /<ol class="stop-list">([\s\S]*?)<\/ol>/.exec(html)![1]!;
  expect(list).toContain('<a href="../../software/slack/">slack</a>');
  expect(list).toContain('<a href="../../journeys/design/">design</a>');
});

test('Diagram alternative', () => {
  const html = read(main.site, 'software/forge/index.html');
  expect(html).toMatch(/<div class="diagram[^"]* themed-light"><svg [^>]*role="img"/);
  const dependencies = /<ul class="plain-list" data-dependencies>([\s\S]*?)<\/ul>/.exec(html)![1]!;
  expect(dependencies).toContain('<span>orders-db</span>');
  expect(dependencies).toContain('<a href="../../software/vault/">vault</a>');
  const dependants = /<ul class="plain-list" data-dependants>([\s\S]*?)<\/ul>/.exec(html)![1]!;
  expect(dependants).toContain('<a href="../../software/editor/">Northwind Editor</a>');
});

test('Without JavaScript (table present)', () => {
  const html = read(example.site, 'software/index.html');
  const rows = /<tbody>([\s\S]*?)<\/tbody>/.exec(html)![1]!.match(/<tr role="row">/g) ?? [];
  expect(rows).toHaveLength(17 + 14);
  expect(html).not.toMatch(/<tr[^>]*hidden/);
  expect(html).toMatch(/data-list-tools hidden/);
});

test('Map page legends in HTML, not in the map', () => {
  for (const site of [example.site]) {
    const html = read(site, 'map/index.html');
    const svg = /<div class="map-canvas themed-light">([\s\S]*?)<\/div>/.exec(html)![1]!;
    for (const chrome of ['Lines (journeys)', '>Symbols<', 'stackledger · ']) expect(svg).not.toContain(chrome);
    expect(svg).toContain('data-ref="component:slack"');
    // The line chips are the legend, shown without JavaScript too; the symbols are listed under them.
    expect(html).toMatch(/<div class="map-lines" data-map-lines>/);
    const symbols = /<ul class="map-symbols">([\s\S]*?)<\/ul>/.exec(html)![1]!;
    for (const label of ['Interchange', 'Licence', 'Licence to buy']) expect(symbols).toContain(label);
    expect(symbols.includes('Renewal within 30 days')).toBe(site === example.site);
  }
});

test('Owners by name', () => {
  for (const site of [example.site]) {
    expect(read(site, 'software/slack/index.html')).toContain('<dt>Owner</dt><dd>Northwind team</dd>');
    expect(read(site, 'licences/licence-slack/index.html')).toContain('<dt>Owner</dt><dd>Northwind team</dd>');
    const list = read(site, 'software/index.html');
    expect(list).toContain('<td role="cell" data-label="Owner" data-column="owner">Northwind team</td>');
    expect(list).toContain('<option value="Northwind team">Northwind team</option>');
    expect(list).not.toContain('group:northwind');
  }
  // Without an owner document, the reference itself is shown.
  expect(read(main.site, 'software/editor/index.html')).toContain('<dt>Owner</dt><dd>user:alex</dd>');
});

test('Reports at the root', () => {
  // catalogue-site, Site pages / "Reports at the root": the Reports page and the calendar, and nothing under full/ or staff/.
  for (const built of [main, example]) {
    expect(pages(built.site)).toContain('reports/index.html');
    expect(tree(built.site).has('renewals.ics')).toBe(true);
    for (const file of tree(built.site).keys()) expect(file, file).not.toMatch(/^(full|staff)\//);
  }
});

// catalogue-site "Not-found page": 404.html at the root in the shared layout, with no tab marked and no sub-navigation.
test('Page written', () => {
  for (const site of [example.site, main.site]) expect(pages(site)).toContain('404.html');
  const html = read(example.site, '404.html');
  expect(html).toContain('<title>Page not found | stackledger</title>');
  expect(homeMain(html)).toMatch(/<h1>Page not found<\/h1>/);
  expect(homeMain(html)).toContain('<a href="/">Go to the home page</a>');
  expect(html).not.toContain('aria-current');
  expect(html).not.toContain('class="sub-nav');
  expect(read(main.site, '404.html')).toContain('<title>Page not found | Northwind software</title>');
});

// site-security "Not-found page URLs": every URL attribute of 404.html starts with one / or with #.
test('Root-absolute in the not-found page', () => {
  const urls = tagsOf(read(example.site, '404.html')).flatMap(tag => attrsOf(tag.attrs)).filter(attr => ['href', 'src', 'srcset', 'action', 'formaction', 'poster', 'data', 'xlink:href'].includes(attr.name));
  expect(urls.length).toBeGreaterThan(5);
  for (const url of urls) expect(decode(url.value), url.name).toMatch(/^(?:\/(?![\/\\])|#)/);
});

const REPORTS_LINK = /<a class="sub-link" href="(?:\.\.\/)*reports\/"[^>]*>\s*Reports\s*<\/a>/;
const subNav = (html: string) => /<nav class="sub-nav[^"]*" aria-label="Software">[\s\S]*?<\/nav>/.exec(html)?.[0] ?? '';

test('Reports link', () => {
  // The home has no sub-navigation (Home page chrome); its Software card links Reports in full only.
  // The not-found page belongs to no division (Not-found page): no sub-navigation either.
  for (const page of pages(main.site).filter(page => !['index.html', '404.html'].includes(page))) expect(subNav(read(main.site, page)), page).toMatch(REPORTS_LINK);
  // Relative from a nested page too.
  expect(subNav(read(main.site, 'software/editor/index.html'))).toMatch(/href="\.\.\/\.\.\/reports\/"/);
});

const homeMain = (html: string) => /<main[\s\S]*<\/main>/.exec(html)![0];

test('Map at /map/', () => {
  for (const site of [example.site]) {
    expect(read(site, 'map/index.html')).toContain('data-ref="component:slack"');
    const home = read(site, 'index.html');
    expect(home).not.toContain('map-canvas');
    for (const page of pages(site)) {
      const html = read(site, page);
      for (const [, target] of html.matchAll(/<a [^>]*href="([^"]*)"[^>]*>\s*Map\s*<\/a>/g)) {
        // Every "Map" link to the software map targets map/ (the Skills division has its own skill-map/).
        if (!target!.endsWith('skill-map/')) expect(target, page).toMatch(/(?:^|\/)map\/$/);
      }
    }
  }
});

test('Default title', () => {
  for (const site of [example.site, broken.site]) {
    for (const page of pages(site)) {
      const html = read(site, page);
      expect(html, page).toMatch(page === 'index.html' ? /<title>stackledger<\/title>/ : /<title>[^<]* \| stackledger<\/title>/);
      expect(html, page).toMatch(wordmark(page, 'stackledger'));
    }
  }
});

test('Home chrome', () => {
  for (const site of [main.site, example.site]) {
    const html = read(site, 'index.html');
    expect(html).not.toContain('class="sub-nav');
    const header = /<header[\s\S]*?<\/header>/.exec(html)![0];
    // catalogue-site "Home page chrome": the Overview tab is the only one marked.
    expect([...header.matchAll(/<a [^>]*aria-current="page"[^>]*>\s*([^<]*?)\s*</g)].map(match => match[1])).toEqual(['Overview']);
  }
  expect(read(main.site, 'index.html')).toContain('<title>Northwind software</title>');
});

// catalogue-site "Workbench module": Module without a state, the links module.
test('Links module without a state', () => {
  const module = /<article class="module[^"]*" data-module="links"[\s\S]*?<\/article>/.exec(read(linked.site, 'index.html'))![0];
  expect(module).toContain('<h2>Where else?</h2>');
  expect(module).not.toContain('state-badge');
  expect(module).not.toContain('module-state');
});

test('Home text', () => {
  const html = homeMain(read(linked.site, 'index.html'));
  expect(html).toContain('Northwind tools');
  expect(html).not.toContain('Your software and skills, mapped.');
  expect(homeMain(read(example.site, 'index.html'))).toContain('Your software and skills, mapped.');
});

test('Empty catalogue', () => {
  for (const site of [empty.site]) {
    const html = homeMain(read(site, 'index.html'));
    expect(html).toMatch(/0 components, 0 licences and 0 journeys\./);
  }
});

test('Two links', () => {
  for (const site of [linked.site]) {
    const html = homeMain(read(site, 'index.html'));
    expect(html).toContain('<h2>Where else?</h2>');
    // Each anchor shows only its title; the new-tab note after it is visually hidden (External links in a new tab).
    const anchors = [...html.matchAll(/<a href="(https?:[^"]*)"([^>]*)>([^<]*)<span class="visually-hidden"> \(opens in a new tab\)<\/span><\/a>/g)].map(match => ({ href: decode(match[1]!), attrs: match[2]!, text: match[3]! }));
    expect(anchors.map(anchor => anchor.href)).toEqual(['https://example.org/articles/', 'http://wiki.example.org/', 'https://example.org/?a=1&b=2']);
    expect(anchors.map(anchor => anchor.text).slice(0, 2)).toEqual(['Articles', 'Team wiki']);
    for (const anchor of anchors) expect(anchor.attrs).toBe(' target="_blank" rel="noopener noreferrer"');
    expect(html.indexOf('What I write')).toBeGreaterThan(html.indexOf('>Articles<'));
    expect(html.indexOf('What I write')).toBeLessThan(html.indexOf('>Team wiki<'));
  }
  expect(homeMain(read(example.site, 'index.html'))).not.toContain('<h2>Where else?</h2>');
});

// catalogue-site "Home page content": the head holds the Part, then the title and the text; no banner.
test('Home head with the Part', () => {
  for (const site of [example.site, linked.site]) {
    const head = /<div class="home-head">([\s\S]*?)<\/div>\s*<div class="home-grid">/.exec(read(site, 'index.html'))![1]!;
    expect(head).toMatch(/^\s*<img class="themed-light" src="part-light\.svg" alt="" width="48" height="48"><img class="themed-dark" src="part-dark\.svg" alt="" width="48" height="48"><div><h1>[^<]+<\/h1><p class="lead">[^<]+<\/p><\/div>\s*$/);
    expect(existsSync(join(site, 'home-banner.svg'))).toBe(false);
  }
});

/** Decode the character references Astro writes in attribute values. */
const decodeAll = (value: string) => value.replaceAll('&quot;', '"').replaceAll('&#34;', '"').replaceAll('&#39;', "'")
  .replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');

interface IconAnchor { attrs: Record<string, string>; text: string; images: Record<string, string>[] }

/** The anchors of a home's icon row (ul.home-icon-links), in order; undefined without a row. */
function iconRow(html: string): IconAnchor[] | undefined {
  const row = /<ul class="home-icon-links" role="list">([\s\S]*?)<\/ul>/.exec(homeMain(html))?.[1];
  if (row === undefined) return undefined;
  const attributes = (text: string) => Object.fromEntries(attrsOf(text).map(attr => [attr.name, decodeAll(attr.value)]));
  return [...row.matchAll(/<a\b((?:"[^"]*"|[^>"])*)>([\s\S]*?)<\/a>/g)].map(match => ({
    attrs: attributes(match[1]!),
    text: match[2]!.replace(/<[^>]*>/g, ''),
    images: tagsOf(match[2]!).filter(tag => tag.name === 'img').map(tag => attributes(tag.attrs)),
  }));
}

// catalogue-site, External links in a new tab: the end of a new-tab link's accessible name, in an icon
// link's aria-label or as visually hidden text after a text link's title.
const NEW_TAB = ' (opens in a new tab)';
const NEW_TAB_NOTE = `<span class="visually-hidden">${NEW_TAB}</span>`;
const newTab = (title: string) => `${title}${NEW_TAB}`;

/** The two img of an icon link: light then dark, decorative, 32 x 32. */
const iconImages = (icon: string) => (['light', 'dark'] as const).map(surface =>
  ({ class: `themed-${surface}`, src: `link-icons/${icon}-${surface}.svg`, alt: '', width: '32', height: '32' }));

test('Icon row before text links', () => {
  for (const site of [iconed.site]) {
    const html = homeMain(read(site, 'index.html'));
    const heading = html.indexOf('<h2>Where else?</h2>');
    expect(heading).toBeGreaterThan(-1);
    expect(html.indexOf('<ul class="home-icon-links"')).toBeGreaterThan(heading);
    expect(html.indexOf('<ul class="home-external">')).toBeGreaterThan(html.indexOf('<ul class="home-icon-links"'));
    expect(iconRow(html)!.map(anchor => anchor.attrs['aria-label'])).toEqual(['Source', 'Catalogue', 'Mirror', 'Bruno Souza'].map(newTab));
    const list = /<ul class="home-external">([\s\S]*?)<\/ul>/.exec(html)![1]!;
    expect([...list.matchAll(/<a\b[^>]*>([^<]*)<span/g)].map(match => match[1])).toEqual(['Blog']);
    expect(list).toMatch(/>Blog<span class="visually-hidden"> \(opens in a new tab\)<\/span><\/a>\s*<span class="muted"> · Posts<\/span>/);
    // Every anchor of both groups: its link's url, opened in a new tab with rel="noopener noreferrer".
    const anchors = [...html.matchAll(/<a\b([^>]*)>/g)].map(match => Object.fromEntries(attrsOf(match[1]!).map(attr => [attr.name, decodeAll(attr.value)])))
      .filter(attrs => /^https?:/.test(attrs.href ?? ''));
    expect(anchors.map(attrs => attrs.href)).toEqual(['https://github.example.com/northwind/', 'https://catalogue.example.com/', 'https://github.example.com/mirror/', 'https://www.example.com/', 'https://blog.example.com/']);
    for (const attrs of anchors) { expect(attrs.rel).toBe('noopener noreferrer'); expect(attrs.target).toBe('_blank'); }
  }
});

test('Only icon links', () => {
  for (const site of [iconOnly.site]) {
    const html = homeMain(read(site, 'index.html'));
    expect(html).toContain('<h2>Where else?</h2>');
    expect(iconRow(html)!.map(anchor => anchor.attrs['aria-label'])).toEqual(['Site', 'Source', 'Catalogue'].map(newTab));
    expect(html).not.toContain('home-external');
  }
  // And a home with text links only has no row.
  for (const site of [linked.site]) expect(homeMain(read(site, 'index.html'))).not.toContain('home-icon-links');
});

test('Link with an icon', () => {
  for (const site of [iconed.site]) {
    const html = read(site, 'index.html');
    const source = iconRow(html)!.find(anchor => anchor.attrs['aria-label'] === newTab('Source'))!;
    expect(source.attrs).toEqual({ href: 'https://github.example.com/northwind/', target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Source (opens in a new tab)' });
    expect(source.text.trim()).toBe('');
    expect(source.images).toEqual(iconImages('github'));
    expect(html).not.toContain('Our code');
    const blog = /<a href="https:\/\/blog\.example\.com\/" target="_blank" rel="noopener noreferrer">([\s\S]*?)<\/a>/.exec(homeMain(html))![1]!;
    expect(blog).toBe(`Blog${NEW_TAB_NOTE}`);
    for (const file of ['github-light.svg', 'github-dark.svg']) expect(existsSync(join(site, 'link-icons', file))).toBe(true);
  }
});

test('Each icon link holds only its own icon', () => {
  const icons: Record<string, string> = { Site: 'website', Source: 'github', Catalogue: 'stackledger', Mirror: 'github', 'Bruno Souza': 'brunosouzas' };
  for (const site of [iconed.site, iconOnly.site]) {
    const row = iconRow(read(site, 'index.html'))!;
    expect(row.length).toBeGreaterThan(0);
    for (const anchor of row) expect(anchor.images, anchor.attrs['aria-label']).toEqual(iconImages(icons[anchor.attrs['aria-label']!.replace(NEW_TAB, '')]!));
  }
});

test('Same icon twice', () => {
  for (const site of [iconed.site]) {
    const github = iconRow(read(site, 'index.html'))!.filter(anchor => anchor.images.some(image => image.src!.includes('github')));
    expect(github.map(anchor => [anchor.attrs.href, anchor.attrs['aria-label'], anchor.attrs.title])).toEqual([
      ['https://github.example.com/northwind/', newTab('Source'), undefined],
      ['https://github.example.com/mirror/', newTab('Mirror'), undefined],
    ]);
    for (const anchor of github) expect(anchor.images).toEqual(iconImages('github'));
  }
});

test('Link with the stackledger icon', () => {
  for (const site of [iconed.site]) {
    const catalogue = iconRow(read(site, 'index.html'))!.find(anchor => anchor.attrs.href === 'https://catalogue.example.com/')!;
    expect([catalogue.attrs['aria-label'], catalogue.attrs.title]).toEqual([newTab('Catalogue'), undefined]);
    expect(catalogue.images).toEqual(iconImages('stackledger'));
    for (const file of ['stackledger-light.svg', 'stackledger-dark.svg']) expect(existsSync(join(site, 'link-icons', file))).toBe(true);
  }
});

test('Link with the brunosouzas icon', () => {
  for (const site of [iconed.site]) {
    const bruno = iconRow(read(site, 'index.html'))!.find(anchor => anchor.attrs['aria-label'] === newTab('Bruno Souza'))!;
    expect(bruno.attrs).toEqual({ href: 'https://www.example.com/', target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Bruno Souza (opens in a new tab)' });
    expect(bruno.images).toEqual(iconImages('brunosouzas'));
    for (const file of ['brunosouzas-light.svg', 'brunosouzas-dark.svg']) expect(existsSync(join(site, 'link-icons', file))).toBe(true);
  }
});

test('Hostile title in a new-tab link', () => {
  for (const site of [hostile.site]) {
    const html = read(site, 'index.html');
    const [anchor] = iconRow(html)!;
    expect([anchor!.attrs['aria-label'], anchor!.attrs.title]).toEqual([newTab(HOSTILE_ICON), undefined]);
    // The quote is escaped, so the value cannot close its attribute; < and > stay text inside it.
    expect(html).toContain('aria-label="&quot;><script>alert(1)</script> (opens in a new tab)">');
    expect(html).not.toContain(HOSTILE_ICON);
    // No script element from it: every script of the page is the site's own module.
    for (const tag of tagsOf(html).filter(tag => tag.name === 'script')) expect(tag.attrs).toMatch(/^ type="module" src="_astro\/[^"]+\.js"$/);
  }
});

test('Icon with broken settings', () => {
  for (const site of [broken.site]) {
    const html = homeMain(read(site, 'index.html'));
    expect(html).not.toContain('link-icons/');
    expect(html).not.toContain('home-icon-links');
  }
});

test('Broken settings, no links', () => {
  for (const site of [broken.site]) {
    const html = homeMain(read(site, 'index.html'));
    expect(html).not.toContain('<h2>Where else?</h2>');
    expect(html).not.toContain('example.org');
    expect(html).toContain('Your software and skills, mapped.');
  }
});

test('Hostile link text', () => {
  const html = read(linked.site, 'index.html');
  expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  expect(html).not.toContain(HOSTILE_LINK);
});

// catalogue-site, External links in a new tab: every anchor to another site opens in a new tab and says so.
test('Text link in a new tab', () => {
  for (const site of [iconed.site]) {
    const anchor = tagsOf(homeMain(read(site, 'index.html'))).filter(tag => tag.name === 'a')
      .map(tag => Object.fromEntries(attrsOf(tag.attrs).map(attr => [attr.name, decodeAll(attr.value)])))
      .find(attrs => attrs.href === 'https://blog.example.com/')!;
    expect(anchor).toEqual({ href: 'https://blog.example.com/', target: '_blank', rel: 'noopener noreferrer' });
    expect(homeMain(read(site, 'index.html'))).toContain(`rel="noopener noreferrer">Blog${NEW_TAB_NOTE}</a>`);
  }
});

test('Icon link in a new tab', () => {
  for (const site of [iconed.site]) {
    const source = iconRow(read(site, 'index.html'))!.find(anchor => anchor.attrs.href === 'https://github.example.com/northwind/')!;
    expect(source.attrs).toEqual({ href: 'https://github.example.com/northwind/', target: '_blank', rel: 'noopener noreferrer', 'aria-label': 'Source (opens in a new tab)' });
    expect(source.text.trim()).toBe('');
  }
});

test('Map credit in a new tab', () => {
  for (const site of [city.site]) {
    const credit = /<p class="map-credit">([\s\S]*?)<\/p>/.exec(read(site, 'map/index.html'))![1]!;
    expect(credit.trim()).toBe(`Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors${NEW_TAB_NOTE}</a>`);
  }
});

/** Every anchor of every HTML page of a site, as page, decoded attributes and inner HTML. */
function anchorsOf(site: string): { page: string; attrs: Record<string, string>; inner: string }[] {
  return pages(site).flatMap(page => [...read(site, page).matchAll(/<a\b((?:"[^"]*"|'[^']*'|[^>"'])*)>([\s\S]*?)<\/a>/g)].map(match => ({
    page, attrs: Object.fromEntries(attrsOf(match[1]!).map(attr => [attr.name, decodeAll(attr.value)])), inner: match[2]!,
  })));
}
const absolute = (url = '') => /^(?:[A-Za-z][A-Za-z0-9+.-]*:|\/\/)/.test(url);

// catalogue-site, Internal links in the same tab: only the anchors to other sites have a target.
test('Only external anchors open a new tab', () => {
  for (const site of [iconed.site, linked.site, city.site]) {
    const anchors = anchorsOf(site);
    const external = anchors.filter(anchor => absolute(anchor.attrs.href));
    expect(external.length, site).toBeGreaterThan(0);
    for (const anchor of external) {
      expect(anchor.attrs.target, `${anchor.page} ${anchor.attrs.href}`).toBe('_blank');
      expect(anchor.attrs.rel, `${anchor.page} ${anchor.attrs.href}`).toBe('noopener noreferrer');
      expect(anchor.attrs, `${anchor.page} ${anchor.attrs.href}`).not.toHaveProperty('title');
      expect(anchor.attrs['aria-label'] ?? `${anchor.inner.replace(/<[^>]*>/g, '')}`, `${anchor.page} ${anchor.attrs.href}`).toMatch(/\S \(opens in a new tab\)$/);
    }
    for (const anchor of anchors.filter(anchor => !absolute(anchor.attrs.href))) {
      expect(anchor.attrs, `${anchor.page} ${anchor.attrs.href}`).not.toHaveProperty('target');
      expect(`${anchor.attrs['aria-label'] ?? ''} ${anchor.inner}`, `${anchor.page} ${anchor.attrs.href}`).not.toContain('opens in a new tab');
    }
  }
  // Both kinds of page: the city sites' map pages hold the credit, the home pages the links.
  expect(anchorsOf(city.site).filter(anchor => absolute(anchor.attrs.href)).map(anchor => anchor.page))
    .toEqual(['index.html', 'index.html', 'index.html', 'map/index.html']);
});

test('No external link, no new tab', () => {
  for (const site of [example.site]) {
    for (const page of pages(site)) {
      const html = read(site, page);
      expect(tagsOf(html).filter(tag => tag.name === 'a' && /\starget\s*=/.test(tag.attrs)), page).toEqual([]);
      expect(html, page).not.toContain('opens in a new tab');
    }
  }
});

// site-security, No external requests: the configured links are the only absolute URLs, on the home only.
test('Home links are the only external URLs', () => {
  const external = /^(?:[A-Za-z][A-Za-z0-9+.-]*:|\/\/)/;
  for (const site of [linked.site]) {
    const found: string[] = [];
    for (const [file, content] of tree(site)) {
      if (!file.endsWith('.html')) continue;
      for (const tag of tagsOf(content)) {
        for (const attr of attrsOf(tag.attrs)) {
          if (['href', 'src', 'action', 'formaction', 'poster', 'data'].includes(attr.name) && external.test(decode(attr.value))) found.push(`${file} ${tag.name} ${attr.name} ${decode(attr.value)}`);
        }
      }
    }
    expect(found).toEqual(['index.html a href https://example.org/articles/', 'index.html a href http://wiki.example.org/', 'index.html a href https://example.org/?a=1&b=2']);
  }
});

// site-security, Map credit link: over a city backdrop, the map page's credit anchor is the only other absolute URL.
test('Map credit is the only other external URL', () => {
  const external = /^(?:[A-Za-z][A-Za-z0-9+.-]*:|\/\/)/;
  for (const site of [city.site]) {
    const found: string[] = [];
    for (const [file, content] of tree(site)) {
      if (!file.endsWith('.html')) continue;
      for (const tag of tagsOf(content)) {
        for (const attr of attrsOf(tag.attrs)) {
          if (['href', 'src', 'action', 'formaction', 'poster', 'data'].includes(attr.name) && external.test(decode(attr.value))) found.push(`${file} ${tag.name} ${attr.name} ${decode(attr.value)}`);
        }
      }
    }
    expect(found.filter(entry => !entry.startsWith('index.html '))).toEqual(['map/index.html a href https://www.openstreetmap.org/copyright']);
    expect(found.filter(entry => entry.startsWith('index.html '))).toHaveLength(3);
  }
});

test('Software sub-navigation', () => {
  for (const page of ['journeys/index.html', 'journeys/ship/index.html']) {
    const html = read(main.site, page);
    const header = /<header[\s\S]*?<\/header>/.exec(html)![0];
    expect(header).toMatch(/aria-current="page"[^>]*>\s*Software|>\s*Software\s*<\/a>/);
    expect(header).not.toContain('Journeys');
    const nav = subNav(html);
    for (const title of ['Map', 'List', 'Journeys']) expect(nav, page).toMatch(new RegExp(`>\\s*${title}\\s*<`));
    expect(nav, page).toMatch(/href="(?:\.\.\/)+map\/"[^>]*>\s*Map\s*</);
    const marked = [...nav.matchAll(/<a [^>]*aria-current="page"[^>]*>\s*([^<]+?)\s*</g)].map(match => match[1]);
    expect(marked, page).toEqual(page === 'journeys/index.html' ? ['Journeys'] : []);
  }
});

// licence-reports

test('Home links Reports', () => {
  expect(homeMain(read(main.site, 'index.html'))).toContain('href="reports/"');
});

test('Site report date', () => {
  const html = read(example.site, 'reports/index.html');
  expect(html).toContain('Licence costs and renewals on 2027-06-01, with renewals up to 2027-08-30 (90 days).');
  const calendar = read(example.site, 'renewals.ics');
  const stamps = [...calendar.matchAll(/^DTSTAMP:(.*)\r$/gm)].map(match => match[1]);
  expect(stamps.length).toBeGreaterThan(0);
  for (const stamp of stamps) expect(stamp).toBe('20270601T000000Z');
  // Another build date moves the report with it.
  expect(read(other.site, 'reports/index.html')).toContain('renewals on 2031-01-01, with renewals up to 2031-04-01');
});

test('Page content', () => {
  const html = read(example.site, 'reports/index.html');
  const recurring = /<table role="table" class="list-table" data-report="recurring">([\s\S]*?)<\/table>/.exec(html)![1]!;
  const plain = recurring.replace(/ (?:role|data-label)="[^"]*"/g, '');
  expect(plain).toContain('<th scope="col" class="amount">Per month</th><th scope="col" class="amount">Per year</th>');
  expect(plain).toContain('<tr><td>GBP</td><td class="amount">131.50</td><td class="amount">1578.00</td><td class="amount">1</td></tr>');
  expect(plain).toContain('<tr><td>USD</td><td class="amount">94.00</td><td class="amount">1128.00</td><td class="amount">0</td></tr>');
  expect(html).toMatch(/<a class="btn" href="\.\.\/renewals\.ics" download="renewals\.ics">/);
  // Each licence links to its page.
  expect(html).toContain('<a href="../licences/licence-github/">');
  for (const heading of ['Renewals', 'Overdue', 'Unknown renewal dates', 'By owner', 'By payer', 'By zone', 'One-off costs', 'Planned purchases', 'Incomplete licences']) {
    expect(html, heading).toMatch(new RegExp(`<h2 id="[^"]+">${heading}</h2>`));
  }
});

test('Empty report', () => {
  expect(read(hostile.site, 'reports/index.html')).toContain('There are no licences.');
  expect(read(hostile.site, 'renewals.ics')).not.toContain('BEGIN:VEVENT');
});

// site-security

// site-security, One site from the full view.
test('Costs are in the site', () => {
  expect([...tree(main.site).values()].some(content => content.includes('98765'))).toBe(true);
  expect(read(main.site, 'licences/licence-editor/index.html')).toContain('ZETA-NOTE');
  expect(read(main.site, 'reports/index.html')).toContain('98765');
});

test('Staff settings have no effect', () => {
  expect(tree(withStaffSettings.site)).toEqual(tree(main.site));
  // customHidden hides vendor and status for the staff view; the site shows them.
  expect(read(customA.site, 'licences/licence-editor/index.html')).toContain('Northwind Studio');
  expect(read(customB.site, 'licences/licence-editor/index.html')).toContain('Zeta Supplies');
  expect(tree(other.site)).not.toEqual(tree(main.site));
});

test('Broken settings still show every field', () => {
  expect(read(broken.site, 'licences/licence-editor/index.html')).toContain('98765');
});

test('Same policy everywhere', () => {
  for (const site of [example.site]) {
    expect(pages(site).length).toBeGreaterThan(30);
    for (const page of pages(site)) {
      const tags = tagsOf(read(site, page));
      const policies = tags.filter(tag => tag.name === 'meta' && /http-equiv="Content-Security-Policy"/i.test(tag.attrs))
        .map(tag => decode(attrsOf(tag.attrs).find(attr => attr.name === 'content')!.value));
      expect(policies, page).toEqual([POLICY]);
      for (const tag of tags) {
        if (tag.name === 'script') expect(attrsOf(tag.attrs).some(attr => attr.name === 'src'), page).toBe(true);
        expect(tag.name, page).not.toBe('style');
        for (const attr of attrsOf(tag.attrs)) {
          expect(attr.name, page).not.toBe('style');
          expect(attr.name.startsWith('on'), `${page} ${attr.name}`).toBe(false);
        }
      }
      expect(read(site, page), page).toContain('<meta name="robots" content="noindex, nofollow">');
    }
  }
});

test('Only local URLs', () => {
  const external = /^(?:[A-Za-z][A-Za-z0-9+.-]*:|\/\/)/;
  let checked = 0;
  for (const site of [example.site]) {
    for (const [file, content] of tree(site)) {
      if (file.endsWith('.html')) {
        for (const tag of tagsOf(content)) {
          for (const attr of attrsOf(tag.attrs)) {
            if (['href', 'src', 'action', 'formaction', 'poster', 'data'].includes(attr.name)) {
              expect(attr.value, `${file} ${attr.name}`).not.toMatch(external);
              checked++;
            }
            if (attr.name === 'srcset') for (const part of attr.value.split(',')) expect(part.trim(), file).not.toMatch(external);
            if (attr.name === 'xmlns') expect(attr.value).toBe('http://www.w3.org/2000/svg');
          }
        }
      }
      if (file.endsWith('.css')) {
        for (const match of content.matchAll(/url\(\s*["']?([^"')]*)/g)) expect(match[1]!.trim(), file).not.toMatch(external);
        for (const match of content.matchAll(/@import\s+(?:url\()?\s*["']?([^"')\s;]*)/g)) expect(match[1], file).not.toMatch(external);
        checked += [...content.matchAll(/url\(/g)].length;
      }
    }
  }
  // Every page has its stylesheet, scripts, icon and links; the fonts are CSS url()s.
  expect(checked).toBeGreaterThan(1000);
});

const HEADERS = `/*
  Content-Security-Policy: ${POLICY}; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  X-Robots-Tag: noindex, nofollow
  Permissions-Policy: camera=(), microphone=(), geolocation=()
`;

test('Root headers', () => {
  for (const dir of [example.site]) expect(read(dir, '_headers')).toBe(HEADERS);
  expect(read(example.root, '.stackledger-build')).toBe('This folder is written by stackledger build. The next build replaces it.\n');
});

test('Root robots', () => {
  for (const dir of [example.site]) expect(read(dir, 'robots.txt')).toBe('User-agent: *\nDisallow: /\n');
});

// catalogue-site "Look and theme": the IBM Plex families (earlier the Source ones) replace Heebo, Signika and Lato.
const pkg = JSON.parse(read(root, 'package.json')) as { dependencies: Record<string, string> };
const FONT_PACKAGES: Record<string, string> = { '@fontsource/ibm-plex-sans': '5.3.1', '@fontsource/ibm-plex-serif': '5.3.1', '@fontsource/ibm-plex-mono': '5.3.2' };
/** The latin woff2 files of the three packages, as latin1 strings (the encoding tree() reads). */
const fontsourceFiles = () => Object.keys(FONT_PACKAGES).flatMap(name => {
  const dir = join(root, 'node_modules', name, 'files');
  return readdirSync(dir).filter(file => /-latin-\d+-(?:normal|italic)\.woff2$/.test(file)).map(file => readFileSync(join(dir, file), 'latin1'));
});

test('Lato shipped locally', () => {
  for (const site of [example.site]) {
    for (const [file, content] of tree(site)) {
      if (/\.(?:woff2?|ttf)$/.test(file)) continue;
      expect(content, file).not.toMatch(/Heebo|Signika|Lato/);
    }
  }
  for (const name of ['@fontsource/heebo', '@fontsource/signika', '@fontsource/lato']) expect(pkg.dependencies[name], name).toBeUndefined();
});

test('Source font packages', () => {
  for (const [name, version] of Object.entries(FONT_PACKAGES)) expect(pkg.dependencies[name], name).toBe(version);
  for (const name of ['@fontsource/source-sans-3', '@fontsource/source-serif-4', '@fontsource/source-code-pro']) expect(pkg.dependencies[name], name).toBeUndefined();
  const shipped = new Set(fontsourceFiles());
  for (const site of [example.site]) {
    const fonts = [...tree(site)].filter(([file]) => /\.(?:woff2?|ttf|otf)$/.test(file));
    expect(fonts.length).toBe(6);
    for (const [file, bytes] of fonts) expect(shipped.has(bytes), file).toBe(true);
  }
});

/** The @font-face rules of a site's _astro/fonts.css as family (without its hash), weight, style and file. */
function faces(site: string): { family: string; weight: string; style: string; url?: string }[] {
  const css = read(site, '_astro/fonts.css');
  return [...css.matchAll(/@font-face\{([^}]*)\}/g)].map(match => {
    const body = match[1]!;
    const value = (name: string) => new RegExp(`(?:^|;)${name}:([^;]*)`).exec(body)?.[1];
    return { family: value('font-family')!, weight: value('font-weight')!, style: value('font-style')!, url: /url\("?([^")]+)"?\)/.exec(body)?.[1] };
  });
}

// catalogue-site "Font delivery".
test('Source fonts shipped locally', () => {
  for (const site of [example.site]) {
    const real = faces(site).filter(face => face.url);
    const named = real.map(face => `${face.family.replace(/^"|"$/g, '').replace(/-[0-9a-f]{16}$/, '')} ${face.weight} ${face.style}`).sort();
    expect(named).toEqual(['IBM Plex Mono 400 normal', 'IBM Plex Sans 400 normal', 'IBM Plex Sans 600 normal', 'IBM Plex Sans 700 normal',
      'IBM Plex Serif 700 italic', 'IBM Plex Serif 700 normal']);
    const files = tree(site);
    for (const face of real) expect(files.has(`_astro/${face.url}`), face.url).toBe(true);
    const preloadFiles = (html: string, page: string) => [...html.matchAll(/<link rel="preload" href="([^"]+)" as="font" type="font\/woff2" crossorigin>/g)].map(match => match[1]!.replace(new RegExp(`^${rootIn(page)}`), ''));
    const wanted = real.filter(face => (face.family.startsWith('"IBM Plex Sans-') && face.weight === '400') || (face.family.startsWith('"IBM Plex Serif-') && face.weight === '700' && face.style === 'normal'))
      .map(face => `_astro/${face.url}`).sort();
    expect(wanted).toHaveLength(2);
    for (const page of pages(site)) {
      const html = read(site, page);
      expect(preloadFiles(html, page).sort(), page).toEqual(wanted);
      // No font from another origin: every font URL of the page and of the stylesheet is relative.
      expect(html, page).not.toMatch(/(?:href|src)="(?:[a-z]+:)?\/\/[^"]*\.(?:woff2?|ttf)/i);
    }
    expect(read(site, '_astro/fonts.css')).not.toMatch(/url\("?(?:[a-z]+:|\/)/i);
  }
});

test('Font CSS moved to a file', () => {
  for (const site of [example.site]) {
    const css = read(site, '_astro/fonts.css');
    const urls = [...css.matchAll(/url\(([^)]*)\)/g)].map(match => match[1]!.replace(/^"|"$/g, ''));
    expect(urls.length).toBe(6);
    const files = tree(site);
    for (const url of urls) {
      expect(url).toMatch(/^fonts\/[^/]+\.woff2$/);
      expect(files.has(`_astro/${url}`), url).toBe(true);
    }
    for (const page of pages(site)) {
      const html = read(site, page);
      expect(html, page).not.toMatch(/<style\b/i);
      const depth = page.split('/').length - 1;
      const links = [...html.matchAll(/<link rel="stylesheet" href="([^"]*fonts\.css)">/g)].map(match => match[1]);
      expect(links, page).toEqual([page === '404.html' ? '/_astro/fonts.css' : `${'../'.repeat(depth)}_astro/fonts.css`]);
      const csp = html.indexOf('http-equiv="Content-Security-Policy"');
      expect(csp, page).toBeGreaterThan(0);
      expect(html.indexOf('_astro/fonts.css'), page).toBeGreaterThan(csp);
      for (const preload of html.matchAll(/<link rel="preload"[^>]*as="font"/g)) expect(preload.index, page).toBeGreaterThan(csp);
    }
  }
  for (const site of [main.site]) expect(read(site, 'software/editor/index.html')).toContain('<link rel="stylesheet" href="../../_astro/fonts.css">');
});

// catalogue-site "Font variables": only _astro/fonts.css defines --font-*.
test('Font variables only from the Fonts API', () => {
  for (const site of [example.site]) {
    for (const [file, content] of tree(site)) {
      if (!file.endsWith('.css')) continue;
      const defined = [...content.matchAll(/(--font-[a-z-]+)\s*:/g)].map(match => match[1]);
      if (file === '_astro/fonts.css') expect(defined.sort()).toEqual(['--font-mono', '--font-primary', '--font-secondary']);
      else expect(defined, file).toEqual([]);
    }
  }
});

test('Hostile title', () => {
  for (const site of [hostile.site]) {
    let shown = 0;
    for (const page of pages(site)) {
      const html = read(site, page);
      for (const tag of tagsOf(html)) {
        if (tag.name === 'img') expect(tag.attrs, page).not.toMatch(/onerror/i);
        if (tag.name === 'script') expect(tag.attrs, page).toMatch(new RegExp(`^ type="module" src="${rootIn(page)}_astro\\/[^"]+\\.js"$`));
      }
      expect(html).not.toContain(hostileComponent);
      expect(html).not.toContain(hostileLine);
      if (html.includes('&lt;img src=x onerror=alert(1)&gt;') || html.includes('&lt;/script&gt;&lt;script&gt;alert(1)&lt;/script&gt;')) shown++;
    }
    expect(shown).toBeGreaterThan(3);
    expect(read(site, 'software/editor/index.html')).toContain('<h1>&lt;img src=x onerror=alert(1)&gt;</h1>');
    expect(read(site, 'journeys/ship/index.html')).toContain('&lt;/script&gt;&lt;script&gt;alert(1)&lt;/script&gt;</h1>');
  }
});

// catalogue-site "Interface icons" and "Inline icon markup"; site-security "No icon from catalogue text".
const ICONS = siteIcons();
/** Inline icons: every svg element of a page marked aria-hidden (maps, diagrams and badges carry role="img"). */
const inlineIcons = (html: string) => [...html.matchAll(/<svg\b[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/svg>/g)].map(match => match[0]);
const button = (html: string, attr: string) => new RegExp(`<button[^>]*${attr}[^>]*>([\\s\\S]*?)</button>`).exec(html)![1]!;

test('Zoom buttons with icons', () => {
  for (const site of [example.site]) {
    const html = read(site, 'map/index.html');
    const zoomIn = button(html, 'data-zoom="in"'), zoomOut = button(html, 'data-zoom="out"'), reset = button(html, 'data-zoom="reset"');
    expect(inlineIcons(zoomIn)).toEqual([ICONS.zoomIn]);expect(inlineIcons(zoomOut)).toEqual([ICONS.zoomOut]);expect(inlineIcons(reset)).toEqual([ICONS.reset]);
    expect(html).toMatch(/<button[^>]*data-zoom="in"[^>]*aria-label="Zoom in"/);
    expect(html).toMatch(/<button[^>]*data-zoom="out"[^>]*aria-label="Zoom out"/);
    expect(reset.replace(/<[^>]+>/g, '').trim()).toBe('Reset');
    expect(reset.indexOf(ICONS.reset)).toBeLessThan(reset.indexOf('Reset'));
    // Zoom in, zoom out and reset in that order.
    expect(html.indexOf('data-zoom="in"')).toBeLessThan(html.indexOf('data-zoom="out"'));expect(html.indexOf('data-zoom="out"')).toBeLessThan(html.indexOf('data-zoom="reset"'));
  }
});

test('Calendar button with an icon', () => {
  const html = read(example.site, 'reports/index.html');
  const link = /<a class="btn"[^>]*download="renewals.ics"[^>]*>([\s\S]*?)<\/a>/.exec(html)![1]!;
  expect(link.trimStart().startsWith('<span class="icon">' + ICONS.download)).toBe(true);
  expect(link.replace(/<[^>]+>/g, '').trim()).toBe('Download the renewal calendar (renewals.ics)');
});

test('Interface icons are inert', () => {
  const known = new Set([...Object.values(ICONS), ...STATES.map(stateBadge)]);
  let seen = 0;
  for (const built of [example, main, svgHostile]) for (const site of [built.site]) for (const page of pages(site)) {
    for (const icon of inlineIcons(read(site, page))) {
      seen++;
      expect(known.has(icon), page).toBe(true);
      expect(icon, page).not.toMatch(/<(script|foreignObject|style)\b/i);
      for (const tag of tagsOf(icon)) for (const attr of attrsOf(tag.attrs)) {
        expect(attr.name, page).not.toMatch(/^on|^style$|href$/);
        expect(attr.value, page).not.toMatch(/url\s*\(/i);
      }
    }
  }
  expect(seen).toBeGreaterThan(10);
});

test('No icon from catalogue text', () => {
  const known = new Set([...Object.values(ICONS), ...STATES.map(stateBadge)]);
  for (const site of [svgHostile.site]) {
    let shown = 0;
    for (const page of pages(site)) {
      const html = read(site, page);
      expect(html, page).not.toContain(HOSTILE_SVG);
      if (html.includes('&lt;svg onload=alert(1)&gt;')) shown++;
      for (const svg of html.matchAll(/<svg\b[^>]*>/g)) expect(svg[0], page).not.toMatch(/onload/i);
      for (const icon of inlineIcons(html)) expect(known.has(icon), page).toBe(true);
    }
    expect(shown).toBeGreaterThan(3);
  }
});
