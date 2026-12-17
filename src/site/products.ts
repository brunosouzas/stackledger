/** The Products division's data (catalogue-site spec: Products division pages, Product names and order,
 * Products page, Product page content, Plugins of a product, Family page content, Product of a component,
 * Links on item pages; skills-site spec: Product that ships a skill). Called by prepareBuild in
 * src/site/build.ts after the skill set and the named maps, because it joins both: the plugins of a
 * product's marketplace and the map of a family. Pure: no I/O.
 *
 * Why this shape: pages import no catalogue code, so every text, link and list is prepared here. Only the
 * valid systems and domains (the full view's) take part; a reference to anything else was warned about by
 * `validate` and leaves the item without a product or family. A link is shown only when `readLinks` accepts
 * it, the same reader `validate` warns with, so the build's URL allow-list and the pages agree.
 */
import { compareText } from '../identity.js';
import { readLinks, type EntityLink } from '../links.js';
import { CHANNEL_KEY, MAP_KEY, MARKETPLACE_KEY, SPDX_KEY, lowerAscii, parseChannels, targetName } from '../product.js';
import { cleanText } from '../skills/metro.js';
import type { SkillSet } from '../skills/source.js';
import type { Catalogue } from '../validate.js';
import { applyView, resolveHidden } from '../views.js';
import { productModulesPlaced, type Placed } from './home.js';
import { displayOwner } from './owners.js';
import { itemHref, type SkillsData } from './skills-data.js';
import type { ComponentPage, LicencePage, SiteData, SoftwareRow } from './data.js';
import type { NamedMapPage } from './named-maps.js';
import type { ProcessesData, ProcessRef } from './processes.js';

/** A link of an item page as shown: its text is its title, else its URL's host. */
export interface ShownLink { url: string; text: string; icon?: EntityLink['icon'] }
export interface ProductRef { title: string; href: string }
export interface PluginItem { name: string; kind: string; href: string }
export interface ProductPage extends ProductRef {
  name: string; slug: string; description?: string; owner: string;
  family?: ProductRef; channels: string[]; spdx?: string; links: ShownLink[];
  /** The processes the product follows, joined by the build (src/site/processes.ts). */
  follows?: ProcessRef[];
  parts: (ProductRef & { name: string; type: string; lifecycle: string })[];
  /** The marketplace the product ships, as written; `title` and `plugins` only when the skill set holds it. */
  marketplace?: { name: string; title?: string; plugins: { name: string; items: PluginItem[] }[] };
}
export interface FamilyPage extends ProductRef {
  name: string; slug: string; description?: string; owner: string; links: ShownLink[];
  products: (ProductRef & { channels: string[] })[];
  /** The named map the family draws, by its page's slug (site.maps); absent when it names none. */
  map?: { slug: string; title: string; href: string };
}
export interface Counted { name: string; count: number }
export interface ProductsData {
  products: ProductPage[]; families: FamilyPage[];
  /** The Families module of /products/: each family with its number of products. */
  familyList: (ProductRef & { count: number })[];
  channels: Counted[]; spdx: Counted[];
  /** The modules of /products/ and their places in the grid at 4, 2 and 1 columns. */
  placed: Placed<'families' | 'products' | 'channels' | 'published'>[];
}

type Item = { metadata: { name: string; title?: string | undefined; description?: string | undefined; annotations?: Record<string, string> | undefined }; spec: { owner: string } & Record<string, unknown> };
const shownName = (item: Pick<Item, 'metadata'>): string => cleanText(item.metadata.title ?? item.metadata.name) || item.metadata.name;
const byShownName = <T extends { title: string; name: string }>(one: T, two: T): number =>
  compareText(one.title.toLowerCase(), two.title.toLowerCase()) || compareText(one.name, two.name);
const byCount = (one: Counted, two: Counted): number => two.count - one.count || compareText(one.name, two.name);

/** The links of an item as the page shows them; a title with nothing left after cleanText falls back to the URL's host. */
export function shownLinks(metadata: unknown): ShownLink[] {
  const value = metadata !== null && typeof metadata === 'object' ? (metadata as { links?: unknown }).links : undefined;
  return readLinks(value).links.map(link => {
    let host = link.url;
    try { host = new URL(link.url).hostname; } catch { /* the URL passed the link rule, so this does not happen */ }
    return { url: link.url, text: cleanText(link.title ?? '').trim() || host, ...(link.icon ? { icon: link.icon } : {}) };
  });
}

