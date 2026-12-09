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

test('Small map keeps the neighbour rule', () => {
  const model = buildSkillsMapModel(largeSet({ marketplaces: 1, journeys: 2, stops: 4 }));
  expect(model.stations.length).toBeLessThan(MIN_STATIONS);
  expect(model.hints).toBeUndefined();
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

test('Stations on no zone form a last block', () => {
  const set = largeSet();
  const loose = { ...set, skills: set.skills.map(skill => ({ ...skill, marketplace: undefined, plugin: undefined })), map: { ...set.map, layout: { ...set.map.layout!, spec: { ...set.map.layout!.spec, zones: [] } } } };
  const model = buildSkillsMapModel(loose as never);
  expect(model.hints?.size).toBe(model.stations.length);
});
