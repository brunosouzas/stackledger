/** The Workbench home's data (catalogue-site: Needs attention, Needs attention order, Cost and renewals
 * modules, Home grid; src/site/home.ts). Synthetic catalogues through the real validator and buildSiteData.
 * Run npm test.
 */
import { test, expect } from 'vitest';
import { buildSiteData, type FullSiteData } from '../../src/site/data.js';
import { buildHome, COLUMN_COUNTS, MODULE_ORDER, modulesDrawn, placeModules, stateBadge, STATES, type ModuleName } from '../../src/site/home.js';
import { check, component, licence, set } from './helpers.js';
import { activeParts } from './svg-helpers.js';

const DATE = '2027-06-01';
const lic = (name: string, values: Record<string, unknown> = {}) => {
  let document: unknown = licence(name);
  for (const [field, value] of Object.entries(values)) document = set(document, `spec.licence.${field}`, value);
  return document;
};
const home = (...documents: unknown[]) => {
  const data = buildSiteData(check(...documents), 'full', '0.1.0', DATE).data as FullSiteData;
  return buildHome({ report: data.report, deprecated: data.deprecatedUsed, map: data.journeys.length > 0,
    software: { components: data.components.length, licences: data.licences.length, journeys: data.journeys.length },
    licences: data.licences.length, links: data.home.links });
};
const listed = (modules: ReturnType<typeof home>) => modules.attention.items.map(item => `${item.ref} ${item.word}`);

// catalogue-site "Needs attention".
test('Four kinds in order', () => {
  const modules = home(
    lic('a', { renewsOn: '2027-05-01' }), lic('b', { cost: 'unknown', renewsOn: '2028-01-01' }), lic('c', { renewsOn: '2027-06-20' }),
    set(component('old'), 'spec.lifecycle', 'Deprecated'), set(component('editor'), 'spec.dependsOn', ['component:old']),
  );
  expect(listed(modules)).toEqual(['resource:a Overdue', 'resource:b Incomplete', 'resource:c Renews', 'component:old Deprecated']);
  expect(modules.attention.items.map(item => item.href)).toEqual(['licences/a/', 'licences/b/', 'licences/c/', 'software/old/']);
  expect(modules.attention.state).toBe('failure');
  expect(modules.attention.word).toBe('Overdue');
});

test('Nothing needs attention', () => {
  const modules = home(lic('a', { renewsOn: '2028-01-01' }), set(component('old'), 'spec.lifecycle', 'deprecated'));
  expect(modules.attention).toEqual({ state: 'healthy', word: 'Nothing needs attention', items: [], more: 0 });
});

test('More than eight', () => {
  const days = Array.from({ length: 12 }, (_, i) => `2027-06-${String(10 + i).padStart(2, '0')}`);
  const modules = home(...days.map((day, i) => lic(`l${String(i).padStart(2, '0')}`, { renewsOn: day })));
  expect(modules.attention.items.map(item => item.date)).toEqual(days.slice(0, 8));
  expect(modules.attention.more).toBe(4);
});

test('Deprecated and unused', () => {
  const modules = home(set(component('old'), 'spec.lifecycle', 'deprecated'), component('editor'));
  expect(listed(modules)).toEqual([]);
});

// catalogue-site "Needs attention order".
test('Overdue and incomplete', () => {
  expect(listed(home(lic('a', { renewsOn: '2027-05-01', cost: 'unknown' })))).toEqual(['resource:a Overdue']);
});

test('Same date', () => {
  const modules = home(lic('licence-zeta', { renewsOn: '2027-06-20' }), lic('licence-alpha', { renewsOn: '2027-06-20' }));
  expect(listed(modules)).toEqual(['resource:licence-alpha Renews', 'resource:licence-zeta Renews']);
});

test('Unknown renewal date', () => {
  expect(listed(home(lic('a', { renewsOn: 'unknown' })))).toEqual([]);
});

// catalogue-site "Cost and renewals modules".
test('Two currencies', () => {
  const modules = home(lic('a', { cost: 10, currency: 'EUR', renewsOn: '2028-01-01' }), lic('b', { cost: 120, currency: 'USD', cycle: 'yearly', renewsOn: '2028-01-01' }));
  expect(modules.cost!.rows.map(row => row.currency)).toEqual(['EUR', 'USD']);
  expect(modules.cost!.rows.map(row => [row.monthly, row.yearly])).toEqual([['10.00', '120.00'], ['10.00', '120.00']]);
  expect(modules.cost!.word).toBe('Complete');
});

