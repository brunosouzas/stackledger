/** `metadata.links` of a component, licence, product or family (catalogue spec: Entity links).
 * One reader serves `stackledger validate` (its warnings) and the site (the links it shows and the build's
 * URL allow-list), so what is shown is exactly what validated.
 */
import { linkUrl, HOME_LINK_ICONS } from './schema.js';
import type { FieldPath } from './source.js';

export interface EntityLink { url: string; title?: string; icon?: (typeof HOME_LINK_ICONS)[number] }
export interface LinkProblem { path: FieldPath; message: string }
/** Most links shown for one item. */
export const MAX_LINKS = 20;
const MAX_TITLE = 60;

/** The links to show, first 20 valid entries in order, and the warnings for the rest. */
export function readLinks(value: unknown): { links: EntityLink[]; problems: LinkProblem[] } {
  const links: EntityLink[] = [], problems: LinkProblem[] = [];
  if (value === undefined) return { links, problems };
  if (!Array.isArray(value)) return { links, problems: [{ path: ['metadata', 'links'], message: 'Expected array' }] };
  let extra = 0;
  value.forEach((entry, index) => {
    const base: FieldPath = ['metadata', 'links', index];
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) { problems.push({ path: base, message: 'Link must be a mapping with a url; not shown' }); return; }
    const item = entry as Record<string, unknown>;
    const before = problems.length;
    const parsed = typeof item.url === 'string' ? linkUrl.safeParse(item.url) : undefined;
    if (!parsed) problems.push({ path: [...base, 'url'], message: 'Link url must be a string; not shown' });
    else if (!parsed.success) problems.push({ path: [...base, 'url'], message: `${parsed.error.issues[0]?.message ?? 'Invalid value'}; link not shown` });
    const title = item.title;
    if (title !== undefined && (typeof title !== 'string' || title.length < 1 || Array.from(title).length > MAX_TITLE)) {
      problems.push({ path: [...base, 'title'], message: `Link title must be 1 to ${MAX_TITLE} characters; link not shown` });
    }
    if (item.icon !== undefined && typeof item.icon !== 'string') problems.push({ path: [...base, 'icon'], message: 'Link icon must be a string; link not shown' });
    if (problems.length > before) return;
    if (links.length >= MAX_LINKS) { extra++; return; }
    const icon = (HOME_LINK_ICONS as readonly string[]).includes(item.icon as string) ? item.icon as EntityLink['icon'] : undefined;
    links.push({ url: item.url as string, ...(typeof title === 'string' ? { title } : {}), ...(icon ? { icon } : {}) });
  });
  if (extra) problems.push({ path: ['metadata', 'links'], message: `Only the first ${MAX_LINKS} links are shown; ${extra} more not shown` });
  return { links, problems };
}
