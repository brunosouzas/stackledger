/** Convex zone hulls, in declaration order. Call zoneGeometry(model, station points).
 * Widening is a 32-unit round stroke around the convex hull, including one/two-point hulls.
 * Zone title boxes are layout obstacles; zones without drawn members are omitted.
 * Software zones are matched by their lower-cased name and never share a station; skills zones are
 * zone keys (playbook page file names, `marketplace--<name>`, `loose`) and may share stations: layout.ts moves the title of a zone whose playbook
 * is drawn next to that station, then stackCornerTitles moves the other titles up until clear; clearZoneTitles
 * then keeps them off lines and markers (layout.ts calls it before the labels and again for the corner titles).
 */
import type { MapModel, Point, MapZone } from './model.js';
import { overlapArea, overlapScore, textWidth, type Box, type Obstacle } from './labels.js';

export interface ZoneGeometry extends MapZone { hull: Point[]; padding: number; titleBox: Box }

const PADDING = 32;

const cross = (origin: Point, one: Point, two: Point): number =>
  (one[0] - origin[0]) * (two[1] - origin[1]) - (one[1] - origin[1]) * (two[0] - origin[0]);

/** One half of Andrew's monotone chain, without its last point. */
function halfHull(points: Point[]): Point[] {
  const result: Point[] = [];
  for (const point of points) {
    while (result.length > 1 && cross(result.at(-2)!, result.at(-1)!, point) <= 0) result.pop();
    result.push(point);
  }
  return result.slice(0, -1);
}

export function convexHull(points: Point[]): Point[] {
  const unique = [...new Map(points.map(point => [point.join(','), point])).values()];
  const sorted = unique.sort((one, two) => one[0] - two[0] || one[1] - two[1]);
  if (sorted.length < 3) return sorted;
  return [...halfHull(sorted), ...halfHull([...sorted].reverse())];
}

export function zoneGeometry(model: MapModel, points: Map<string, Point>): ZoneGeometry[] {
  const zones = model.zones.flatMap(zone => {
    const members = model.stations
      .filter(station => station.zones.includes(zone.name.toLowerCase()))
      .map(station => points.get(station.ref)!);
    if (!members.length) return [];
    const left = members.reduce((least, point) => Math.min(least, point[0]), Infinity) - 24;
    const top = members.reduce((least, point) => Math.min(least, point[1]), Infinity) - 56;
    const titleBox: Box = { x: left, y: top, w: textWidth(zone.title), h: 17 };
    return [{ ...zone, hull: convexHull(members), padding: PADDING, titleBox }];
  });
  return zones;
}

/** Skills maps: a corner title (its playbook is not drawn) moves up by its height plus 4 while it
 * overlaps an earlier zone's title, wherever that one was placed (layout.ts places the others first). */
export function stackCornerTitles(zones: ZoneGeometry[], corner: ReadonlySet<ZoneGeometry>): void {
  zones.forEach((zone, index) => {
    if (!corner.has(zone)) return;
    const earlier = zones.slice(0, index).map(other => other.titleBox);
    while (earlier.some(box => overlapArea(box, zone.titleBox) > 0)) zone.titleBox = { ...zone.titleBox, y: zone.titleBox.y - zone.titleBox.h - 4 };
  });
}

const MAX_RAISES = 12;

/** Skills maps (SW-353): a title that touches a line, a marker or an earlier zone's title moves to the
 * first clear place of: one or two steps up (its height plus 4), just below the zone's area, then further
 * up, so it stays next to its own zone when it can. A title with no clear place stays where it started.
 * `fixed` holds the obstacles that never move (segments, markers, badges); `only` limits the zones moved. */
export function clearZoneTitles(zones: ZoneGeometry[], fixed: Obstacle[], only?: ReadonlySet<ZoneGeometry>): void {
  zones.forEach((zone, index) => {
    if (only && !only.has(zone)) return;
    const others: Obstacle[] = [...fixed, ...zones.slice(0, index).map(other => other.titleBox)];
    const start = zone.titleBox;
    const step = start.h + 4;
    const hullBottom = Math.max(...zone.hull.map(point => point[1])) + zone.padding + 4;
    const candidates: Box[] = [
      start,
      { ...start, y: start.y - step },
      { ...start, y: start.y - 2 * step },
      { ...start, y: hullBottom },
      ...Array.from({ length: MAX_RAISES - 2 }, (_, i) => ({ ...start, y: start.y - (i + 3) * step })),
    ];
    zone.titleBox = candidates.find(box => overlapScore(box, others) <= 1e-8) ?? start;
  });
}
