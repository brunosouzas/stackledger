## 1. Code

- [x] 1.1 `src/skills/lines.ts`: `resolveZone`, `zoneKey` and `zoneMembers` for marketplaces, `loose` and playbooks; `marketplace` on `SetItem`; the zone check. Check: `npx vitest run test/unit/skills-journeys.test.ts test/unit/skills-lines.test.ts`.
- [x] 1.2 `src/skills/walk.ts`, `source.ts`: the extra map file (`WalkOptions.mapFile`) read first, once by real path. Check: same tests (Extra skills map file).
- [x] 1.3 `src/skills/metro.ts`: zone keys. `src/site/skills-data.ts`, `site/src/pages/skill-map/[...map].astro`, `SkillItem.astro`, `src/map/svg.ts`: texts and the filter label. Check: `test/unit/skills-journeys.test.ts` (Filter label) and `npm run test:browser`.
- [x] 1.4 `src/schema.ts`: `spec.skills.map`. `src/site/skills-build.ts`: pass it to the set. `src/skills/command.ts`, `src/cli.ts`: `--map` and the usage line. Check: `test/unit/settings.test.ts`, `test/integration/build-skills.test.ts`, `test/integration/skills-validate.test.ts`.

## 2. Example, tests and documentation

- [x] 2.1 `examples/northwind-journeys/`: three fictitious marketplaces, a loose skill and a catalogue with its map file; it validates with no problem and builds.
- [x] 2.2 `docs/skills.md`, `docs/map.md`, `docs/catalogue-format.md`, `README.md`, `AGENTS.md`, `docs/architecture.md`, `docs/roadmap.md`. Check: `npx vitest run test/integration/docs.test.ts`.

## 3. Integration

- [x] 3.1 Full suite. Check: `npm run build && npm test && npm run test:browser`.

| Capability | Scenarios | Test |
|---|---|---|
| skill-source | Journeys without playbooks, Shared item, Item on no line, Qualified agent, Ambiguous plain name, Unique plain name | test/unit/skills-journeys.test.ts (unit) |
| skill-source | Map file outside the folders, Same file twice, Extra file wins the layout, Missing extra file | test/unit/skills-journeys.test.ts (unit) |
| skill-source | Marketplace as a zone, Prefixed marketplace, Loose zone, Zone that is not a playbook, Playbook and marketplace with one name | test/unit/skills-journeys.test.ts (unit); Zone that is not a playbook also test/unit/skills-lines.test.ts |
| skill-source | Playbook as a zone, Only direct members, One skill in two zones, Second layout, One line name in two files | test/unit/skills-lines.test.ts (unit, unchanged) |
| catalogue | Map file path, Map file with another name, and the folder scenarios | test/unit/settings.test.ts (unit) |
| build-command | Journeys in the catalogue, Missing map file, Map setting without folders | test/integration/build-skills.test.ts (integration) |
| skills-validate-command | Map file of the catalogue, Map option without a value, Map path is a folder; Help wins, No subcommand, Unknown subcommand, Unknown option | test/integration/skills-validate.test.ts (integration) |
| metro-map | Marketplace zones, Item in a marketplace and a playbook zone, Overlapping zones | test/unit/skills-journeys.test.ts, test/unit/skills-metro.test.ts (unit) |
| skills-site | Filter label, Filter by a marketplace zone, Highlight a skill line, Filter by a playbook zone, No zone filter without zones, Station link, Map without JavaScript | test/unit/skills-journeys.test.ts (Filter label), test/browser/site-skills.spec.ts (e2e, "Journeys and marketplace zones") |
| skills-site | No skill lines | not tested: the page text is checked by reading the template; the empty state has no fixture in the browser build |