test('Unknown cost', () => {
  const modules = home(lic('a', { cost: 'unknown', renewsOn: '2028-01-01' }), lic('b', { renewsOn: '2028-01-01' }));
  expect([modules.cost!.state, modules.cost!.word]).toEqual(['blocked', '1 incomplete']);
  expect(modules.cost!.rows).toEqual([{ currency: 'GBP', monthly: '10.00', yearly: '120.00', incomplete: 1 }]);
});

test('Nothing recurring', () => {
  const modules = home(lic('a', { status: 'cancelled' }));
  expect(modules.cost!.rows).toEqual([]);
  expect([modules.cost!.state, modules.cost!.word]).toEqual(['healthy', 'Complete']);
  expect([modules.renewals!.state, modules.renewals!.word]).toEqual(['healthy', 'Nothing renews']);
});

// catalogue-site "Home grid": every subset of the optional modules tiles a rectangle at every column count.
test('No empty cell', () => {
  const optional: ModuleName[] = ['map', 'cost', 'skills', 'products', 'links'];
  for (let mask = 0; mask < 1 << optional.length; mask++) {
    const present = new Set(optional.filter((_, i) => mask & (1 << i)));
    const modules = modulesDrawn({ map: present.has('map'), cost: present.has('cost') ? { state: 'healthy', word: 'Complete', rows: [] } : undefined,
      skills: present.has('skills') ? { skills: 0, playbooks: 0, agents: 0, rules: 0, journeys: 0, marketplaces: 0, map: false } : undefined, products: present.has('products') ? { products: 1, families: 0, items: [] } : undefined, links: present.has('links') });
    expect(modules.filter(module => module === 'renewals').length).toBe(present.has('cost') ? 1 : 0);
    expect(modules).toEqual(MODULE_ORDER.filter(module => modules.includes(module)));
    for (const columns of COLUMN_COUNTS) {
      const boxes = placeModules(modules, columns);
      const label = `${[...present].join('+') || 'none'} at ${columns}`;
      const cells = new Map<string, string>();
      for (const box of boxes) for (let r = box.row; r < box.row + box.height; r++) for (let c = box.column; c < box.column + box.width; c++) {
        expect(cells.has(`${r}:${c}`), `${label}: ${r}:${c} twice`).toBe(false);
        cells.set(`${r}:${c}`, box.module);
      }
      const rows = Math.max(...boxes.map(box => box.row + box.height - 1));
      expect(cells.size, label).toBe(rows * columns);
      const map = boxes.find(box => box.module === 'map');
      if (map) expect([map.width, map.height], label).toEqual(columns === 1 ? [1, 1] : [2, 2]);
    }
  }
});

test('State badges: a coloured disc beside the sign, inert', () => {
  for (const state of STATES) {
    const svg = stateBadge(state);
    expect(svg).toContain('aria-hidden="true"');
    expect(svg).toMatch(/viewBox="0 0 40 20"/);
    expect(activeParts(svg), state).toEqual([]);
  }
  expect(stateBadge('failure')).toContain('#E04848');
});

// catalogue-site "Products module": the counts and the first five products.
test('Products module counts', () => {
  const data = (n: number) => ({ products: Array.from({ length: n }, (_, i) => ({ title: `P${i}`, href: `products/p${i}/` })), families: [{}] } as never);
  const input = (n: number) => { const base = buildSiteData(check(component()), 'full', '0.1.0', DATE).data as FullSiteData; return buildHome({ report: base.report, deprecated: [], map: false, software: { components: 1, licences: 0, journeys: 0 }, licences: 0, products: data(n), links: [] }); };
  expect(input(7).products).toEqual({ products: 7, families: 1, items: ['P0', 'P1', 'P2', 'P3', 'P4'].map((title, i) => ({ title, href: `products/p${i}/` })) });
  expect(input(0).products).toEqual({ products: 0, families: 1, items: [] });
  expect(input(3).placed.map(module => module.module)).toContain('products');
});
