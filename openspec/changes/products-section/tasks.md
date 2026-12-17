## 1. Catalogue

- [ ] 1.1 Read `System` and `Domain` (schemas, pairs, `Served`): "Supported kinds" (all four), "Ignored Backstage kinds" (both), "Order of document checks" (all five), "Fields outside the format" (all five), "Domain and System fields" (both), "Products are scanned" (both). Tests: `test/unit/identity.test.ts`, new `test/unit/products.test.ts` (unit).
- [x] 1.2 References in `crossCheck`: "Product and family references" (all five). Test: `test/unit/products.test.ts` (unit).
- [x] 1.3 Annotations: "Channel and published licence" (all four), "Marketplace and family map" (all four), "Annotations of products" (both). Test: `test/unit/products.test.ts` (unit).
- [x] 1.4 `metadata.links` with the home link URL validator: "Entity links" (all seven). Test: `test/unit/products.test.ts` (unit).
- [x] 1.5 Counts and the marketplace warning: validate-command "Counts" (both), "Marketplace that a product ships" (all four). Tests: `test/integration/output.test.ts`, `test/integration/cli.test.ts` (integration), `test/integration/build.test.ts` (integration, Build counts the warning).
- [x] 1.6 Views: "Staff component fields" (both), "Staff licence fields" (all three), "Products in the views" (both). Test: `test/unit/views.test.ts` (unit).

## 2. Site data and security

- [x] 2.1 `src/site/products.ts` and its join in `prepareBuild`; `site.json` gains `products`. Verified by the page tests of group 3.
- [x] 2.2 Per-file allow-list in the URL scan: site-security "No external requests" (all three), "Home links on the home" (one), "Item links on item pages" (all four), "Map credit link" (both). Tests: `test/unit/site-relative.test.ts` (unit), `test/integration/site.test.ts` (integration).
- [x] 2.3 "Escaped catalogue text" (all three). Test: `test/integration/site.test.ts` (integration; Hostile link title in `test/integration/site-products.test.ts`).

## 3. Pages

- [x] 3.1 Products tab and layout: "Tab bar" (all nine), "Layout" (all nine). Tests: `test/integration/site-home.test.ts`, `test/integration/site.test.ts` (integration), `test/browser/site.spec.ts` (e2e, Tab bar on a phone, Four tabs on a phone, Theme remembered, Title opens the home).
- [x] 3.2 Home: "Home page content" (all five), "Home grid" (all four), "Workbench module" (all four), "Home module links" (both), "Products module" (all three). Tests: `test/unit/site-home.test.ts` (unit), `test/integration/site-home.test.ts` (integration), `test/browser/site.spec.ts` (e2e, Map two by two, Module parts, Placement drawn as computed).
- [x] 3.3 Product pages: "Products division pages" (both), "Product names and order" (both), "Products page" (all three; Last module fills its row also in `test/browser/site.spec.ts`, e2e), "Product page content" (all three), "Plugins of a product" (all three). Test: new `test/integration/site-products.test.ts` (integration).
- [x] 3.4 Family page with the named map: "Family page content" (all three). Test: `test/integration/site-products.test.ts` (integration).
- [x] 3.5 Component and list joins: "Product of a component on the site" (both), "Software list" (all five). Tests: `test/integration/site-products.test.ts`, `test/integration/site.test.ts` (integration), `test/browser/site.spec.ts` (e2e, Search, Nothing matches, Without JavaScript).
- [x] 3.6 Links on item pages: "Links on item pages" (both), "External links in a new tab" (all six), "Internal links in the same tab" (all three). Tests: `test/integration/site-products.test.ts`, `test/integration/site.test.ts` (integration), `test/browser/site.spec.ts` (e2e, accessible names, The reader keeps their place, Internal link in the same tab).
- [x] 3.7 Skill pages: skills-site "Product that ships a skill" (both). Test: `test/integration/site-skills.test.ts` (integration).

## 4. Demo, documentation and checks

- [x] 4.1 `examples/demo`: the domain `loomwork` with `stackledger/map: family`, the systems `loomwork-cli`, `loomwork-connectors` and `loomwork-skills`, `spec.system` on the parts, links on some items. Test: `test/integration/demo.test.ts` (0 errors, 0 warnings; the products pages exist).
- [x] 4.2 skills-validate-command "Rule IDs in the output" (Rule in both outputs, Problem without a rule in JSON) from the archive commit. Test: `test/integration/skills-validate.test.ts` (integration).
- [x] 4.3 Documentation named in the proposal; screenshots retaken with `node scripts/screenshots.mjs`. Check: `test/integration/docs.test.ts`.
- [x] 4.4 Upgrade note in `docs/catalogue-format.md` (a System or Domain without `spec.owner` or with a secret-like key now fails `validate`), and a `BREAKING CHANGE:` footer in the squash message if Bruno chooses it at G1.
- [x] 4.5 Checks: `npm test`, `npm run test:browser`, `npx tsc --noEmit`, `openspec validate --all --strict`.
