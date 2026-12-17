/** The Workbench home (catalogue-site: Needs attention, Needs attention order, Cost and renewals modules,
 * Home grid, Workbench module, Home module links; design §3 and §4 of the change workbench-layout).
 *
 * Why: the home is a board of modules, each answering one question; it opens with what needs a decision.
 * buildHome() takes the report page, the deprecated components still depended on, the map and the skill
 * set, and gives each module its data, its state and its place in the grid at 4, 2 and 1 columns. The
 * template only writes what this gives. Pure functions, no I/O.
 *
 * Placement: placeModules() emulates the browser's sparse grid auto-placement (grid-auto-flow: row), so
 * the classes it gives (column and row spans per breakpoint) are drawn where it says, and stretches the
 * last module of a row that would be left short, so the grid closes with no hole.
 */
import { el, stateSign, toSvg, tokens } from '@brunosouzas/signwright';
import type { HomeLink, Link, MoneyRow, ReportPage, ReportRenewal } from './data.js';
import type { SkillsData } from './skills-data.js';
import type { ProductRef, ProductsData } from './products.js';
import type { ProcessRef, ProcessesData } from './processes.js';

export type State = 'healthy' | 'transitional' | 'blocked' | 'failure';
export const STATES: readonly State[] = ['healthy', 'transitional', 'blocked', 'failure'];

export type AttentionKind = 'overdue' | 'incomplete' | 'renews' | 'deprecated';
const ATTENTION: Record<AttentionKind, { state: State; word: string }> = {
  overdue: { state: 'failure', word: 'Overdue' },
  incomplete: { state: 'blocked', word: 'Incomplete' },
  renews: { state: 'transitional', word: 'Renews' },
  deprecated: { state: 'transitional', word: 'Deprecated' },
};
export const ATTENTION_LIMIT = 8;
export const RENEWALS_LIMIT = 5;
export const NOTHING_NEEDS_ATTENTION = 'Nothing needs attention';

export interface AttentionItem extends Link { kind: AttentionKind; state: State; word: string; date?: string }
export interface Attention { state: State; word: string; items: AttentionItem[]; more: number }
export interface Cost { state: State; word: string; rows: MoneyRow[] }
export interface Renewals { state: State; word: string; items: (ReportRenewal & { overdue: boolean })[]; more: number; calendar: string }
export interface SoftwareCounts { components: number; licences: number; journeys: number }
export interface SkillsCounts { skills: number; playbooks: number; agents: number; rules: number; journeys: number; marketplaces: number; map: boolean }

export type ModuleName = 'attention' | 'map' | 'cost' | 'renewals' | 'software' | 'skills' | 'products' | 'processes' | 'links';
export const MODULE_ORDER: readonly ModuleName[] = ['attention', 'map', 'cost', 'renewals', 'software', 'skills', 'products', 'processes', 'links'];
/** The most products the home module lists. */
export const HOME_PRODUCTS = 5;
/** The products module: the numbers of products and families and the first products by shown name (catalogue-site, Products module). */
export interface ProductsModule { products: number; families: number; items: ProductRef[] }
/** The processes module: the numbers of processes and gates, the coverage state and the first processes by shown name
 * (catalogue-site, Processes module). The state is `healthy` with no coverage gap, else `transitional`. */
export interface ProcessesModule { processes: number; gates: number; state: State; word: string; items: ProcessRef[] }
export const HOME_PROCESSES = 5;
export type Columns = 4 | 2 | 1;
export const COLUMN_COUNTS: readonly Columns[] = [4, 2, 1];
/** One module's box in the grid, counted from 1 like CSS grid lines. */
export interface Box<M extends string = ModuleName> { module: M; row: number; column: number; width: number; height: number }
/** A module as the template writes it: its classes (spans per breakpoint) and its boxes, for the tests. */
export interface Placed<M extends string = ModuleName> { module: M; classes: string; boxes: Record<Columns, Box<M>> }

export interface HomeModules {
  attention: Attention;
  cost?: Cost;
  renewals?: Renewals;
  /** A line is drawn: the template draws the map without its backdrop (FullSiteData.homeMap, else map). */
  map: boolean;
  software: SoftwareCounts;
  skills?: SkillsCounts;
  products?: ProductsModule;
  processes?: ProcessesModule;
  links: boolean;
  /** One inline badge per state (design §4), written before the module's visible word. */
  badges: Record<State, string>;
  placed: Placed[];
}

export interface HomeInput {
  report: ReportPage;
  /** Deprecated components a served component lists directly in spec.dependsOn, by name. */
  deprecated: Link[];
  /** A line of the software map is drawn. */
  map: boolean;
  software: SoftwareCounts;
  /** Licences in the catalogue: the cost and renewals modules need one. */
  licences: number;
  skills?: SkillsData;
  products?: ProductsData;
  processes?: ProcessesData;
  links: readonly HomeLink[];
}

