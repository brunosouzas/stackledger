/** The Processes division's data (catalogue-site spec: Processes division pages, Processes module, Processes page,
 * Process coverage, Process page content, The path, Processes on item pages, Process names and order; skills-site
 * spec: Steps that use a skill; build-command spec: Processes build report). Called by prepareBuild in
 * src/site/build.ts after the skill set and the products, because it joins both: the skill items a step uses and
 * the products that follow a process. Pure: no I/O.
 *
 * Why this shape: pages import no catalogue code, so every text, link and list is prepared here. Only the valid
 * processes (the full view's) take part. The path is drawn from the steps with signwright's `flow` format, never
 * written in the catalogue (design 2): one lane, rows of up to 4, a gate's step as a decision node. The coverage
 * is computed from what the catalogue declares and never stored (design 5).
 */
import { coverTree, toSvg, validateCoverSpec } from '@brunosouzas/signwright';
import { withoutControls } from '../control.js';
import { compareText } from '../identity.js';
import { declaredProcesses } from '../discovery/annotations.js';
import { lowerAscii } from '../product.js';
import type { SetItem } from '../skills/lines.js';
import { cleanText } from '../skills/metro.js';
import { lookupIn, parseSkillRef } from '../skills/refs.js';
import type { Catalogue } from '../validate.js';
import { applyView, resolveHidden } from '../views.js';
import { place, type Placed } from './home.js';
import { displayOwner } from './owners.js';
import { itemHref, type SkillsData } from './skills-data.js';
import type { ComponentPage } from './data.js';
import type { ProductsData } from './products.js';

export interface ProcessRef { title: string; href: string }
export interface UsedIn { step: string; process: ProcessRef }
export interface UseRef { title: string; kind: 'component' | 'skill' | 'playbook' | 'agent'; href?: string }
export interface GateRow { process: ProcessRef; step: number; stepName: string; role: string; decides: string }
export interface StepRow { number: number; name: string; gate?: { role: string; decides: string }; uses: UseRef[] }
/** The drawings of a path: the wide pair from 1024 px, the standing pair below; each a light and a dark one. */
export interface PathDrawing { wide: { light: string; dark: string }; standing: { light: string; dark: string } }
export interface ProcessPage extends ProcessRef {
  name: string; slug: string; summary: string; owner: string; lifecycle: string;
  /** A skill source links its page when the build has a skill set; a link source holds its URL and shows its host. */
  source: { text: string; href?: string; url?: string };
  steps: StepRow[];
  /** The path's drawings; absent when signwright refused the flow, and the page shows the list alone. */
  path?: PathDrawing;
  gates: GateRow[];
  software: { title: string; href?: string; impact: number; truncated: boolean }[];
  skills: UseRef[];
  followers: ProcessRef[];
}
export interface ProcessRow extends ProcessRef { lifecycle: string; steps: number; followers: number }
export type CoverageEntry =
  | { kind: 'product'; item: ProcessRef }
  | { kind: 'process'; process: ProcessRef }
  | { kind: 'follower'; item: ProcessRef; process: ProcessRef };
export interface ProcessesData {
  processes: ProcessPage[];
  list: ProcessRow[];
  gates: GateRow[];
  coverage: CoverageEntry[];
  /** The modules of /processes/ and their places in the grid at 4, 2 and 1 columns. */
  placed: Placed<string>[];
}

const MAIN_ROW = 4;
export const PATH_ID = 'process-path';

const shownName = (item: { metadata: { name: string; title?: string | undefined } }): string => cleanText(item.metadata.title ?? item.metadata.name) || item.metadata.name;
const byShownName = <T extends { title: string }>(one: T, two: T): number => compareText(one.title.toLowerCase(), two.title.toLowerCase());
const processHref = (name: string) => `processes/${name.toLowerCase()}/`;

/** The flow of a process: its steps in order in one lane, rows of up to 4, a gate's step as a decision node.
 * Backticks are code markup to signwright, so the drawing writes `'` in their place; the page keeps the text. */