function counted(values: string[]): Counted[] {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts].map(([name, count]) => ({ name, count })).sort(byCount);
}

/** The Products data of a catalogue; undefined without a valid system (no division, no pages). */
export function buildProducts(catalogue: Catalogue, owners: ReadonlyMap<string, string>, maps: readonly NamedMapPage[], set?: Pick<SkillSet, 'skills' | 'agents'>, skills?: SkillsData): ProductsData | undefined {
  const view = applyView(catalogue.served, 'full', resolveHidden(catalogue));
  if (!view.systems.length) return undefined;
  const annotation = (item: Item, key: string): string | undefined => item.metadata.annotations?.[key];
  const domainsByName = new Map(view.domains.map(domain => [domain.metadata.name.toLowerCase(), domain]));
  const familyHref = (name: string) => `families/${name.toLowerCase()}/`, productHref = (name: string) => `products/${name.toLowerCase()}/`;
  // The skill set's plugin items by lower-cased marketplace name, with the page of each.
  const rows = new Map((skills?.rows ?? []).map(row => [row.href, row]));
  const shipped = new Map<string, { title: string; items: { plugin: string; item: PluginItem }[] }>();
  for (const found of [...(set?.skills ?? []), ...(set?.agents ?? [])]) {
    if (found.plugin === undefined || !found.marketplace) continue;
    const kind = 'kind' in found ? found.kind : 'agent', href = itemHref(kind, found.name);
    const entry = shipped.get(lowerAscii(found.marketplace)) ?? { title: rows.get(href)?.marketplace || found.marketplace, items: [] };
    entry.items.push({ plugin: found.plugin, item: { name: cleanText(found.plain), kind, href } });
    shipped.set(lowerAscii(found.marketplace), entry);
  }
  const plugins = (market: string) => {
    const entry = shipped.get(lowerAscii(market));
    if (!entry) return {};
    const byPlugin = new Map<string, PluginItem[]>();
    for (const { plugin, item } of entry.items) byPlugin.set(plugin, [...(byPlugin.get(plugin) ?? []), item]);
    const kinds = ['skill', 'playbook', 'agent'];
    return { title: entry.title, plugins: [...byPlugin].sort((one, two) => compareText(one[0], two[0])).map(([name, items]) => ({ name: cleanText(name),
      items: items.sort((one, two) => kinds.indexOf(one.kind) - kinds.indexOf(two.kind) || compareText(one.name, two.name)) })) };
  };
  const systems = view.systems.map(system => {
    const family = domainsByName.get(targetName(system.spec.domain, 'domain') ?? '');
    return { system, family };
  });
  const partsOf = (name: string) => view.components.filter(component => targetName(component.spec.system, 'system') === name.toLowerCase())
    .map(component => ({ name: component.metadata.name, title: shownName(component), href: `software/${component.metadata.name.toLowerCase()}/`, type: component.spec.type, lifecycle: component.spec.lifecycle }))
    .sort(byShownName);
  const channelsOf = (system: Item) => { const value = annotation(system, CHANNEL_KEY); return value === undefined ? [] : parseChannels(value) ?? []; };
  const products: ProductPage[] = systems.map(({ system, family }) => {
    const market = annotation(system, MARKETPLACE_KEY), spdx = annotation(system, SPDX_KEY);
    return {
      name: system.metadata.name, slug: system.metadata.name.toLowerCase(), title: shownName(system), href: productHref(system.metadata.name),
      ...(system.metadata.description === undefined ? {} : { description: cleanText(system.metadata.description) }),
      owner: displayOwner(owners, system.spec.owner),
      ...(family ? { family: { title: shownName(family), href: familyHref(family.metadata.name) } } : {}),
      channels: channelsOf(system), ...(spdx === undefined ? {} : { spdx }), links: shownLinks(system.metadata),
      parts: partsOf(system.metadata.name),
      ...(market === undefined ? {} : { marketplace: { name: market, ...plugins(market) } as NonNullable<ProductPage['marketplace']> }),
    };
  }).sort(byShownName);
  const mapPages = new Map(maps.map(map => [map.slug, map]));
  const families: FamilyPage[] = view.domains.map(domain => {
    const mine = systems.filter(({ family }) => family?.metadata.name.toLowerCase() === domain.metadata.name.toLowerCase());
    const mapName = annotation(domain, MAP_KEY), page = mapName === undefined ? undefined : mapPages.get(lowerAscii(mapName));
    return {
      name: domain.metadata.name, slug: domain.metadata.name.toLowerCase(), title: shownName(domain), href: familyHref(domain.metadata.name),
      ...(domain.metadata.description === undefined ? {} : { description: cleanText(domain.metadata.description) }),
      owner: displayOwner(owners, domain.spec.owner), links: shownLinks(domain.metadata),
      products: mine.map(({ system }) => ({ name: system.metadata.name, title: shownName(system), href: productHref(system.metadata.name), channels: channelsOf(system) })).sort(byShownName)
        .map(({ title, href, channels }) => ({ title, href, channels })),
      ...(page ? { map: { slug: page.slug, title: page.title, href: page.href } } : {}),
    };
  }).sort(byShownName);
  const familyList = families.map(family => ({ title: family.title, href: family.href, count: family.products.length }));
  const channels = counted(products.flatMap(product => product.channels)), spdx = counted(products.flatMap(product => product.spdx === undefined ? [] : [product.spdx]));
  // A module with nothing to show is not drawn (Products page).
  const drawn = (['families', 'products', 'channels', 'published'] as const).filter(name => name === 'products' || (name === 'families' ? familyList.length : name === 'channels' ? channels.length : spdx.length) > 0);
  return { products, families, familyList, channels, spdx, placed: productModulesPlaced(drawn) as ProductsData['placed'] };
}

