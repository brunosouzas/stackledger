/** Placement of large skills maps (metro-map spec: Large skills map placement). Run npm test. The set is
 * fictitious and generated in memory: 5 marketplaces x 2 plugins x 5 skills and 6 journeys of 7 stops.
 */
import { test, expect } from 'vitest';
import { buildSkillsMapModel } from '../../src/skills/metro.js';
import { MIN_STATIONS, placementHints } from '../../src/skills/placement.js';
import { layoutMap } from '../../src/map/layout.js';
import { suggestPositions } from '../../src/map/suggest.js';
import type { Line, MapLayout } from '../../src/schema.js';

interface Options { marketplaces?: number; journeys?: number; stops?: number; stations?: Record<string, [number, number]> }
/** The set the card reproduces: journeys pick their stops with a fixed pseudo-random sequence. */
function largeSet({ marketplaces = 5, journeys = 6, stops = 7, stations }: Options = {}) {
  let seed = 7;
  const next = (n: number): number => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
  const skills = [];
  for (let m = 0; m < marketplaces; m++) for (let p = 0; p < 2; p++) for (let s = 0; s < 5; s++) {
    skills.push({ name: `plug-${m}-${p}:skill-${m}-${p}-${s}`, plain: `skill-${m}-${p}-${s}`, plugin: `plug-${m}-${p}`, marketplace: `market-${m}`,
      kind: 'skill' as const, skills: [] as string[], agents: [] as string[], path: '', description: '', given: '', files: [], rules: [] });
  }
  const pool = skills.map(skill => `skill:${skill.name}`);
  const lines: Line[] = Array.from({ length: journeys }, (_, j) => {
    const left = [...pool], picked: string[] = [];
    for (let k = 0; k < stops; k++) picked.push(left.splice(next(left.length), 1)[0]!);
    return { apiVersion: 'stackledger/v1alpha1', kind: 'Line', metadata: { name: `journey-${j}` }, spec: { code: 'ABCDEFGH'[j]!, color: `#E4002${j}`, stops: picked } };
  });
  const layout: MapLayout = { apiVersion: 'stackledger/v1alpha1', kind: 'MapLayout', metadata: { name: 'big' },
    spec: { stations: stations ?? {}, zones: Array.from({ length: marketplaces }, (_, m) => ({ name: `market-${m}`, title: `Market ${m}`, color: '#F5A623' })) } };
  return { skills, agents: [], map: { lines, layout } };
}

test('Large map is placed by zone', () => {
  const model = buildSkillsMapModel(largeSet());
  expect(model.stations.length).toBeGreaterThanOrEqual(MIN_STATIONS);
  const { positions } = suggestPositions(model);
  expect(new Set([...positions.values()].map(point => point.join(','))).size).toBe(model.stations.length);
  // The stations of a zone sit in a block of their own: the blocks' bounding boxes never overlap.
  const boxes = new Map<string, { x0: number; x1: number; y0: number; y1: number }>();
  for (const station of model.stations) {
    const [x, y] = positions.get(station.ref)!, zone = station.zones[0]!, box = boxes.get(zone) ?? { x0: x, x1: x, y0: y, y1: y };
    boxes.set(zone, { x0: Math.min(box.x0, x), x1: Math.max(box.x1, x), y0: Math.min(box.y0, y), y1: Math.max(box.y1, y) });
  }
  const all = [...boxes.values()];
  for (const [index, one] of all.entries()) for (const two of all.slice(index + 1)) {
    expect(one.x1 < two.x0 || two.x1 < one.x0 || one.y1 < two.y0 || two.y1 < one.y0).toBe(true);
  }
});

test('Large map has no unrouted hop', () => {
  expect(layoutMap(buildSkillsMapModel(largeSet())).unrouted).toEqual([]);
});

