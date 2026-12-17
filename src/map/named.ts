/** The drawing data of a named map (metro-map spec: Named map drawing). Call buildNamedMapModel(view,
 * layout, date, set), then layoutMap and renderSvg as for the software map. Pure: no I/O.
 *
 * Why this shape:
 * - A stop or station is a component (`component:<name>`) or a skill item (`skill:<name>` and the other
 *   kinds, src/skills/refs.ts). Component stations are made as on the software map (componentStation),
 *   skill stations as on the skills map (stationRef, rule count), so the engine treats both alike.
 * - Without a skill set, or for a name the set lacks, a skill stop is not drawn; `missing` says which and
 *   why, for the build report. A line left with fewer than two stops is not drawn.
 * - Zones list their members (references), not labels: the same station may be in several zones.
 */
import { compareText, reference } from '../identity.js';
import type { Line, MapLayout } from '../schema.js';
import { cleanText, stationRef } from '../skills/metro.js';
import { itemsOf, lookupIn, parseSkillRef } from '../skills/refs.js';
import type { SkillSet } from '../skills/source.js';
import type { View } from '../views.js';
import { compareLines, componentStation, type MapLine, type MapModel, type MapStation, type MapZone, type Point } from './model.js';
import { isDate } from '../identity.js';

export interface MissingStop { written: string; reason: 'not in the skill set' | 'no skill set is read' }
/** A line's stop as written, in order: the station it is (a drawn line's stop), or the name of what is not a station (a resource, an unknown name). */
export type WrittenStop = { ref: string } | { text: string; kind: string; href?: string };
export interface NamedMap { model: MapModel; missing: MissingStop[]; written: Map<string, WrittenStop[]> }

export const mapTitle = (layout: MapLayout): string => cleanText(layout.metadata.title ?? '') || layout.metadata.name;

