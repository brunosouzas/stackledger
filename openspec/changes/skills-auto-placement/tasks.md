## 1. Placement

- [x] 1.1 `src/skills/placement.ts`, `src/skills/metro.ts`, `src/map/model.ts`, `src/map/suggest.ts`: target cells for a large skills map. Check: `npx vitest run test/unit/skills-placement.test.ts` (scenarios of the `metro-map` delta).

## 2. Documentation

- [x] 2.1 `docs/skills.md`, `docs/map.md`, `docs/architecture.md`, `AGENTS.md`, `docs/roadmap.md`. Check: `npx vitest run test/integration/docs.test.ts`.

## 3. Integration

- [x] 3.1 Full suite. Check: `npm run build && npm test`.

| Capability | Scenarios | Test |
|---|---|---|
| metro-map | Large map placed by zone, No unrouted hop, Deterministic placement, Stored positions kept, Sixteen stations, Stored cell near the limit, Stations of no zone | test/unit/skills-placement.test.ts (unit) |
