## 1. Catalogue

- [x] 1.1 The `Process` kind (schema, pairs, `Served`, views, counts):
  - catalogue: "Supported kinds" (all five), "Process fields" (all six);
  - catalogue-views: "Processes in the views" (both);
  - validate-command: "Counts" (all three: Process counted as a document).
  - catalogue: "Fields outside the format" (all six: Typo in a process), "Processes are scanned" (one).
  - Tests: new `test/unit/processes.test.ts`, `test/unit/views.test.ts` (unit), `test/integration/output.test.ts` (integration).
- [x] 1.2 Source, steps and uses:
  - "Process source" (all three), "Process steps" (all eight), "What a step uses" (all four); validate-command "Skills for named maps" (Process use not found).
  - Test: `test/unit/processes.test.ts` (unit).
- [x] 1.3 The annotation:
  - "Processes annotation" (all three), "Discovery annotations" (all four), "Annotations of products" (both).
  - Tests: `test/unit/processes.test.ts`, `test/unit/products.test.ts` (unit).

## 2. Site

- [x] 2.1 `src/site/processes.ts`, the join in `prepareBuild`, the flow spec and the coverage.
  - "Process coverage" (all four), "The path" (Path that does not fit, Twelve steps); build-command "Processes build report" (both).
  - Tests: new `test/unit/site-processes.test.ts` (unit), `test/integration/site-processes.test.ts` (integration).
- [x] 2.2 URL scan and escaping:
  - site-security "Item links on item pages" (all five), "Escaped catalogue text" (all five), "Catalogue values in URLs" (one).
  - Tests: `test/unit/site-relative.test.ts` (unit), `test/integration/site-processes.test.ts` (integration).
- [x] 2.3 Tab and layout:
  - "Tab bar" (all eleven), "Layout" (all ten).
  - Tests: `test/integration/site-processes.test.ts` (integration: the tab and page scenarios), `test/browser/processes.spec.ts` (e2e: Five tabs on a phone, Processes without sub-navigation), `test/browser/site.spec.ts` and `test/browser/products.spec.ts` for the other phone and theme scenarios.
- [x] 2.4 Home:
  - "Home page content" (all five), "Home grid" (all four), "Workbench module" (all four), "Home module links" (all three), "Processes module" (all three).
  - Tests: `test/unit/site-home.test.ts` (unit), `test/integration/site-home.test.ts` (integration), `test/browser/site.spec.ts` (e2e: Placement drawn as computed, Map two by two, Module parts).
- [x] 2.5 Pages:
  - "Processes division pages" (both), "Processes page" (both), "Process page content" (all four), "The path" (Path on a desktop and a phone), "Process names and order" (both).
  - Tests: `test/integration/site-processes.test.ts` (integration), `test/browser/processes.spec.ts` (e2e).
- [x] 2.6 Item pages:
  - "Processes on item pages" (both), skills-site "Steps that use a skill" (both).
  - Tests: `test/integration/site-processes.test.ts`, `test/integration/site-skills.test.ts` (integration).

## 3. Demo, documentation and checks

- [x] 3.1 `examples/demo`: two processes and `stackledger/processes` on the Loomwork products.
  - The third product follows none; that gap is intended and shown by coverage.
  - Test: `test/integration/demo.test.ts` (0 errors, 0 warnings; the processes pages exist).
- [x] 3.2 Documentation named in the proposal. Screenshots retaken with `node scripts/screenshots.mjs`, with one process page added.
  - Check: `test/integration/docs.test.ts`.
- [x] 3.3 ADR 15 set to Accepted in the file and `docs/adr/README.md`, citing the G1 comment.
- [x] 3.4 Checks: `npm test`, `npm run test:browser`, `npx tsc --noEmit`, `openspec validate --all --strict`.
