## 1. Pages and navigation

- [x] 1.1 Tabs and sub-navigation (`site/src/components/Header.astro`, `SubNav.astro`):
  - catalogue-site "Tab bar":
    - "Tabs with a skill set", "Skills tab without skill lines", "Skill set with no item", "Products tab", "Processes tab": `test/integration/site-overview.test.ts` (integration);
    - the phone scenarios: `test/browser/site.spec.ts`, `products.spec.ts`, `processes.spec.ts` (e2e);
    - the other scenarios: their existing tests, unchanged.
  - catalogue-site "Layout":
    - "Software sub-navigation", "Software overview marked", "Reports link": `test/integration/site-overview.test.ts` (integration);
    - the others: their existing tests.
  - skills-site "Skills sub-navigation" ("Rules page", "No Map without lines", "Skills overview marked") and "Skills pages" ("No skill set"): `test/integration/site-skills.test.ts` (integration), `test/browser/site-skills.spec.ts` (e2e).
  - Existing tests whose tab targets or menus change: `test/integration/site.test.ts`, `site-home.test.ts`, `site-skills.test.ts`.

## 2. Software overview

- [x] 2.1 `src/site/overview.ts` (new): the modules' data, placed with `place()`.
  - "Cost by owner and zone" (Cost in two currencies, Only incomplete licences), "Most depended on" (Six components with dependants, No dependant), "Missing fields" (Incomplete licence, No incomplete licence), "Journeys and maps" (Journeys without named maps, Seven journeys).
  - Test: `test/unit/site-overview.test.ts` (unit).
- [x] 2.2 `site/src/pages/overview/software.astro`:
  - "Software overview page" (Three modules in order, Empty catalogue, Component named overview);
  - "Workbench module" (Module without a state, State badge is inert).
  - Test: `test/integration/site-overview.test.ts` (integration).

## 3. Skills overview

- [x] 3.1 The skills modules' data in `src/site/overview.ts`:
  - "Marketplaces module" (Marketplace shipped by a product, Only loose items), "Software the skills need" (No item names software, Two items need one component), "Skill journeys module" (Seven journeys, No lines), "Skills in processes module" (Six items in processes, No process).
  - Test: `test/unit/site-overview.test.ts` (unit).
- [x] 3.2 `site/src/pages/overview/skills/[...list].astro` (a rest-parameter route, so it is absent without a skill set):
  - "Skills overview page" (Four modules in order, Set with no item).
  - Test: `test/integration/site-overview.test.ts` (integration).

## 4. Documentation and checks

- [x] 4.1 Update the documentation named in the proposal. Retake the screenshots with `node scripts/screenshots.mjs`, adding the two overview pages.
  - Check: `test/integration/docs.test.ts`.
- [x] 4.2 Checks: `npm test`, `npm run test:browser`, `npx tsc --noEmit`, `openspec validate --all --strict`.