test('Placement is deterministic', () => {
  const set = largeSet();
  const first = layoutMap(buildSkillsMapModel(set));
  const shuffled = { ...set, skills: [...set.skills].reverse() };
  const second = layoutMap(buildSkillsMapModel(shuffled));
  const points = (geometry: typeof first) => geometry.stations.map(station => [station.ref, station.point]).sort();
  expect(points(second)).toEqual(points(first));
  expect(layoutMap(buildSkillsMapModel(set)).stations.map(station => station.point)).toEqual(first.stations.map(station => station.point));
});

/** A model of `count` stations on one line, none stored, in zone `z` unless `zone` is false. */
function chain(count: number, zone = true) {
  const refs = Array.from({ length: count }, (_, i) => `skill:s${i}`);
  const stations = refs.map(ref => ({ ref, name: ref, title: ref, lines: ['line:a'], deprecated: false, zones: zone ? ['z'] : [], licence: 'none' as const, renewal: false }));
  return { lines: [{ ref: 'line:a', name: 'a', title: 'a', badge: 'A', color: '#E40020', stops: refs }], stations, positions: new Map(), occupied: [] as [number, number][], zones: zone ? [{ name: 'z', title: 'z', color: '#F5A623' }] : [] };
}

test('Sixteen stations are the threshold', () => {
  expect(placementHints(chain(MIN_STATIONS - 1)).size).toBe(0);
  expect(placementHints(chain(MIN_STATIONS)).size).toBe(MIN_STATIONS);
  // Below it the neighbour rule gives the first station column 0 and its follower the next cell.
  const model = { kind: 'skills' as const, view: 'full' as const, ...chain(MIN_STATIONS - 1) };
  expect(suggestPositions(model).positions.get('skill:s0')).toEqual([0, 0]);
});

test('Stored cell near the limit disables the hints', () => {
  const model = { ...chain(MIN_STATIONS), occupied: [[Number.MAX_SAFE_INTEGER - 1, 0] as [number, number]] };
  expect(placementHints(model).size).toBe(0);
});

test('Stored positions stay and are never reused', () => {
  const set = largeSet();
  const key = set.map.lines[0]!.spec.stops[0]!;
  const stored: [number, number] = [3, 5];
  const model = buildSkillsMapModel({ ...set, map: { ...set.map, layout: { ...set.map.layout!, spec: { ...set.map.layout!.spec, stations: { [key]: stored } } } } });
  const { positions, suggestions } = suggestPositions(model);
  expect(positions.get(model.lines[0]!.stops[0]!)).toEqual(stored);
  expect(suggestions.some(item => item.point.join(',') === stored.join(','))).toBe(false);
  // The block origin is right of the stored cell, so the hints do not crowd it.
  expect([...placementHints(model).values()].every(point => point[0] > stored[0])).toBe(true);
});

test('Stations of no zone form one block, or the last one', () => {
  const box = (points: [number, number][]) => ({ x0: Math.min(...points.map(p => p[0])), x1: Math.max(...points.map(p => p[0])), y0: Math.min(...points.map(p => p[1])), y1: Math.max(...points.map(p => p[1])) });
  const alone = [...placementHints(chain(20, false)).values()];
  expect(alone.length).toBe(20);
  // 20 stations: 4 columns of 4-cell slots and 5 rows of 2 cells, from the origin.
  expect(box(alone)).toEqual({ x0: 0, x1: 12, y0: 0, y1: 8 });
  const mixed = chain(20);
  mixed.stations.slice(10).forEach(station => { station.zones = []; });
  const hints = placementHints(mixed);
  const zoned = box(mixed.stations.slice(0, 10).map(station => hints.get(station.ref)!));
  const rest = box(mixed.stations.slice(10).map(station => hints.get(station.ref)!));
  expect(zoned.x1 < rest.x0 || zoned.y1 < rest.y0).toBe(true);
  expect(rest.x0 >= zoned.x0 && rest.y0 >= zoned.y0).toBe(true);
});
