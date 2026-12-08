## 1. Code

- [x] 1.1 `src/skills/frontmatter.ts`, `source.ts`: read `stackledger-software` (Playbook, Typo in a key, Unknown key with a list value, Unknown kind, List instead of a string, Software declared, Software written twice, Software as a list, Name no catalogue holds, Hidden characters in a name). Check: `npx vitest run test/unit/software-links.test.ts test/unit/skills-relations.test.ts` (unit).
- [x] 1.2 `src/skills/software.ts`, `src/cli.ts`: the `validate` warnings (Missing component, A licence is not a component, No skill set). Check: `npx vitest run test/integration/software-links.test.ts` (integration).
- [x] 1.3 `src/site/software-links.ts`, `skills-data.ts`, `data.ts`, `build.ts`: links, affected skills, report (Linked software, Name not in the catalogue, Nothing declared, Two skills use one component, Component nobody declares, Through a dependency, Through a relation, Licence page, Cycle, Nobody declares software, Declaring items first, Cut at the limit; build Missing component, Everything matches). Check: `npx vitest run test/unit/software-links.test.ts` (unit) and `test/integration/software-links.test.ts` (integration).
- [x] 1.4 `site/src/components/SkillItem.astro`, `Impact.astro`, `site/src/pages/software/[name].astro`: the sections. Check: `npx playwright test test/browser/software-links.spec.ts` (e2e: Linked software, Two skills use one component, Through a dependency, Through a relation, Licence page).

## 2. Example and documentation

- [x] 2.1 `examples/northwind-journeys/`: skills that declare components, with a dependency and a licence; it still validates with no warning about software.
- [x] 2.2 The documents the proposal names. Check: `npx vitest run test/integration/docs.test.ts`.

## 3. Integration

- [x] 3.1 Full suite: `npm run build && npm test && npm run test:browser`.
