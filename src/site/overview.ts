/** The overview pages' data (catalogue-site spec: Software overview page, Cost by owner and zone, Most depended on,
 * Missing fields, Journeys and maps; skills-site spec: Skills overview page, Marketplaces module, Software the
 * skills need, Skill journeys module, Skills in processes module). Called by prepareBuild in src/site/build.ts
 * once every join is done, because it reads the report, the removal impact, the journeys and maps, the skills'
 * links to software, their marketplaces' products and the processes' steps. Pure: no I/O.
 *
 * Why this shape: pages import no catalogue code, so every text, link and list is prepared here, from what the
 * build already computed (design 2): no new graph or report function. A module with nothing to show is not
 * drawn, and the drawn ones are placed with `place()` as the products grid is (design 3).
 */
import { compareText } from '../identity.js';
import { place, type Placed } from './home.js';
import type { ComponentPage, Link, MoneyRow, ReportPage } from './data.js';
import type { LineSummary } from './data.js';
import type { NamedMapPage } from './named-maps.js';
import type { ProcessRef } from './processes.js';
import type { SkillsData } from './skills-data.js';

/** Lists show at most this many entries, then `<n> more` (Implicit requirements: Limits). */
export const OVERVIEW_LIMIT = 5;

export interface CostGroup { label: string; synthetic: boolean; amounts: string[]; incomplete: number }
export interface CostModule { groupings: { key: 'owner' | 'zone'; title: string; column: string; groups: CostGroup[] }[] }
export interface DependedOn { title: string; href: string; word: string }
export interface MissingModule { count: number; items: { title: string; href?: string; unknown: string }[] }
export interface JourneyRow { title: string; href: string; stops: number }
export interface MapRow { title: string; href: string; lines: number }
export interface JourneysModule { journeys: JourneyRow[]; journeysMore: number; maps: MapRow[]; mapsMore: number; hasMaps: boolean }
export interface SoftwareOverview {
  cost?: CostModule;
  depended?: { items: DependedOn[]; more: number };
  missing?: MissingModule;
  journeys?: JourneysModule;
  placed: Placed<string>[];
}

export interface MarketplaceRow { title: string; plugins: number; items: number; shippedBy: { title: string; href: string }[] }
export interface NeededRow { title: string; href: string; items: number }
export interface SkillJourneyRow { title: string; href: string; stops: number; components: number }
export interface UsedRow { name: string; kind: string; href: string; steps: { step: string; process: ProcessRef }[] }
export interface SkillsOverview {
  marketplaces?: { items: MarketplaceRow[]; loose: number };
  software?: { items: NeededRow[]; more: number };
  journeys?: { items: SkillJourneyRow[]; more: number };
  processes?: { items: UsedRow[]; more: number };
  placed: Placed<string>[];
}
export interface OverviewData { software: SoftwareOverview; skills?: SkillsOverview }

const lower = (text: string): string => text.toLowerCase();
const byTextLower = (one: string, two: string): number => compareText(lower(one), lower(two)) || compareText(one, two);
const capped = <T>(items: readonly T[]): { items: T[]; more: number } => ({ items: items.slice(0, OVERVIEW_LIMIT), more: Math.max(0, items.length - OVERVIEW_LIMIT) });

/** What a group costs per month: each currency's amount as /reports/ shows it, or `—` when no complete licence adds to it. */
function amountsOf(rows: readonly MoneyRow[]): string[] {
  const amounts = rows.filter(row => row.monthly !== '—').map(row => `${row.monthly} ${row.currency}`);
  return amounts.length ? amounts : ['—'];
}

function costModule(report: ReportPage): CostModule | undefined {
  const groupings = report.groupings.filter(grouping => grouping.key !== 'payer' && grouping.groups.length > 0).map(grouping => ({
    key: grouping.key as 'owner' | 'zone', title: grouping.title, column: grouping.column,
    groups: grouping.groups.map(group => ({ label: group.label, synthetic: group.synthetic, amounts: amountsOf(group.rows), incomplete: group.rows.reduce((sum, row) => sum + row.incomplete, 0) })),
  }));
  return groupings.length ? { groupings } : undefined;
}

function dependedOn(components: readonly ComponentPage[]): SoftwareOverview['depended'] {
  const found = components.filter(page => page.impact.dependants.length > 0)
    .sort((one, two) => two.impact.dependants.length - one.impact.dependants.length || compareText(one.name, two.name));
  if (!found.length) return undefined;
  const shown = capped(found);
  return {
    items: shown.items.map(page => {
      const count = page.impact.dependants.length, cut = page.impact.truncated ? '+' : '';
      return { title: page.title, href: `software/${page.slug}/`, word: `${count}${cut} ${count === 1 && !cut ? 'depends' : 'depend'} on it` };
    }),
    more: shown.more,
  };
}

