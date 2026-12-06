/** The per-project view of the skills (project-journeys spec): which journeys a component follows and,
 * from them, which skills, agents and marketplaces it passes through. Pure: no I/O.
 *
 * Why this shape:
 * - A component declares journeys only (`stackledger/journeys`, src/discovery/annotations.ts); the skills
 *   and marketplaces are computed here from the skills map's lines, so nobody keeps a per-skill list.
 * - It reads SkillsData, not the skill set: that data is already cleaned, linked and drawn, so a journey
 *   the map does not draw is simply unknown here, and the pages never import skills code.
 * - Names are matched ignoring ASCII case, as the annotation says; the page and report show names cleaned of
 *   control and format characters.
 */
import { withoutControls } from '../control.js';
import { declaredJourneys } from '../discovery/annotations.js';
import type { Component } from '../schema.js';
import { cleanText } from '../skills/metro.js';
import type { ComponentPage, SiteData } from './data.js';
import type { ItemLink, LineChip, SkillsData } from './skills-data.js';

/** Where the items of a loose folder are listed among the marketplaces. */
export const LOOSE_TITLE = 'Loose skills';

export interface ProjectJourneys {
  /** The declared journeys the skills map draws, in line order. */
  journeys: LineChip[];
  /** The stops of those journeys, each once, in order of first appearance. */
  skills: ItemLink[];
  /** The marketplaces of those stops, each once, in order of first appearance. */
  marketplaces: string[];
  /** Declared names that match no drawn journey, cleaned of control and format characters. */
  unknown: string[];
}
export interface Follower { name: string; title: string; href: string }

const lower = (text: string): string => text.replace(/[A-Z]/g, letter => letter.toLowerCase());
const plural = (count: number, word: string) => `${count} ${count === 1 ? word : `${word}s`}`;

/** The view of one component's declared names against the skills map. */
export function projectJourneys(skills: SkillsData, declared: readonly string[]): ProjectJourneys {
  const lines = skills.map.lines;
  const byName = new Map(lines.map(line => [lower(line.slug), line]));
  const marketOf = new Map(skills.items.map(item => [item.ref, item.plugin === undefined ? LOOSE_TITLE : item.marketplace ?? LOOSE_TITLE]));
  const followed = new Set<string>(), unknown: string[] = [], seen = new Set<string>();
  for (const raw of declared) {
    // Clean before matching, so the name shown is the name matched; a name that is nothing but format characters is skipped.
    const name = cleanText(raw), key = lower(name);
    if (!name || seen.has(key)) continue;
    seen.add(key);
    const line = byName.get(key);
    if (line) followed.add(line.ref); else unknown.push(name);
  }
  const journeys = lines.filter(line => followed.has(line.ref));
  const items = new Map<string, ItemLink>(), marketplaces = new Set<string>();
  for (const line of journeys) {
    for (const stop of line.stops) {
      if (items.has(stop.ref)) continue;
      items.set(stop.ref, { ref: stop.ref, name: stop.name, kind: stop.kind, href: stop.href });
      marketplaces.add(marketOf.get(stop.ref) ?? LOOSE_TITLE);
    }
  }
  return {
    journeys: journeys.map(({ stops: _stops, ...chip }) => chip),
    skills: [...items.values()], marketplaces: [...marketplaces], unknown,
  };
}

/** Add the per-project view to each component page and the followers to each line of the skills map.
 * `notes` are the build report lines about declared journeys. Components that declare nothing are untouched. */
export function withProjectJourneys(site: SiteData, skills: SkillsData | undefined, components: readonly Component[]): { site: SiteData; skills?: SkillsData; notes: string[] } {
  const declared = new Map<string, { raw: string; names: string[] }>();
  for (const component of components) {
    const { names } = declaredJourneys(component.metadata.annotations);
    if (names.length) declared.set(component.metadata.name.toLowerCase(), { raw: component.metadata.name, names });
  }
  if (!declared.size) return { site, ...(skills ? { skills } : {}), notes: [] };
  if (!skills) return { site, notes: [`Journeys: ${plural(declared.size, 'component')} ${declared.size === 1 ? 'declares' : 'declare'} journeys (stackledger/journeys) and no skills are read`] };

  const notes: string[] = [];
  const followers = new Map<string, Follower[]>();
  const pages: ComponentPage[] = site.components.map(page => {
    const entry = declared.get(page.slug);
    if (!entry) return page;
    const view = projectJourneys(skills, entry.names);
    for (const name of view.unknown) notes.push(`Journey ${JSON.stringify(withoutControls(name))} of component ${withoutControls(entry.raw)} matches no journey the skills map draws`);
    for (const line of view.journeys) followers.set(line.ref, [...(followers.get(line.ref) ?? []), { name: page.name, title: page.title, href: `software/${page.slug}/` }]);
    return { ...page, skillJourneys: view };
  });
  const lines = skills.map.lines.map(line => ({ ...line, followedBy: followers.get(line.ref) ?? [] }));
  return { site: { ...site, components: pages }, skills: { ...skills, map: { ...skills.map, lines } }, notes };
}
