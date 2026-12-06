## 1. Catalogue and validate

- [x] 1.1 `src/schema.ts`, `src/validate.ts`: `metadata.title` and `spec.lines` of `MapLayout`, `members` of a zone, line stops and stations of the skill kinds, the named-map checks, `validateLoaded(loaded, skillItems?)`. Check: `npx vitest run test/unit/named-maps-catalogue.test.ts` (scenarios of the `catalogue` delta).
- [x] 1.2 `src/cli.ts`, `src/skills/source.ts` use: `stackledger validate --skills`. Check: `npx vitest run test/integration/named-maps.test.ts` (scenarios of the `validate-command` delta).

## 2. Map

- [x] 2.1 `src/map/model.ts`, `src/map/named.ts`, `src/views.ts`, `src/map/layout.ts`, `src/map/svg.ts`: the named map model and its drawing; the software map without claimed lines. Check: `npx vitest run test/unit/named-map-model.test.ts` (scenarios of the `metro-map` delta).

## 3. Site and build

- [x] 3.1 `src/site/named-maps.ts`, `src/site/data.ts`, `src/site/build.ts`: page data, report lines. `site/src/pages/maps/`, `SubNav.astro`, `Base.astro`, `lib/site.ts`. Check: `npx vitest run test/integration/named-maps.test.ts` (scenarios of the `catalogue-site` and `build-command` deltas); `npm run test:browser`.

## 4. Example and documentation

- [x] 4.1 `examples/northwind-family/`: validates and builds. Check: the integration test above builds it.
- [x] 4.2 `docs/catalogue-format.md`, `docs/site.md`, `docs/skills.md`, `docs/map.md`, `docs/architecture.md`, `docs/roadmap.md`, `AGENTS.md`, `README.md`, ADR 12 note. Check: `npx vitest run test/integration/docs.test.ts`.

## 5. Integration

- [x] 5.1 Full suite. Check: `npm run build && npm test && npm run test:browser`.

| Capability | Scenarios | Test |
|---|---|---|
| catalogue | Skill stop, Unknown kind of stop, Stop that is a licence, Named layouts are not counted, Skill station on the software map, Zone declared only on a named map, Members on the software map, Named map, Line that does not exist, Line listed twice, Empty list, Same line on two maps, Stop without position, Position without stop, Member that is not a station, Skill stop on a line no named map lists, Map name in a page path | test/unit/named-maps-catalogue.test.ts (unit) |
| validate-command | Skill found, Qualified name, Plain name of a plugin item, Skill missing, Ambiguous name, Wrong kind, No skill set, Folder that cannot be read, Read-only | test/integration/named-maps.test.ts (integration) |
| metro-map | Software and skill station on one line, Title, Legend of software only, Station without position, Skill not in the set, Zone shared by a station, Software map unchanged | test/unit/named-map-model.test.ts (unit) |
| catalogue-site | List, Station links, No named map, Empty map, Hostile name, No backdrop, Behind the same sign-in | test/integration/named-maps.test.ts (integration), test/browser/named-maps.spec.ts (e2e) |
| build-command | Skill not in the set, No skill set, Suggested position, Control character, No named map | test/integration/named-maps.test.ts (integration) |
