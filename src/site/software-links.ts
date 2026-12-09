/** The links between skills and software (skills-software-links; skills-site spec: Software a skill uses,
 * Skills that use a component, Skills affected by a change; build-command spec: Declared software in the
 * build report). Called by prepareBuild in src/site/build.ts, which has both sides. Pure: no I/O.
 *
 * Why this shape, as project-journeys.ts: it reads only the page data, already cleaned and linked. The
 * dependency side is each page's own impact list and the skill side each item's `broughtInBy`, so no
 * graph is built again. A set that declares nothing leaves every page as it was.
 *
 * "Affected" by an item: a skill that declares it or a component that depends on it, and whatever brings
 * an affected item in (loads, uses, preloads), however far; an item is listed once, so cycles end.
 */
import { withoutControls } from '../control.js';
import type { ComponentPage, Impact, LicencePage, Link, SiteData } from './data.js';
import type { ItemLink, SkillItemPage, SkillsData } from './skills-data.js';

/** A declared name on a skill's page; `href` is absent when the catalogue has no such component. */
export interface SoftwareLink { name: string; href?: string }
export interface AffectedSkill extends ItemLink {
  /** The components it declares that are the item or depend on it; empty for one affected through a relation. */
  uses: Link[];
  /** The affected item it brings in, when it declares none of them. */
  through?: ItemLink;
}

const lower = (text: string): string => text.replace(/[A-Z]/g, letter => letter.toLowerCase());
const itemLink = ({ ref, name, kind, href }: ItemLink): ItemLink => ({ ref, name, kind, href });

/** The affected items for a set of component slugs: those declaring one first, then what brings them in. */
function affected(skills: SkillsData, targets: ReadonlyMap<string, Link>, parents: ReadonlyMap<string, SkillItemPage[]>): AffectedSkill[] {
  const found = new Map<string, AffectedSkill>();
  for (const item of skills.items) {
    const uses = (item.declaredSoftware ?? []).flatMap(name => { const hit = targets.get(lower(name)); return hit ? [hit] : []; });
    if (uses.length) found.set(item.ref, { ...itemLink(item), uses });
  }
  const queue = [...found.values()];
  for (let at = 0; at < queue.length; at++) {
    const child = queue[at]!;
    for (const parent of parents.get(child.ref) ?? []) {
      if (found.has(parent.ref)) continue;
      const entry: AffectedSkill = { ...itemLink(parent), uses: [], through: itemLink(child) };
      found.set(parent.ref, entry);
      queue.push(entry);
    }
  }
  return queue;
}

export const CUT_NOTE = 'Only the dependants listed above are counted, so skills may be missing.';

/** Add the links both ways to the pages. `notes` are the build report lines about names the catalogue lacks. */
export function withSoftwareLinks(site: SiteData, skills: SkillsData | undefined): { site: SiteData; skills?: SkillsData; notes: string[] } {
  if (!skills?.items.some(item => item.declaredSoftware?.length)) return { site, ...(skills ? { skills } : {}), notes: [] };
  const components = new Map(site.components.map(page => [page.slug, page]));
  const linkOf = (page: ComponentPage): Link => ({ ref: page.ref, title: page.title, href: `software/${page.slug}/` });
  const byRef = new Map(skills.items.map(item => [item.ref, item]));
  const parents = new Map(skills.items.map(item => [item.ref, item.broughtInBy.flatMap(parent => { const hit = byRef.get(parent.ref); return hit ? [hit] : []; })]));

  const notes: string[] = [];
  const users = new Map<string, ItemLink[]>();
  const items = skills.items.map(item => {
    if (!item.declaredSoftware?.length) return item;
    const software = item.declaredSoftware.map((name): SoftwareLink => {
      const page = components.get(lower(name));
      if (!page) {
        notes.push(`Software ${JSON.stringify(withoutControls(name))} of ${item.kind} ${withoutControls(item.name)} matches no component in the catalogue`);
        return { name };
      }
      users.set(page.slug, [...(users.get(page.slug) ?? []), itemLink(item)]);
      return { name: page.title, href: `software/${page.slug}/` };
    });
    return { ...item, software };
  });

  const impactWith = (impact: Impact, own?: ComponentPage): Impact => {
    const targets = new Map<string, Link>();
    if (own) targets.set(own.slug, linkOf(own));
    for (const dependant of impact.dependants) {
      const page = components.get(dependant.ref.slice(dependant.ref.indexOf(':') + 1).toLowerCase());
      if (page && dependant.ref.startsWith('component:')) targets.set(page.slug, linkOf(page));
    }
    return { ...impact, skills: affected(skills, targets, parents), ...(impact.truncated ? { skillsNote: CUT_NOTE } : {}) };
  };
  const componentPages = site.components.map((page): ComponentPage => {
    const direct = users.get(page.slug);
    return { ...page, impact: impactWith(page.impact, page), ...(direct ? { skillsUsing: direct } : {}) };
  });
  const licences = site.licences.map((page): LicencePage => ({ ...page, impact: impactWith(page.impact) }));
  return { site: { ...site, components: componentPages, licences }, skills: { ...skills, items }, notes };
}
