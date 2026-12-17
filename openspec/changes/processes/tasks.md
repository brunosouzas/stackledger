## 1. Catalogue

- [ ] 1.1 The `Process` kind (schema, pairs, `Served`, views, counts):
  - catalogue: "Supported kinds" (all five), "Process fields" (all four);
  - catalogue-views: "Processes in the views" (both);
  - validate-command: "Counts" (both).
  - Tests: new `test/unit/processes.test.ts`, `test/unit/views.test.ts` (unit), `test/integration/output.test.ts` (integration).
- [ ] 1.2 Source, steps and uses:
  - "Process source" (all three), "Process steps" (all six), "What a step uses" (all three).
  - Test: `test/unit/processes.test.ts` (unit).
- [ ] 1.3 The annotation:
  - "Processes annotation" (both), "Discovery annotations" (all four), "Annotations of products" (both).
  - Tests: `test/unit/processes.test.ts`, `test/unit/products.test.ts` (unit).

## 2. Site

- [ ] 2.1 `src/site/processes.ts`, the join in `prepareBuild`, the flow spec and the coverage.
  - "Process coverage" (both), "The path" (Path that does not fit).
  - Tests: new `test/unit/site-processes.test.ts` (unit), `test/integration/site-processes.test.ts` (integration).
- [ ] 2.2 URL scan and escaping:
  - site-security "Item links on item pages" (all five), "Escaped catalogue text" (all four), "Catalogue values in URLs" (one).
  - Tests: `test/unit/site-relative.test.ts` (unit), `test/integration/site-processes.test.ts` (integration).
- [ ] 2.3 Tab and layout:
  - "Tab bar" (all eleven), "Layout" (all ten).
  - Tests: `test/integration/site-processes.test.ts` (integration), `test/browser/processes.spec.ts` (e2e: Five tabs on a phone).
- [ ] 2.4 Home:
  - "Home page content" (all five), "Home grid" (all four), "Workbench module" (all four), "Home module links" (all three), "Processes module" (both).
  - Tests: `test/unit/site-home.test.ts` (unit), `test/integration/site-home.test.ts` (integration), `test/browser/site.spec.ts` (e2e: Placement drawn as computed, Map two by two, Module parts).
- [ ] 2.5 Pages:
  - "Processes division pages" (both), "Processes page" (both), "Process page content" (both), "The path" (Path on a desktop and a phone).
  - Tests: `test/integration/site-processes.test.ts` (integration), `test/browser/processes.spec.ts` (e2e).
- [ ] 2.6 Item pages:
  - "Processes on item pages" (both), skills-site "Steps that use a skill" (both).
  - Tests: `test/integration/site-processes.test.ts`, `test/integration/site-skills.test.ts` (integration).

## 3. Demo, documentation and checks

- [ ] 3.1 `examples/demo`: two processes and `stackledger/processes` on the Loomwork products.
  - One product follows none; that gap is intended and shown by coverage.
  - Test: `test/integration/demo.test.ts` (0 errors, 0 warnings; the processes pages exist).
- [ ] 3.2 Documentation named in the proposal. Screenshots retaken with `node scripts/screenshots.mjs`, with one process page added.
  - Check: `test/integration/docs.test.ts`.
- [ ] 3.3 Checks: `npm test`, `npm run test:browser`, `npx tsc --noEmit`, `openspec validate --all --strict`.
