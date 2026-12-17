## Why

The site can say what a team *uses* but not what it *builds*: a paid editor and a connector the team publishes are both one row of the software list. Phase 5 of SW-445 (vault ADR-003, the Workbench study) adds a Products division. The Backstage way of describing products, `Domain` for a family and `System` for a product with `Component.spec.system` for its parts, is already valid input to stackledger; it is only ignored. Items also cannot point at their repository, docs or registry page, because the site allows external links on the home only.

## What changes

- **`Domain` and `System` are read.** They leave the ignored kinds. Each needs `spec.owner`, as Backstage requires. A `System` may name its family in `spec.domain`, and a `Component` its product in `spec.system`; a reference that matches no valid item is a warning, not an error.
- **Product annotations.** On a `System`: `stackledger/channel` (where it ships: a comma list such as `npm, maven-central`), `stackledger/spdx` (the licence it is published under, an SPDX expression) and `stackledger/marketplace` (the Claude Code plugin marketplace it ships, joined to the skill set). On a `Domain`: `stackledger/map`, a named map of the family.
- **Entity links.** Backstage's `metadata.links` (`url`, optional `title` and `icon`) on components, licences, systems and domains, shown on their pages and opening in a new tab. site-security allows an absolute URL on an item page only when it equals a link of that item.
- **Products division.** A Products tab (after Skills) when the catalogue has a `System`; `/products/`, a grid of modules (families, products, channels, published under); `/products/<system>/`, the product page (family, owner, channels, published under, links, parts, plugins and skills of its marketplace); `/families/<domain>/`, the family page (its products and its named map); a products module on the home.
- **Joins.** A component page names its product, and the software list gains a Product column when any component has one. A skill page whose marketplace a product ships names that product.

## Inferred, to confirm at G1

- The products module on the home ("What do we build?") and the `Shipped by` line on skill pages were not asked for in words; they follow from "Fica nos dois" and the marketplace answer.

## Out of scope

- The module grids of the Software and Skills divisions (phase 6, with Processes).
- Isometric pieces (signwright ADR 0028) on product pages.
- A check of SPDX IDs against the SPDX list, versions, or anything read from product repositories (drift).
- `API`, `Group`, `User`, `Location` and `Template` stay ignored (Group and User still give owner names). `spec.owner` is not resolved to a Group or User, as for components today.
- Products in the MCP server, the staff view and `stackledger report`.
- A sub-navigation for Products.
- `metadata.links` on `Line`, `MapLayout` and `Settings`.
- Marketplace zones on the skills map linking to the product.

## Implicit requirements

- **Errors and invalid input:** requirements. References (`spec.domain`, `spec.system`) that match no valid item and invalid links are warnings, and the value is not used. A system or domain without `spec.owner`, with a secret-like key, or with a malformed `stackledger/` annotation gets an error. **Compatibility:** a Backstage catalogue whose `System` or `Domain` lacks the owner Backstage itself requires, or holds a secret-like key, now fails `stackledger validate`; the release notes say so.
- **Limits:** requirements. At most 20 links shown per item, a link title of at most 60 characters, at most 10 channels; the product and family pages are bounded by the catalogue's existing limits.
- **Repetition and idempotency:** n/a: the build is a pure function of its inputs; duplicate names of systems and domains follow the existing duplicate rule.
- **Concurrency:** n/a: one build process, no shared state.
- **Security:** requirements. External URLs stay exact-match and per page; the secret scan now covers `Domain` and `System`; the e-mail warning applies to them; the staff view drops them and every `metadata.links`.
- **Logs and observability:** requirement. Systems and domains count as documents in `validate`, no longer as ignored; a product marketplace the skill set lacks is a warning.

## Documentation

- `docs/catalogue-format.md`: the kinds, `spec.system`, annotations, `metadata.links`.
- `docs/site.md`: the Products division, the pages and joins.
- `docs/hosting.md`: the exception list of external URLs.
- `README.md`: the features list; `docs/architecture.md`: the new module.
- `docs/roadmap.md`: the row of the Products section.
- `examples/demo`: the Loomwork family as a `Domain` with three `System`s; `docs/images` retaken by `scripts/screenshots.mjs`.
- Vault, after merge: `10-personal/projects/stackledger/_index.md`.
