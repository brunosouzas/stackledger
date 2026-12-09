/** Where a large skills map puts the stations that have no stored position (metro-map spec: Large skills
 * map placement). Pure: the same stations, zones and lines give the same hints, in any order of reading.
 *
 * Why this shape:
 * - Hints are targets, not positions: src/map/suggest.ts still finds the free cell nearest each hint, never
 *   moves a stored cell, and flags the result as suggested, so the paste-into-the-file workflow stays.
 * - Each station goes to the block of its first zone (zones are marketplaces or playbooks, in declaration
 *   order; no zone: a last block), so a zone's hull is a compact area apart from the others.
 * - Inside a block stations follow their first appearance along the lines, in snake order, so the stops of
 *   a journey that stay in one zone sit next to each other.
 * - Slots are SLOT_COLUMNS cells wide and SLOT_ROWS high because a wrapped label is about three cells wide;
 *   a block ends with an empty slot and BLOCK_GAP more cells follow, so blocks are well apart. Blocks start
 *   right of every stored cell, ignoring stored neighbours. Small sets keep the neighbour rule: below
 *   MIN_STATIONS unplaced stations nothing is hinted, and neither when the blocks would leave safe integers.
 */
import type { MapModel, Point } from '../map/model.js';

/** From this many unplaced stations a skills map is hinted; smaller maps read well with the neighbour rule. */
export const MIN_STATIONS = 16;
const SLOT_COLUMNS = 4;
const SLOT_ROWS = 2;
const BLOCK_GAP = 2;

/** Target cells for the stations of `model` that are not stored, or an empty map when the set is small. */
export function placementHints(model: Pick<MapModel, 'lines' | 'stations' | 'positions' | 'occupied' | 'zones'>): Map<string, Point> {
  const hints = new Map<string, Point>();
  const unplaced = model.stations.filter(station => !model.positions.has(station.ref));
  if (unplaced.length < MIN_STATIONS) return hints;
  // First appearance along the lines, in line order (the model's lines are already sorted).
  const order = new Map<string, number>();
  for (const line of model.lines) for (const stop of line.stops) if (!order.has(stop)) order.set(stop, order.size);
  const zoneIndex = new Map(model.zones.map((zone, index) => [zone.name, index]));
  const blocks = new Map<number, string[]>();
  const rank = (ref: string): number => order.get(ref) ?? Infinity;
  for (const station of [...unplaced].sort((one, two) => rank(one.ref) - rank(two.ref))) {
    const first = station.zones.map(zone => zoneIndex.get(zone) ?? Infinity).reduce((least, index) => Math.min(least, index), Infinity);
    const key = Number.isFinite(first) ? first : model.zones.length;
    blocks.set(key, [...(blocks.get(key) ?? []), station.ref]);
  }
  const keys = [...blocks.keys()].sort((one, two) => one - two);
  // Blocks side by side in rows of ceil(sqrt) blocks; a block is as square as its stations allow.
  const perRow = Math.ceil(Math.sqrt(keys.length));
  const shape = (count: number): { columns: number; rows: number } => {
    const columns = Math.max(1, Math.ceil(Math.sqrt(count * SLOT_ROWS / SLOT_COLUMNS)));
    return { columns, rows: Math.ceil(count / columns) };
  };
  const width = (key: number): number => shape(blocks.get(key)!.length).columns * SLOT_COLUMNS;
  const height = (key: number): number => shape(blocks.get(key)!.length).rows * SLOT_ROWS;
  const startColumn = model.occupied.reduce((largest, point) => Math.max(largest, point[0]), -BLOCK_GAP - 1) + BLOCK_GAP + 1;
  if (!Number.isSafeInteger(startColumn + unplaced.length * (SLOT_COLUMNS + BLOCK_GAP))) return hints;
  let top = 0;
  for (let first = 0; first < keys.length; first += perRow) {
    const row = keys.slice(first, first + perRow);
    let left = startColumn;
    for (const key of row) {
      const refs = blocks.get(key)!;
      const { columns } = shape(refs.length);
      refs.forEach((ref, index) => {
        const line = Math.floor(index / columns);
        const across = index % columns;
        // Snake order: every other row runs backwards, so consecutive stations stay adjacent.
        hints.set(ref, [left + (line % 2 ? columns - 1 - across : across) * SLOT_COLUMNS, top + line * SLOT_ROWS]);
      });
      left += width(key) + BLOCK_GAP;
    }
    top += Math.max(...row.map(height)) + BLOCK_GAP;
  }
  return hints;
}