export function buildNamedMapModel(view: View, layout: MapLayout, date: string, set?: Pick<SkillSet, 'skills' | 'agents'>): NamedMap {
  if (view.name === 'full' && !isDate(date)) throw new Error('Map date must be a real YYYY-MM-DD date');
  const components = new Map(view.components.map(item => [`component:${item.metadata.name.toLowerCase()}`, item]));
  const lookup = set ? lookupIn(itemsOf(set)) : undefined;
  const skillItems = new Map<string, { kind: 'skill' | 'playbook' | 'agent'; name: string; rules: number }>();
  for (const skill of set?.skills ?? []) skillItems.set(`${skill.kind}:${skill.name}`, { kind: skill.kind, name: skill.name, rules: skill.rules.length });
  for (const agent of set?.agents ?? []) skillItems.set(`agent:${agent.name}`, { kind: 'agent', name: agent.name, rules: 0 });
  const missing: MissingStop[] = [];
  const reported = new Set<string>();
  /** The station reference a written key means, or undefined (reported once when `report`). */
  const resolve = (value: string, report: boolean): string | undefined => {
    const skill = parseSkillRef(value);
    if (skill) {
      const found = lookup?.(skill);
      const item = found && 'item' in found ? skillItems.get(`${skill.kind}:${found.item.name}`) : undefined;
      if (item) return stationRef(item.kind, item.name);
      if (report && !reported.has(value)) { reported.add(value); missing.push({ written: value, reason: lookup ? 'not in the skill set' : 'no skill set is read' }); }
      return undefined;
    }
    const target = reference(value);
    const found = target?.kind === 'component' && target.namespace === 'default' ? components.get(target.key) : undefined;
    return found ? `component:${found.metadata.name}` : undefined;
  };

  const wanted = new Set((layout.spec.lines ?? []).map(name => name.toLowerCase()));
  const chosen: Line[] = view.lines.filter(line => wanted.has(line.metadata.name.toLowerCase())).sort(compareLines);
  const lines: MapLine[] = chosen.map(line => ({
    ref: `line:${line.metadata.name}`,
    name: line.metadata.name,
    title: cleanText(line.metadata.title ?? '') || line.metadata.name,
    badge: line.spec.code ?? Array.from(line.metadata.name)[0]!.toUpperCase(),
    color: line.spec.color,
    stops: line.spec.stops.flatMap(value => resolve(value, true) ?? []).filter((stop, index, stops) => index === 0 || stop !== stops[index - 1]),
  })).filter(line => line.stops.length >= 2);

  const drawn = new Set(lines.flatMap(line => line.stops));
  // Zones in declaration order; a station joins every zone that lists it.
  const zones: MapZone[] = [];
  const zoneOf = new Map<string, string[]>();
  for (const zone of layout.spec.zones ?? []) {
    const key = cleanText(zone.name).toLowerCase();
    if (zones.some(earlier => earlier.name === key)) continue;
    zones.push({ name: key, title: cleanText(zone.title) || cleanText(zone.name), color: zone.color });
    for (const member of zone.members ?? []) {
      const ref = resolve(member, false);
      if (ref) zoneOf.set(ref, [...(zoneOf.get(ref) ?? []), key]);
    }
  }

  const make = componentStation(view, date, lines);
  const stations: MapStation[] = [
    ...[...components.values()].filter(item => drawn.has(`component:${item.metadata.name}`)).map(item => ({ ...make(item), zones: zoneOf.get(`component:${item.metadata.name}`) ?? [] })),
    ...[...skillItems.values()].filter(item => drawn.has(stationRef(item.kind, item.name))).map((item): MapStation => {
      const ref = stationRef(item.kind, item.name);
      return { ref, name: item.name, title: cleanText(item.name), lines: lines.filter(line => line.stops.includes(ref)).map(line => line.ref),
        deprecated: false, zones: zoneOf.get(ref) ?? [], licence: 'none', renewal: false, ...(item.rules ? { rules: item.rules } : {}) };
    }),
  ].sort((one, two) => compareText(one.ref, two.ref));

  const positions = new Map<string, Point>();
  const occupied: Point[] = [];
  const seen = new Set<string>();
  const cells = new Set<string>();
  for (const [value, point] of Object.entries(layout.spec.stations)) {
    occupied.push([...point]);
    const ref = resolve(value, false);
    const cell = point.join(',');
    if (ref && !seen.has(ref) && !cells.has(cell)) positions.set(ref, [...point]);
    if (ref) seen.add(ref);
    // Keys naming nothing drawable still reserve their cell, as on the other maps.
    cells.add(cell);
  }
  // Each drawn line's stops as written, for the page's list (catalogue-site, Named map page words): a value that names no
  // station is kept where it was written: a licence by its title, linking its page; another resource (which has no title in the view) by its name, as text; an unknown
  // name as written. A skill that is not in the set is left out, as it is reported. A station repeated with only such stops between is one stop, as drawn.
  const licences = new Map(view.licences.map(item => [`resource:${item.metadata.name.toLowerCase()}`, item]));
  const written = new Map<string, WrittenStop[]>();
  for (const line of chosen.filter(item => lines.some(drawn => drawn.ref === `line:${item.metadata.name}`))) {
    const stops: WrittenStop[] = [];
    for (const value of line.spec.stops) {
      const ref = resolve(value, false);
      const last = [...stops].reverse().find((stop): stop is { ref: string } => 'ref' in stop);
      if (ref) { if (last?.ref !== ref) stops.push({ ref }); continue; }
      if (parseSkillRef(value)) continue;
      const target = reference(value);
      const licence = target?.namespace === 'default' ? licences.get(target.key) : undefined;
      stops.push({ text: (licence && cleanText(licence.metadata.title ?? '')) || cleanText(licence?.metadata.name ?? target?.name ?? value), kind: target?.kind ?? 'item',
        ...(licence ? { href: `licences/${licence.metadata.name.toLowerCase()}/` } : {}) });
    }
    written.set(`line:${line.metadata.name}`, stops);
  }
  return { model: { kind: 'named', title: mapTitle(layout), view: view.name, lines, stations, positions, occupied, zones }, missing, written };
}