/** The product of each component that is a part of one, by component slug. */
function productOf(products: ProductsData): Map<string, ProductRef> {
  const found = new Map<string, ProductRef>();
  for (const product of products.products) for (const part of product.parts) found.set(part.name.toLowerCase(), { title: product.title, href: product.href });
  return found;
}

/** Add the product of each component to its page and its list row (Product of a component on the site). */
export function withProductOfComponents<T extends { components: ComponentPage[]; rows: SoftwareRow[] }>(site: T, products: ProductsData | undefined): T {
  if (!products) return site;
  const of = productOf(products);
  return {
    ...site,
    components: site.components.map(page => { const product = of.get(page.slug); return product ? { ...page, product } : page; }),
    rows: site.rows.map(row => { const product = row.kind === 'component' ? of.get(row.href.split('/')[1]!) : undefined; return product ? { ...row, product } : row; }),
  };
}

/** Add `shippedBy` to the skill, playbook and agent pages of a marketplace a product ships, ordered by title. */
export function withShippedBy(skills: SkillsData | undefined, products: ProductsData | undefined, set?: Pick<SkillSet, 'skills' | 'agents'>): SkillsData | undefined {
  if (!skills || !products || !set) return skills;
  const byMarket = new Map<string, ProductRef[]>();
  for (const product of products.products) if (product.marketplace) byMarket.set(lowerAscii(product.marketplace.name), [...(byMarket.get(lowerAscii(product.marketplace.name)) ?? []), { title: product.title, href: product.href }]);
  if (!byMarket.size) return skills;
  const market = new Map<string, string>();
  for (const found of [...set.skills, ...set.agents]) if (found.plugin !== undefined && found.marketplace) market.set(itemHref('kind' in found ? found.kind : 'agent', found.name), lowerAscii(found.marketplace));
  const items = skills.items.map(item => {
    const shipping = byMarket.get(market.get(item.href) ?? '');
    return shipping ? { ...item, shippedBy: [...shipping].sort((one, two) => compareText(one.title.toLowerCase(), two.title.toLowerCase()) || compareText(one.href, two.href)) } : item;
  });
  return { ...skills, items };
}

/** The shown link URLs of every item page, by output file (site-security, Item links on item pages). */
export function itemLinkUrls(site: Pick<SiteData, 'components' | 'licences'> & { products?: ProductsData; processes?: ProcessesData }): Map<string, string[]> {
  const found = new Map<string, string[]>();
  const add = (href: string, links: readonly ShownLink[] | undefined) => { if (links?.length) found.set(`${href}index.html`, links.map(link => link.url)); };
  for (const page of site.components) add(`software/${page.slug}/`, (page as ComponentPage & { links?: ShownLink[] }).links);
  for (const page of site.licences) add(`licences/${page.slug}/`, (page as LicencePage & { links?: ShownLink[] }).links);
  for (const product of site.products?.products ?? []) add(product.href, product.links);
  for (const family of site.products?.families ?? []) add(family.href, family.links);
  // A process's link source is allowed on its own page only (site-security, Item links on item pages).
  for (const process of site.processes?.processes ?? []) if (process.source.url) found.set(`${process.href}index.html`, [process.source.url]);
  return found;
}
