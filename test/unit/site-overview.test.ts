/** The overview pages' data (catalogue-site spec: Cost by owner and zone, Most depended on, Missing fields,
 * Journeys and maps; skills-site spec: Marketplaces module, Software the skills need, Skill journeys module,
 * Skills in processes module), from hand-made site data. Fictitious names only.
 */
import { expect, test } from 'vitest';
import { skillsOverview, softwareOverview } from '../../src/site/overview.js';

const money = (currency: string, monthly: string, incomplete = 0) => ({ currency, monthly, yearly: monthly, incomplete });
const grouping = (key: 'owner' | 'zone', groups: { label: string; synthetic?: boolean; rows: ReturnType<typeof money>[] }[]) =>
  ({ key, title: `By ${key}`, column: key, groups: groups.map(group => ({ synthetic: false, ...group })) });
const report = (groupings: unknown[] = [], incomplete: unknown[] = []) => ({ groupings, incomplete }) as never;
const page = (name: string, dependants: number, truncated = false) =>
  ({ name, slug: name, title: name.toUpperCase(), impact: { dependants: Array.from({ length: dependants }, (_, i) => ({ ref: `component:d${i}`, title: `d${i}`, depth: 1 })), lines: [], truncated } }) as never;
const journey = (name: string, stops = 2) => ({ title: name, href: `journeys/${name}/`, stops }) as never;
const software = (input: Partial<Parameters<typeof softwareOverview>[0]> = {}) => softwareOverview({ report: report(), components: [], journeys: [], ...input });
const names = (overview: { placed: { module: string }[] }) => overview.placed.map(module => module.module);

// catalogue-site "Cost by owner and zone", Cost in two currencies.
test('Cost in two currencies', () => {
  const cost = software({ report: report([grouping('owner', [{ label: 'Alex', rows: [money('EUR', '10.00'), money('USD', '10.00')] }]), grouping('zone', [])]) }).cost!;
  expect(cost.groupings).toHaveLength(1);
  expect(cost.groupings[0]!.groups[0]).toMatchObject({ label: 'Alex', amounts: ['10.00 EUR', '10.00 USD'], incomplete: 0 });
  expect(JSON.stringify(cost)).not.toMatch(/20\.00/);
});
// "Only incomplete licences".
test('Only incomplete licences', () => {
  const cost = software({ report: report([grouping('zone', [{ label: 'Several zones', synthetic: true, rows: [money('Unknown currency', '—', 1)] }])]) }).cost!;
  expect(cost.groupings[0]!.groups[0]).toEqual({ label: 'Several zones', synthetic: true, amounts: ['—'], incomplete: 1 });
});
test('The payer grouping is not drawn and an empty grouping neither', () => {
  expect(software({ report: report([{ ...grouping('owner', [{ label: 'Alex', rows: [money('EUR', '1.00')] }]), key: 'payer' }]) }).cost).toBeUndefined();
});

// "Six components with dependants".
test('Six components with dependants', () => {
  const shown = software({ components: [page('f', 1), page('b', 3), page('a', 3), page('c', 2), page('d', 2), page('e', 1)] }).depended!;
  expect(shown.items.map(item => [item.title, item.word])).toEqual([['A', '3 depend on it'], ['B', '3 depend on it'], ['C', '2 depend on it'], ['D', '2 depend on it'], ['E', '1 depends on it']]);
  expect(shown.more).toBe(1);
  expect(shown.items[0]!.href).toBe('software/a/');
});
test('A cut impact says how many at least', () => {
  expect(software({ components: [page('a', 4, true)] }).depended!.items[0]!.word).toBe('4+ depend on it');
});
// "No dependant".
test('No dependant', () => {
  const overview = software({ components: [page('a', 0)] });
  expect(overview.depended).toBeUndefined();
  expect(names(overview)).toEqual([]);
});

// "Incomplete licence" and "No incomplete licence".
test('Incomplete licence', () => {
  const missing = software({ report: report([], [{ ref: 'resource:a', title: 'a', href: 'licences/a/', status: 'active', unknown: 'cost' }]) }).missing!;
  expect(missing).toEqual({ count: 1, items: [{ title: 'a', href: 'licences/a/', unknown: 'cost' }] });
});
test('No incomplete licence', () => { expect(software().missing).toBeUndefined(); });
test('Every incomplete licence is listed, none cut', () => {
  const incomplete = Array.from({ length: 12 }, (_, i) => ({ ref: `resource:l${i}`, title: `l${i}`, href: `licences/l${i}/`, status: 'active', unknown: 'cost, renewsOn' }));
  expect(software({ report: report([], incomplete) }).missing!.items).toHaveLength(12);
});

// "Journeys without named maps" and "Seven journeys".
test('Journeys without named maps', () => {
  const shown = software({ journeys: [journey('ship')] }).journeys!;
  expect(shown.hasMaps).toBe(false);
  expect(shown.journeys).toEqual([{ title: 'ship', href: 'journeys/ship/', stops: 2 }]);
});
test('Seven journeys', () => {
  const shown = software({ journeys: Array.from({ length: 7 }, (_, i) => journey(`j${i}`)) }).journeys!;
  expect(shown.journeys).toHaveLength(5);
  expect(shown.journeysMore).toBe(2);
});
test('Named maps by title, ignoring case, up to five', () => {
  const maps = ['b', 'A', 'c', 'D', 'e', 'F'].map(name => ({ name, title: name, href: `maps/${name.toLowerCase()}/`, lineCount: 1 }) as never);
  const shown = software({ maps }).journeys!;
  expect(shown.maps.map(map => map.title)).toEqual(['A', 'b', 'c', 'D', 'e']);
  expect(shown.mapsMore).toBe(1); expect(shown.hasMaps).toBe(true);
});
test('The modules come in order and are placed in one cell each', () => {
  const overview = software({ report: report([grouping('owner', [{ label: 'Alex', rows: [money('EUR', '1.00')] }])], [{ ref: 'resource:a', title: 'a', status: 'active', unknown: 'cost' }]), components: [page('a', 1)], journeys: [journey('ship')] });
  expect(names(overview)).toEqual(['cost', 'depended', 'missing', 'journeys']);
  expect(overview.placed.every(module => module.boxes[4].height === 1)).toBe(true);
});