export function flowSpec(title: string, steps: readonly { name: string; gate: boolean }[]): Record<string, unknown> {
  const drawn = (text: string) => cleanText(text).replace(/`/g, "'");
  return {
    id: PATH_ID, format: 'flow', title: drawn(title), description: drawn(steps.map((step, i) => `${i + 1}. ${step.name}`).join(' ')),
    lanes: [{ id: 'steps' }],
    nodes: steps.map((step, i) => ({ id: `s${i}`, lane: 'steps', col: i % MAIN_ROW, row: Math.floor(i / MAIN_ROW), name: drawn(step.name), ...(step.gate ? { icon: 'decision' } : {}) })),
    links: steps.slice(1).map((_, i) => ({ from: `s${i}`, to: `s${i + 1}` })),
    main: steps.map((_, i) => `s${i}`),
  };
}

/** The four drawings of a flow, or the first problem signwright reports (it refuses a drawing that does not fit). */
export function drawPath(spec: Record<string, unknown>): { path: PathDrawing } | { problem: string } {
  const surfaces = ['light', 'dark'] as const, layouts = ['wide', 'standing'] as const;
  try {
    for (const layout of layouts) for (const surface of surfaces) {
      const problems = validateCoverSpec(spec as never, { layout, surface });
      if (problems.length) return { problem: withoutControls(String(problems[0]!.message)) };
    }
    const draw = (layout: typeof layouts[number], surface: typeof surfaces[number]) => toSvg(coverTree(spec as never, { layout, surface }));
    return { path: { wide: { light: draw('wide', 'light'), dark: draw('wide', 'dark') }, standing: { light: draw('standing', 'light'), dark: draw('standing', 'dark') } } };
  } catch (error) {
    return { problem: withoutControls(error instanceof Error ? error.message : 'the drawing failed') };
  }
}

interface Inputs {
  catalogue: Catalogue;
  owners: ReadonlyMap<string, string>;
  /** The skill set's items; undefined when no set is read (skill references show as text). */
  items?: readonly SetItem[] | undefined;
  skills?: SkillsData | undefined;
  components: readonly Pick<ComponentPage, 'slug' | 'impact'>[];
}

/** The Processes data of a catalogue and the build report's lines; undefined without a valid process (no division, no pages). */
export function buildProcesses(input: Inputs): { data: ProcessesData; notes: string[] } | undefined {
  const view = applyView(input.catalogue.served, 'full', resolveHidden(input.catalogue));
  if (!view.processes.length) return undefined;
  const lookup = input.items ? lookupIn(input.items) : undefined;
  const pageHrefs = new Set((input.skills?.items ?? []).map(item => item.href));
  const impacts = new Map(input.components.map(page => [page.slug, { count: page.impact.dependants.length, truncated: page.impact.truncated === true }]));
  const componentSlugs = new Map(view.components.map(component => [component.metadata.name.toLowerCase(), component]));

  /** A skill reference as shown: its item's page when the set holds it, else the text as written. */
  const skillUse = (value: string): UseRef | undefined => {
    const ref = parseSkillRef(value);
    if (!ref) return undefined;
    const found = lookup?.(ref);
    if (found && 'item' in found) {
      const href = itemHref(found.item.kind, found.item.name);
      return { title: cleanText(found.item.name), kind: found.item.kind, ...(pageHrefs.has(href) ? { href } : {}) };
    }
    return { title: cleanText(ref.name), kind: ref.kind };
  };
  const useOf = (value: string): UseRef | undefined => {
    const skill = skillUse(value);
    if (skill) return skill;
    const name = value.slice(value.indexOf(':') + 1).replace(/^default\//i, '').toLowerCase();
    const component = componentSlugs.get(name);
    return component ? { title: shownName(component), kind: 'component', href: `software/${name}/` } : { title: cleanText(name), kind: 'component' };
  };

  // Who follows each valid process, as the catalogue declares it: components and systems by their own annotation.
  const byName = new Map(view.processes.map(process => [lowerAscii(process.metadata.name), process]));
  const followersOf = new Map<string, ProcessRef[]>();
  const followed = (item: { metadata: { name: string; title?: string | undefined; annotations?: Record<string, string> | undefined } }, href: string, then: (process: string) => void) => {
    for (const written of declaredProcesses(item.metadata.annotations).names) {
      const key = lowerAscii(written);
      if (!byName.has(key)) continue;
      followersOf.set(key, [...(followersOf.get(key) ?? []), { title: shownName(item), href }]);
      then(key);
    }
  };
  for (const component of view.components) followed(component, `software/${component.metadata.name.toLowerCase()}/`, () => {});
  const productGaps: ProcessRef[] = [];
  for (const system of view.systems) {
    const own = declaredProcesses(system.metadata.annotations).names.filter(name => byName.has(lowerAscii(name)));
    followed(system, `products/${system.metadata.name.toLowerCase()}/`, () => {});
    if (!own.length) productGaps.push({ title: shownName(system), href: `products/${system.metadata.name.toLowerCase()}/` });
  }

  const notes: string[] = [];
  const pages: ProcessPage[] = view.processes.map(process => {
    const slug = process.metadata.name.toLowerCase(), title = shownName(process), ref: ProcessRef = { title, href: processHref(slug) };
    const steps: StepRow[] = process.spec.steps.map((step, i) => ({
      number: i + 1, name: cleanText(step.name),
      ...(step.gate ? { gate: { role: cleanText(step.gate.role), decides: step.gate.decides } } : {}),
      uses: (step.uses ?? []).flatMap(value => { const use = useOf(value); return use ? [use] : []; }),
    }));
    const gates: GateRow[] = steps.flatMap(step => step.gate ? [{ process: ref, step: step.number, stepName: step.name, role: step.gate.role, decides: step.gate.decides }] : []);
    const used = steps.flatMap(step => step.uses);
    const software = [...new Map(used.filter(use => use.kind === 'component').map(use => [use.href ?? use.title, use])).values()]
      .map(use => ({ title: use.title, ...(use.href ? { href: use.href } : {}), impact: use.href ? impacts.get(use.href.split('/')[1]!)?.count ?? 0 : 0, truncated: use.href ? impacts.get(use.href.split('/')[1]!)?.truncated ?? false : false }))
      .sort(byShownName);
    const skills = [...new Map(used.filter(use => use.kind !== 'component').map(use => [`${use.kind}:${use.title}`, use])).values()].sort(byShownName);
    const source = process.spec.source;
    const skillSource = skillUse(source);
    const sourcePart: ProcessPage['source'] = skillSource
      ? { text: skillSource.title, ...(skillSource.href ? { href: skillSource.href } : {}) }
      : { text: new URL(source).hostname, url: source };
    const drawn = drawPath(flowSpec(title, steps.map(step => ({ name: step.name, gate: step.gate !== undefined }))));
    if ('problem' in drawn) notes.push(`Process ${process.metadata.name}: drawn as a list: ${drawn.problem}`);
    return {
      ...ref, name: process.metadata.name, slug, summary: cleanText(process.spec.summary), owner: displayOwner(input.owners, process.spec.owner), lifecycle: process.spec.lifecycle,
      source: sourcePart, steps, ...('path' in drawn ? { path: drawn.path } : {}), gates, software, skills,
      followers: [...(followersOf.get(slug) ?? [])].sort(byShownName),
    };
  }).sort((one, two) => byShownName(one, two) || compareText(one.name, two.name));

  const gates = pages.flatMap(page => page.gates);
  const list = pages.map(page => ({ title: page.title, href: page.href, lifecycle: page.lifecycle, steps: page.steps.length, followers: page.followers.length }));
  // Coverage: products with no process, active processes nobody follows, followers of a deprecated process.
  const coverage: CoverageEntry[] = [
    ...productGaps.sort(byShownName).map(item => ({ kind: 'product' as const, item })),
    ...pages.filter(page => page.lifecycle === 'active' && page.followers.length === 0).map(page => ({ kind: 'process' as const, process: { title: page.title, href: page.href } })),
    ...pages.filter(page => page.lifecycle === 'deprecated').flatMap(page => page.followers.map(item => ({ kind: 'follower' as const, item, process: { title: page.title, href: page.href } })))
      .sort((one, two) => byShownName(one.item, two.item) || byShownName(one.process, two.process)),
  ];
  const drawnModules = ['processes', ...(gates.length ? ['gates'] : []), 'coverage'];
  return { data: { processes: pages, list, gates, coverage, placed: place(drawnModules, () => [1, 1]) }, notes };
}

/** What the page of a component, a product or a skill item shows of the processes: each follows and each step that uses it. */
function processLinks(processes: ProcessesData): {
  followsOf(kind: 'component' | 'system', name: string): ProcessRef[];
  usedIn(kind: UseRef['kind'], key: string): UsedIn[];
} {
  const follows = new Map<string, ProcessRef[]>(), used = new Map<string, UsedIn[]>();
  for (const page of processes.processes) {
    const ref = { title: page.title, href: page.href };
    for (const step of page.steps) for (const use of step.uses) {
      if (!use.href) continue;
      const key = `${use.kind === 'component' ? 'component' : 'item'}:${use.href}`;
      used.set(key, [...(used.get(key) ?? []), { step: step.name, process: ref }]);
    }
    // A follower is the page of an item (`software/<name>/` or `products/<name>/`); each follows the processes it names.
    for (const follower of page.followers) follows.set(follower.href, [...(follows.get(follower.href) ?? []), ref]);
  }
  return {
    followsOf: (kind, name) => [...(follows.get(`${kind === 'component' ? 'software' : 'products'}/${name.toLowerCase()}/`) ?? [])].sort(byShownName),
    usedIn: (kind, key) => used.get(`${kind === 'component' ? 'component' : 'item'}:${key}`) ?? [],
  };
}

/** Add `follows` and `usedIn` to each component page (Processes on item pages). */
export function withProcessesOfComponents<T extends { components: ComponentPage[] }>(site: T, processes: ProcessesData | undefined): T {
  if (!processes) return site;
  const links = processLinks(processes);
  return { ...site, components: site.components.map(page => {
    const follows = links.followsOf('component', page.slug), usedIn = links.usedIn('component', `software/${page.slug}/`);
    return { ...page, ...(follows.length ? { follows } : {}), ...(usedIn.length ? { usedIn } : {}) };
  }) };
}

/** Add `follows` to each product page. */
export function withProcessesOfProducts(products: ProductsData | undefined, processes: ProcessesData | undefined): ProductsData | undefined {
  if (!products || !processes) return products;
  const links = processLinks(processes);
  return { ...products, products: products.products.map(page => { const follows = links.followsOf('system', page.slug); return follows.length ? { ...page, follows } : page; }) };
}

/** Add `usedIn` to each skill, playbook and agent page a step uses (skills-site: Steps that use a skill). */
export function withUsedInOfSkills(skills: SkillsData | undefined, processes: ProcessesData | undefined): SkillsData | undefined {
  if (!skills || !processes) return skills;
  const links = processLinks(processes);
  return { ...skills, items: skills.items.map(item => { const usedIn = links.usedIn(item.kind, item.href); return usedIn.length ? { ...item, usedIn } : item; }) };
}
