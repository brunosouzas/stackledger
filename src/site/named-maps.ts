/** The named maps of the site (catalogue-site spec: Named map pages; build-command spec: Named maps
 * build report). Called by prepareBuild in src/site/build.ts, which has both the catalogue and the
 * skill set. Pure: no I/O.
 *
 * Why this shape:
 * - Every text, link and SVG a page shows is prepared here, so the pages import no catalogue or skills code.
 * - A station links to the page of its item: `software/<name>/` for a component, the Skills page of
 *   src/site/skills-data.ts for a skill item (itemHref), so a skill stop is drawn only when the set is read.
 * - Names are cleaned of control and format characters; the map's name is a page path and passed the
 *   catalogue name rule, so it needs no encoding.
 */
import { withoutControls } from '../control.js';
import { layoutMap, type MapGeometry } from '../map/layout.js';
import { buildNamedMapModel, mapTitle } from '../map/named.js';
import { renderLineBadge } from '../map/strip.js';
import { renderSvg, renderSymbol } from '../map/svg.js';
import { inkOf, themes, widestInk, type Theme } from '../map/themes.js';
import { cleanText } from '../skills/metro.js';
import type { SkillSet } from '../skills/source.js';
import type { Catalogue } from '../validate.js';
import { applyView, resolveHidden } from '../views.js';
import { itemHref, type LineChip } from './skills-data.js';

export interface Themed { light: string; dark: string }
/** A stop of a named map's line; `title` is what the map's label shows (catalogue-site, Named map page words). */
export interface NamedMapStop { ref: string; name: string; title: string; kind: string; href?: string }
/** A named map's line as an item page lists it (catalogue-site, Named map lines on item pages). */
export interface NamedLine { ref: string; title: string; badgeSvg: string; map: string; href: string }
export interface NamedMapPage {
  name: string; slug: string; title: string; href: string;
  light: string; dark: string; empty: boolean;
  lineCount: number; stationCount: number;
  lines: (LineChip & { stops: NamedMapStop[] })[];
  zones: { name: string; title: string }[];
  symbols: (Themed & { label: string })[];
}

const themed = (render: (theme: Theme) => string): Themed => ({ light: render(themes.light), dark: render(themes.dark) });

/** The map-file key a person pastes for a station: `component:<name>`, `skill:<name>` and so on, control characters removed. */
const pasteKey = (ref: string, names: Map<string, string>): string => withoutControls(`${ref.slice(0, ref.indexOf(':'))}:${names.get(ref) ?? ref.slice(ref.indexOf(':') + 1)}`);

export function buildNamedMaps(catalogue: Catalogue, date: string, set?: Pick<SkillSet, 'skills' | 'agents'>): { pages: NamedMapPage[]; notes: string[] } {
  const view = applyView(catalogue.served, 'full', resolveHidden(catalogue));
  const pages: NamedMapPage[] = [], notes: string[] = [];
  const ink = widestInk(inkOf(themes.light), inkOf(themes.dark));
  for (const layout of view.maps ?? []) {
    const { model, missing, written } = buildNamedMapModel(view, layout, date, set);
    const geometry: MapGeometry = layoutMap(model, themes.light.lineWidth, ink);
    const darkGeometry = themes.dark.lineWidth === themes.light.lineWidth ? geometry : layoutMap(model, themes.dark.lineWidth, ink);
    const name = layout.metadata.name;
    const stations = new Map(model.stations.map(station => [station.ref, station]));
    const stop = (ref: string): NamedMapStop => {
      const station = stations.get(ref)!, kind = ref.slice(0, ref.indexOf(':')) as 'component' | 'skill' | 'playbook' | 'agent';
      return { ref, name: cleanText(station.name), title: cleanText(station.title) || cleanText(station.name), kind, href: kind === 'component' ? `software/${station.name.toLowerCase()}/` : itemHref(kind, station.name) };
    };
    for (const entry of missing) notes.push(`Map ${withoutControls(name)}: ${withoutControls(entry.written)} is not drawn: ${entry.reason}`);
    const names = new Map(geometry.stations.map(station => [station.ref, station.name]));
    if (geometry.suggestions.length) {
      notes.push(`Suggested positions for map ${withoutControls(name)} (MapLayout ${withoutControls(name)} spec.stations):`);
      for (const suggestion of geometry.suggestions) notes.push(`    ${pasteKey(suggestion.ref, names)}: [${suggestion.point[0]}, ${suggestion.point[1]}]`);
    }
    for (const hop of geometry.unrouted) {
      for (const line of hop.lines) notes.push(`Unrouted hop on map ${withoutControls(name)}: ${line} ${pasteKey(hop.from, names)} -> ${pasteKey(hop.to, names)} (drawn straight)`);
    }
    pages.push({
      name, slug: name.toLowerCase(), title: mapTitle(layout), href: `maps/${name.toLowerCase()}/`,
      light: renderSvg(geometry, themes.light, { chrome: false }),
      dark: renderSvg(darkGeometry, themes.dark, { chrome: false }),
      empty: model.lines.length === 0,
      lineCount: model.lines.length, stationCount: model.stations.length,
      lines: model.lines.map(line => ({ ref: line.ref, slug: line.name.toLowerCase(), title: line.title, badge: line.badge, color: line.color,
        badgeSvg: renderLineBadge(line), stops: (written.get(line.ref) ?? line.stops.map(ref => ({ ref }))).map((entry, index): NamedMapStop => 'ref' in entry ? stop(entry.ref) : { ref: `text:${index}`, name: entry.text, title: entry.text, kind: entry.kind, ...(entry.href ? { href: entry.href } : {}) }) })),
      zones: geometry.zones.map(zone => ({ name: zone.name, title: zone.title })),
      symbols: geometry.legend.symbols.map(symbol => ({ label: symbol[0]!.toUpperCase() + symbol.slice(1), ...themed(theme => renderSymbol(symbol, theme)) })),
    });
  }
  pages.sort((one, two) => (one.slug < two.slug ? -1 : one.slug > two.slug ? 1 : 0));
  return { pages, notes };
}

/** Each stop's lines on the named maps, by its lower-cased station reference, in map then line order. */
export function namedLinesByRef(pages: readonly NamedMapPage[]): Map<string, NamedLine[]> {
  const found = new Map<string, NamedLine[]>();
  for (const page of pages) for (const line of page.lines) for (const ref of new Set(line.stops.filter(stop => !stop.ref.startsWith('text:')).map(stop => stop.ref.toLowerCase()))) {
    found.set(ref, [...(found.get(ref) ?? []), { ref: line.ref, title: line.title, badgeSvg: line.badgeSvg, map: page.title, href: page.href }]);
  }
  return found;
}