/** The software overview: the modules in order, each only when it has something to show. */
export function softwareOverview(site: { report: ReportPage; components: readonly ComponentPage[]; journeys: readonly LineSummary[]; maps?: readonly NamedMapPage[] }): SoftwareOverview {
  const cost = costModule(site.report), depended = dependedOn(site.components);
  const incomplete = site.report.incomplete;
  const missing = incomplete.length ? { count: incomplete.length, items: incomplete.map((entry: Link & { unknown: string }) => ({ title: entry.title, ...(entry.href === undefined ? {} : { href: entry.href }), unknown: entry.unknown })) } : undefined;
  const maps = [...(site.maps ?? [])].sort((one, two) => byTextLower(one.title, two.title) || compareText(one.name, two.name));
  const journeys = site.journeys.length || maps.length ? (() => {
    const shownJourneys = capped(site.journeys), shownMaps = capped(maps);
    return { journeys: shownJourneys.items.map(line => ({ title: line.title, href: line.href, stops: line.stops })), journeysMore: shownJourneys.more,
      maps: shownMaps.items.map(map => ({ title: map.title, href: map.href, lines: map.lineCount })), mapsMore: shownMaps.more, hasMaps: maps.length > 0 };
  })() : undefined;
  const drawn = [['cost', cost], ['depended', depended], ['missing', missing], ['journeys', journeys]].filter(([, value]) => value !== undefined).map(([name]) => name as string);
  return { ...(cost ? { cost } : {}), ...(depended ? { depended } : {}), ...(missing ? { missing } : {}), ...(journeys ? { journeys } : {}), placed: place(drawn, () => [1, 1]) };
}

/** The skills overview: marketplaces, software, journeys, then processes. */
export function skillsOverview(skills: SkillsData, components: readonly ComponentPage[] = []): SkillsOverview {
  // The tie-break of the software module is the component's `metadata.name`, as "Most depended on" orders it.
  const nameOf = new Map(components.map(page => [`software/${page.slug}/`, page.name]));
  // Marketplaces by the title the Skills list shows, ignoring case; loose items apart.
  const markets = new Map<string, { title: string; plugins: Set<string>; items: number; shippedBy: { title: string; href: string }[] }>();
  let loose = 0;
  for (const item of skills.items) {
    if (!item.marketplace) { loose++; continue; }
    const entry = markets.get(item.marketplace) ?? { title: item.marketplace, plugins: new Set<string>(), items: 0, shippedBy: item.shippedBy ?? [] };
    entry.plugins.add(item.plugin ?? '');
    entry.items++;
    markets.set(item.marketplace, entry);
  }
  const marketRows = [...markets.values()].sort((one, two) => byTextLower(one.title, two.title))
    .map(entry => ({ title: entry.title, plugins: entry.plugins.size, items: entry.items, shippedBy: entry.shippedBy }));
  const marketplaces = marketRows.length || loose ? { items: marketRows, loose } : undefined;

  // Components named by skills and playbooks; a name that matches no component has no link and is not counted.
  const needed = new Map<string, NeededRow>();
  for (const item of skills.items) {
    if (item.kind === 'agent') continue;
    for (const href of new Set((item.software ?? []).flatMap(link => link.href ? [link.href] : []))) {
      const title = item.software!.find(link => link.href === href)!.name;
      const row = needed.get(href) ?? { title, href, items: 0 };
      row.items++;
      needed.set(href, row);
    }
  }
  const neededRows = [...needed.values()].sort((one, two) => two.items - one.items || compareText(nameOf.get(one.href) ?? one.title, nameOf.get(two.href) ?? two.title));
  const software = neededRows.length ? capped(neededRows) : undefined;

  const lines = skills.map.empty ? [] : skills.map.lines;
  const journeys = lines.length ? capped(lines.map(line => ({ title: line.title, href: `skill-map/#journey-${line.slug}`, stops: line.stops.length, components: line.followedBy?.length ?? 0 }))) : undefined;

  const used = skills.items.filter(item => item.usedIn?.length)
    .sort((one, two) => byTextLower(one.name, two.name) || compareText(one.kind, two.kind))
    .map(item => ({ name: item.name, kind: item.kind, href: item.href, steps: item.usedIn! }));
  const processes = used.length ? capped(used) : undefined;

  const drawn = [['marketplaces', marketplaces], ['software', software], ['journeys', journeys], ['processes', processes]].filter(([, value]) => value !== undefined).map(([name]) => name as string);
  return { ...(marketplaces ? { marketplaces } : {}), ...(software ? { software } : {}), ...(journeys ? { journeys } : {}), ...(processes ? { processes } : {}), placed: place(drawn, () => [1, 1]) };
}

/** Both overviews of a built site; the skills one only with a skill set. */
export function buildOverview(site: { report: ReportPage; components: readonly ComponentPage[]; journeys: readonly LineSummary[]; maps?: readonly NamedMapPage[]; skills?: SkillsData }): OverviewData {
  return { software: softwareOverview(site), ...(site.skills ? { skills: skillsOverview(site.skills, site.components) } : {}) };
}
