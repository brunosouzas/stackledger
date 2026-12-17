## 1. Pages and navigation

- [ ] 1.1 Tabs and sub-navigation:
  - catalogue-site "Tab bar" (all eleven), "Layout" (all eleven);
  - skills-site "Skills sub-navigation" (all three), "Skills pages" (all four).
  - Tests:
    - `test/integration/site-overview.test.ts` (new; integration);
    - `test/browser/site.spec.ts`, `test/browser/products.spec.ts` and `test/browser/processes.spec.ts` for the phone and tab checks (e2e);
    - the existing tests whose tab targets change.

## 2. Software overview

- [ ] 2.1 `src/site/overview.ts` (new): the modules' data, placed with `place()`.
  - "Software overview modules" (all four), "Software overview links" (one).
  - Test: `test/unit/site-overview.test.ts` (unit).
- [ ] 2.2 `site/src/pages/overview/software.astro`:
  - "Software overview page" (all three).
  - Test: `test/integration/site-overview.test.ts` (integration).

## 3. Skills overview

- [ ] 3.1 The skills modules' data in `src/site/overview.ts`:
  - "Skills overview modules" (all four), "Skills overview links" (one).
  - Test: `test/unit/site-overview.test.ts` (unit).
- [ ] 3.2 `site/src/pages/overview/skills.astro`:
  - "Skills overview page" (both).
  - Test: `test/integration/site-overview.test.ts` (integration).

## 4. Documentation and checks

- [ ] 4.1 The documentation named in the proposal; the screenshots retaken with `node scripts/screenshots.mjs`, with the two overview pages added.
  - Check: `test/integration/docs.test.ts`.
- [ ] 4.2 Checks: `npm test`, `npm run test:browser`, `npx tsc --noEmit` and `openspec validate --all --strict`.