// skills-site.
const item = (name: string, extra: Record<string, unknown> = {}) => ({ name, kind: 'skill', href: `skills/${name}/`, plugin: '', marketplace: '', ...extra });
const skills = (items: unknown[], lines: unknown[] = []) => ({ items, map: { empty: lines.length === 0, lines } }) as never;

// "Marketplace shipped by a product".
test('Marketplace shipped by a product', () => {
  const shippedBy = [{ title: 'Loomwork skills', href: 'products/loomwork-skills/' }];
  const overview = skillsOverview(skills([
    ...['a', 'b', 'c'].map(name => item(name, { plugin: 'loom', marketplace: 'loom', shippedBy })), ...['d', 'e'].map(name => item(name, { plugin: 'extra', marketplace: 'loom', shippedBy })),
  ]));
  expect(overview.marketplaces).toEqual({ items: [{ title: 'loom', plugins: 2, items: 5, shippedBy }], loose: 0 });
});
// "Only loose items".
test('Only loose items', () => {
  const overview = skillsOverview(skills(['a', 'b', 'c'].map(name => item(name))));
  expect(overview.marketplaces).toEqual({ items: [], loose: 3 });
});
test('Marketplaces by title ignoring case, none cut', () => {
  const overview = skillsOverview(skills(['b', 'A', 'c', 'D', 'e', 'F', 'g'].map(name => item(name, { plugin: 'p', marketplace: name }))));
  expect(overview.marketplaces!.items.map(market => market.title)).toEqual(['A', 'b', 'c', 'D', 'e', 'F', 'g']);
});

// "No item names software" and "Two items need one component".
test('No item names software', () => {
  const overview = skillsOverview(skills([item('a'), item('b', { software: [{ name: 'ghost' }] })]));
  expect(overview.software).toBeUndefined();
});
test('Two items need one component', () => {
  const github = { name: 'GitHub', href: 'software/github/' }, slack = { name: 'Slack', href: 'software/slack/' };
  const overview = skillsOverview(skills([item('writer', { software: [github, slack] }), item('release', { kind: 'playbook', software: [github] }), item('lost', { software: [{ name: 'ghost' }] })]));
  expect(overview.software!.items).toEqual([{ title: 'GitHub', href: 'software/github/', items: 2 }, { title: 'Slack', href: 'software/slack/', items: 1 }]);
  expect(overview.software!.more).toBe(0);
});

test('Ties by metadata.name, as Most depended on orders them', () => {
  // Shown titles in the opposite order to the names: the order must follow `metadata.name`.
  const zulu = { name: 'Zulu', href: 'software/alpha/' }, alpha = { name: 'Alpha', href: 'software/zeta/' };
  const components = [{ slug: 'alpha', name: 'alpha', title: 'Zulu' }, { slug: 'zeta', name: 'zeta', title: 'Alpha' }] as never;
  const overview = skillsOverview(skills([item('writer', { software: [alpha, zulu] })]), components);
  expect(overview.software!.items.map(row => row.title)).toEqual(['Zulu', 'Alpha']);
});

// "Seven journeys" and "No lines".
test('Seven journeys of the skills map', () => {
  const lines = Array.from({ length: 7 }, (_, i) => ({ title: `L${i}`, slug: `l${i}`, stops: i === 0 ? [1, 2, 3] : [1, 2], ...(i === 0 ? { followedBy: [{}, {}] } : {}) }));
  const overview = skillsOverview(skills([item('a')], lines));
  expect(overview.journeys!.items).toHaveLength(5);
  expect(overview.journeys!.items[0]).toEqual({ title: 'L0', href: 'skill-map/#journey-l0', stops: 3, components: 2 });
  expect(overview.journeys!.more).toBe(2);
});
test('No lines', () => {
  const overview = skillsOverview(skills([item('a')]));
  expect(overview.journeys).toBeUndefined();
  expect(JSON.stringify(overview)).not.toContain('skill-map/');
});

// "Six items in processes" and "No process".
test('Six items in processes', () => {
  const process = { title: 'Deliver', href: 'processes/deliver/' };
  const overview = skillsOverview(skills(['f', 'B', 'a', 'c', 'd', 'e'].map(name => item(name, { usedIn: [{ step: 'Write', process }] }))));
  expect(overview.processes!.items.map(used => used.name)).toEqual(['a', 'B', 'c', 'd', 'e']);
  expect(overview.processes!.more).toBe(1);
  expect(overview.processes!.items[0]!.steps).toEqual([{ step: 'Write', process }]);
});
test('No process', () => {
  expect(skillsOverview(skills([item('a')])).processes).toBeUndefined();
});
test('The skills modules come in order', () => {
  const github = { name: 'GitHub', href: 'software/github/' };
  const overview = skillsOverview(skills([item('a', { software: [github], usedIn: [{ step: 'Write', process: { title: 'P', href: 'processes/p/' } }] })], [{ title: 'L', slug: 'l', stops: [1, 2] }]));
  expect(names(overview)).toEqual(['marketplaces', 'software', 'journeys', 'processes']);
});
test('A set with no item has no module', () => {
  expect(names(skillsOverview(skills([])))).toEqual([]);
});