/** The attention module: overdue, incomplete, renewals in the window, deprecated in use; each licence once. */
export function attention(report: ReportPage, deprecated: readonly Link[]): Attention {
  const seen = new Set<string>();
  const items: AttentionItem[] = [];
  const add = (kind: AttentionKind, link: Link, date?: string) => {
    if (seen.has(link.ref)) return;
    seen.add(link.ref);
    items.push({ ref: link.ref, title: link.title, ...(link.href === undefined ? {} : { href: link.href }), kind, ...ATTENTION[kind], ...(date === undefined ? {} : { date }) });
  };
  // The report orders renewals by date then reference; the home keeps that order.
  for (const entry of report.overdue) add('overdue', entry, entry.date);
  for (const entry of [...report.incomplete].sort((one, two) => compareText(one.title, two.title) || compareText(one.ref, two.ref))) add('incomplete', entry);
  for (const entry of report.renewals) add('renews', entry, entry.date);
  for (const entry of [...deprecated].sort((one, two) => compareText(one.ref, two.ref))) add('deprecated', entry);
  const first = items[0];
  return {
    state: first ? first.state : 'healthy',
    word: first ? first.word : NOTHING_NEEDS_ATTENTION,
    items: items.slice(0, ATTENTION_LIMIT),
    more: Math.max(0, items.length - ATTENTION_LIMIT),
  };
}

/** The cost module: the report's recurring rows per currency, never converted, and the incomplete count. */
export function cost(report: ReportPage): Cost {
  const incomplete = report.incomplete.length;
  return { state: incomplete ? 'blocked' : 'healthy', word: incomplete ? `${incomplete} incomplete` : 'Complete', rows: report.recurring };
}

/** The renewals module: the overdue renewals, then those in the window, at most 5, and the calendar. */
export function renewals(report: ReportPage): Renewals {
  const all = [...report.overdue.map(entry => ({ ...entry, overdue: true })), ...report.renewals.map(entry => ({ ...entry, overdue: false }))];
  const state: State = report.overdue.length ? 'failure' : report.renewals.length ? 'transitional' : 'healthy';
  return {
    state, word: state === 'failure' ? 'Overdue' : state === 'transitional' ? 'Renews' : 'Nothing renews',
    items: all.slice(0, RENEWALS_LIMIT), more: Math.max(0, all.length - RENEWALS_LIMIT), calendar: report.calendar,
  };
}

/** The skills module's counts: journeys are the skills map's lines, marketplaces the distinct named ones. */
export function skillsCounts(skills: SkillsData): SkillsCounts {
  const marketplaces = new Set(skills.items.map(item => item.marketplace).filter((name): name is string => Boolean(name)));
  return { ...skills.counts, journeys: skills.map.lines.length, marketplaces: marketplaces.size, map: !skills.map.empty };
}

/** A module's width and height at a column count (design §3), before a short row stretches it. */
function size(module: ModuleName, columns: Columns): [number, number] {
  if (columns === 1) return [1, 1];
  const wide: Record<ModuleName, [number, number]> = { attention: [2, 1], map: [2, 2], cost: [1, 1], renewals: [1, 1], software: [1, 1], skills: [1, 1], products: [1, 1], processes: [1, 1], links: [2, 1] };
  const [width, height] = wide[module];
  return [Math.min(width, columns), height];
}

/** Each module's box at one column count: sparse auto-placement in order, the last module of a short row stretched. */
export function placeModules<M extends string = ModuleName>(modules: readonly M[], columns: Columns, sizeOf: (module: M, columns: Columns) => [number, number] = size as unknown as (module: M, columns: Columns) => [number, number]): Box<M>[] {
  const taken = new Set<string>();
  const key = (row: number, column: number) => `${row}:${column}`;
  const free = (row: number, column: number, width: number, height: number) => {
    if (column + width - 1 > columns) return false;
    for (let r = row; r < row + height; r++) for (let c = column; c < column + width; c++) if (taken.has(key(r, c))) return false;
    return true;
  };
  const boxes: Box<M>[] = [];
  let cursorRow = 1, cursorColumn = 1;
  for (const module of modules) {
    const [width, height] = sizeOf(module, columns);
    let row = cursorRow, column = cursorColumn;
    while (!free(row, column, width, height)) {
      column++;
      if (column > columns) { row++; column = 1; }
    }
    for (let r = row; r < row + height; r++) for (let c = column; c < column + width; c++) taken.add(key(r, c));
    boxes.push({ module, row, column, width, height });
    cursorRow = row; cursorColumn = column + width;
    if (cursorColumn > columns) { cursorRow++; cursorColumn = 1; }
  }
  // Close every row: the free cells right of a row's last box go to that box, when the box is one row high
  // (a stretched two-row box would open a hole below). A row's free cells always sit after its last box,
  // because the boxes are placed in order and the cursor never goes back.
  const rows = Math.max(0, ...boxes.map(box => box.row + box.height - 1));
  for (let row = 1; row <= rows; row++) {
    const inRow = boxes.filter(box => box.row === row && box.height === 1).sort((one, two) => one.column - two.column);
    const last = inRow[inRow.length - 1];
    if (!last) continue;
    let end = last.column + last.width;
    while (end <= columns && !taken.has(key(row, end))) { taken.add(key(row, end)); last.width++; end++; }
  }
  return boxes;
}

