## 1. Code

- [x] 1.1 `src/discovery/annotations.ts`, `src/validate.ts`: accept `stackledger/journeys`; warn on an empty and a repeated name; the allowed-keys message names it. Check: `npx vitest run test/unit/annotations.test.ts test/unit/project-journeys.test.ts`.
- [x] 1.2 `src/site/project-journeys.ts`: the per-project view from `SkillsData` and the declared names; the report lines. `src/site/data.ts`, `src/site/skills-data.ts`: `skillJourneys` on `ComponentPage`, `followedBy` on skills map lines. `src/site/build.ts`: join both in `prepareBuild`. Check: `npx vitest run test/unit/project-journeys.test.ts`.
- [x] 1.3 `site/src/pages/software/[name].astro`, `site/src/pages/skill-map/[...map].astro`: the section and the lists. Check: `npm run test:browser`.

## 2. Example, tests and documentation

- [x] 2.1 `examples/northwind-journeys/catalogue/catalog-info.yaml`: components that follow journeys; the example still validates and builds.
- [x] 2.2 `docs/skills.md`, `docs/catalogue-format.md`, `docs/site.md`, `docs/architecture.md`, `docs/roadmap.md`, `AGENTS.md`, `README.md`. Check: `npx vitest run test/integration/docs.test.ts`.

## 3. Integration

- [x] 3.1 Full suite. Check: `npm run build && npm test && npm run test:browser`.

| Capability | Scenarios | Test |
|---|---|---|
| catalogue | Valid discovery annotations, Unknown discovery source, Empty identifier, Other annotations untouched, Journeys annotation, Empty journey name, Journey written twice, Several components follow one journey, Journeys on a licence | test/unit/annotations.test.ts (unit) |
| skills-site | Skills and marketplaces of a project, Skill shared by two journeys, Order follows the map, Items of two marketplaces, Loose skill, Name that matches no journey, Name in another case, No declaration, No skill set, Hostile journey name | test/unit/project-journeys.test.ts (unit), test/browser/site-skills.spec.ts (e2e) |
| skills-site | Followed by two components, Followed by nobody, Nobody declares journeys | test/unit/project-journeys.test.ts (unit), test/browser/site-skills.spec.ts (e2e) |
| build-command | Unknown journey, Journey declared but not drawn, No skill set, Nothing declared, Control character in a name | test/unit/project-journeys.test.ts (unit), test/integration/build-skills.test.ts (integration) |
