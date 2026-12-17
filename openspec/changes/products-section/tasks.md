## 1. Catalogue

- [ ] 1.1 Read `System` and `Domain` (schemas, pairs, `Served`, views): "Supported kinds" (Unsupported pair, Kind in the wrong case, Settings is a supported kind, System in the wrong apiVersion), "Ignored Backstage kinds" (Backstage catalogue with extra kinds, System is no longer ignored), "Fields outside the format" (all five), "Domain and System fields" (all four). Tests: `test/unit/identity.test.ts`, new `test/unit/products.test.ts` (unit).
- [ ] 1.2 `spec.system`, annotations and `stackledger/map` in `crossCheck`: "Product of a component" (both), "Product annotations" (all six). Test: `test/unit/products.test.ts` (unit).
- [ ] 1.3 `metadata.links` with the home link URL validator: "Entity links" (all five). Test: `test/unit/products.test.ts` (unit).
- [ ] 1.4 Counts and the marketplace warning: validate-command "Counts" (Mixed folder, System counted as a document), "Marketplace that a product ships" (all three). Tests: `test/integration/output.test.ts`, `test/integration/cli.test.ts` (integration).
- [ ] 1.5 Views: "Staff component fields" (Licence block on a component, Links and product on a component), "Products in the views" (both). Test: `test/unit/views.test.ts` (unit).

## 2. Site data and security

- [ ] 2.1 `src/site/products.ts` and its join in `prepareBuild`; `site.json` gains `products`. Verified by the page tests of group 3.
- [ ] 2.2 Per-file allow-list in the URL scan: site-security "No external requests" (Only local URLs, Home links are the only external URLs, Link URL outside the home), "Home links on the home" (Home link elsewhere), "Item links on item pages" (all four). Tests: `test/unit/site-relative.test.ts` (unit), `test/integration/site.test.ts` (integration).

## 3. Pages

- [ ] 3.1 Products tab: "Tab bar" (all eight). Tests: `test/integration/site-home.test.ts` (integration), `test/browser/site.spec.ts` (e2e, Tab bar on a phone).
- [ ] 3.2 Home: "Home page content" (all five), "Home grid" (all four), "Products module" (both). Tests: `test/unit/site-home.test.ts` (unit), `test/integration/site-home.test.ts` (integration), `test/browser/site.spec.ts` (e2e, Map two by two, Placement drawn as computed).
- [ ] 3.3 `/products/` and the product page: "Products page" (both), "Product page content" (all three), "Plugins of a product" (both). Test: new `test/integration/site-products.test.ts` (integration).
- [ ] 3.4 Family page with the named map: "Family page content" (both). Test: `test/integration/site-products.test.ts` (integration).
- [ ] 3.5 Component and list joins: "Product of a component on the site" (both). Test: `test/integration/site-products.test.ts` (integration).
- [ ] 3.6 Links on item pages: "Links on item pages" (both), "External links in a new tab" (all six). Tests: `test/integration/site-products.test.ts` (integration), `test/browser/site.spec.ts` (e2e, accessible names and The reader keeps their place).
- [ ] 3.7 Skill pages: skills-site "Product that ships a skill" (both). Test: `test/integration/site-skills.test.ts` (integration).

## 4. Demo and documentation

- [ ] 4.1 `examples/demo`: the domain `loomwork` with `stackledger/map: family`, the systems `loomwork-cli`, `loomwork-connectors` and `loomwork-skills`, `spec.system` on the parts, links on some items. Test: `test/integration/demo.test.ts` (0 errors, 0 warnings; the products pages exist).
- [ ] 4.2 Documentation named in the proposal; screenshots retaken with `node scripts/screenshots.mjs`. Check: `test/integration/docs.test.ts`.
- [ ] 4.3 Checks: `npm test`, `npm run test:browser`, `npx tsc --noEmit`, `openspec validate --all --strict`.