/** The modules drawn, in order: a module without data is not drawn (design §3, its table). */
export function modulesDrawn(input: Pick<HomeModules, 'map' | 'cost' | 'skills' | 'products' | 'processes' | 'links'>): ModuleName[] {
  return MODULE_ORDER.filter(module => {
    switch (module) {
      case 'map': return input.map;
      case 'cost': case 'renewals': return input.cost !== undefined;
      case 'skills': return input.skills !== undefined;
      case 'products': return input.products !== undefined;
      case 'processes': return input.processes !== undefined;
      case 'links': return input.links;
      default: return true;
    }
  });
}

/** The classes of a placed module: its spans at 4 and 2 columns (one column has none). */
function classes(boxes: Record<Columns, Box<string>>): string {
  return [`w4-${boxes[4].width}`, `h4-${boxes[4].height}`, `w2-${boxes[2].width}`, `h2-${boxes[2].height}`].join(' ');
}

export function place<M extends string = ModuleName>(modules: readonly M[], sizeOf?: (module: M, columns: Columns) => [number, number]): Placed<M>[] {
  const at = Object.fromEntries(COLUMN_COUNTS.map(columns => [columns, placeModules(modules, columns, sizeOf)])) as Record<Columns, Box<M>[]>;
  return modules.map((module, i) => {
    const boxes = { 4: at[4][i]!, 2: at[2][i]!, 1: at[1][i]! };
    return { module, classes: classes(boxes), boxes };
  });
}

/** The products module's data: its counts and the first products (the data lists them by shown name already). */
export function productsModule(products: ProductsData): ProductsModule {
  return { products: products.products.length, families: products.families.length, items: products.products.slice(0, HOME_PRODUCTS).map(({ title, href }) => ({ title, href })) };
}

/** The processes module's data: counts, the coverage state ("All declared", "1 gap" or "<n> gaps") and the first processes (listed by shown name already). */
export function processesModule(processes: ProcessesData): ProcessesModule {
  const gaps = processes.coverage.length;
  return { processes: processes.processes.length, gates: processes.gates.length, state: gaps ? 'transitional' : 'healthy',
    word: gaps === 0 ? 'All declared' : gaps === 1 ? '1 gap' : `${gaps} gaps`,
    items: processes.processes.slice(0, HOME_PROCESSES).map(({ title, href }) => ({ title, href })) };
}

/** The modules of /products/: families, products, channels and published under, each one cell, the last stretched to close its row. */
export function productModulesPlaced(modules: readonly string[]): Placed<string>[] { return place(modules, () => [1, 1]); }

/** One state badge: a disc of the state's colour beside the package's stateSign, hidden from assistive technology. */
export function stateBadge(state: State): string {
  const sign = stateSign({ kind: state, cx: 29, cy: 10, r: 9 });
  return toSvg(el('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 40 20', width: 40, height: 20, class: 'state-badge', 'aria-hidden': 'true', focusable: 'false' },
    el('circle', { cx: 9, cy: 10, r: 7, fill: tokens.color.state[state], stroke: tokens.color.ink, 'stroke-width': 2 }),
    ...sign.body));
}

export function buildHome(input: HomeInput): HomeModules {
  const hasLicences = input.licences > 0;
  const parts = {
    attention: attention(input.report, input.deprecated),
    ...(hasLicences ? { cost: cost(input.report), renewals: renewals(input.report) } : {}),
    map: input.map,
    software: input.software,
    ...(input.skills ? { skills: skillsCounts(input.skills) } : {}),
    ...(input.products ? { products: productsModule(input.products) } : {}),
    ...(input.processes ? { processes: processesModule(input.processes) } : {}),
    links: input.links.length > 0,
  };
  return { ...parts, badges: Object.fromEntries(STATES.map(state => [state, stateBadge(state)])) as Record<State, string>, placed: place(modulesDrawn(parts)) };
}

function compareText(one: string, two: string): number {
  return one < two ? -1 : one > two ? 1 : 0;
}
