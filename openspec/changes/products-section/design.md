## Context

Backstage already models products: `Domain` (a family), `System` (a product) and `Component.spec.system` (its parts). stackledger accepted these and ignored them. Phase 5 reads them and adds a Products division under the Workbench layout of phase 3.

## Decisions

1. **Follow Backstage, add only what it lacks.** Domain, System and `spec.system` keep their Backstage meaning; four `stackledger/` annotations add what Backstage has no field for (channel, published licence, marketplace, family map). No new stackledger kind. *Alternative:* a `stackledger/v1alpha1` `Product` kind; rejected because Backstage catalogues would need a second description of the same product.
2. **Warnings for references, errors for the document's own fields.** A reference to another document (`spec.domain`, `spec.system`) that matches no valid item, and an invalid link, are warnings and the value is not used: a catalogue may point at items kept elsewhere, and these fields were accepted while ignored. A system's or domain's own required field (`spec.owner`, as Backstage requires), a secret-like key and a malformed `stackledger/` annotation are errors, as on a component. This is a small break, named in the proposal.
3. **External URLs stay exact and per page.** The URL scan gets an allow-list per output file (path → URLs), built from the home links (root `index.html`) and each item's shown links (its own page). A URL is allowed only in an `a href` of the file it belongs to. The link URL rule is the home links' rule, so one validator serves both.
4. **Families under their own path.** `/families/<domain>/` beside `/products/<system>/`: a domain and a system may share a name (Backstage allows it), so one folder for both would collide. Both belong to the Products tab.
5. **One join step.** A new `src/site/products.ts` builds the products data in `prepareBuild`, after the skill set and the named maps, because it needs both (marketplace plugins, family map). The data goes into `site.json` as `products`, like `maps`; pages read it as they read `maps`.
6. **Channels are free identifiers.** A fixed list (npm, maven-central…) would need a release for every new registry; identifiers of lowercase letters, digits and hyphens are safe to show and to group.
7. **The family map reuses the named map drawing.** The family page draws the domain's named map with the component that draws `/maps/<name>/`, so zoom, pan and both themes behave the same.
