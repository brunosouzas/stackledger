## Context

ADR 15 makes a process structure in the catalogue. The Products division (`products-section`) is the template for the site: a join step in `prepareBuild`, a tab, a module grid with `placeModules<M>`, item pages, and a per-file URL allow-list.

## Decisions

1. **One `src/process.ts` for the catalogue, one `src/site/processes.ts` for the site.** This mirrors `product.ts` and `products.ts`. The join runs after the skill set and the products, because it needs both: the skill items for `uses`, and the products for followers and coverage.
2. **The flow is built from the steps, not written in the catalogue.** The build makes one `FlowSpec` per process: one lane, the steps wrapped in rows of up to 6 (`row = floor(i / 6)`, `col = i % 6`, which signwright accepts for 12 steps where one row of 8 is already too wide), `main` as every node in order, a link between each pair of neighbours, and a gate's node with the `decision` icon. The spec's `id` is the fixed slug `process-path`, never the process name, which may hold `_` or `.` that signwright's `SAFE_ID` refuses. Backticks in names are replaced by `'` in the drawing only, because signwright reads them as code markup; the page's text keeps them. `validateCoverSpec` runs for both layouts; any problem gives the list fallback and a build-report line.
3. **The flow SVG is inserted as signwright returns it.** `toSvg` escapes text and attributes, and the output uses `id`, `aria-labelledby` and `transform`, which the map's own allow-listed writer (`src/map/xml.ts`) refuses. Widening that writer for a foreign drawing would loosen the map's guard, so the flow goes through `Themed.astro`'s raw insertion, as the relation diagrams do. A test parses the output for `script`, `foreignObject`, `on*` and `href`.
4. **Four drawings per process.** Wide and standing, each light and dark. Ids already differ by suffix (`-standing`, `-dark`). CSS shows the wide pair from 1024 px and the standing pair below, so the wide drawing (800 to 933 units) is never scaled under its text size.
5. **Coverage is computed, not stored.** It is a pure function of the valid systems, components and processes, used by `/processes/` and the home module. "Gaps" counts its entries.
6. **`source` reuses the home link rule.** A link source joins the per-file allow-list keyed `processes/<name>/index.html`, as item links do.
7. **Compatibility.** A catalogue with a `Process` gets an unsupported-kind error from 0.20.0 and earlier, so it needs this release. `stackledger/processes` was an unknown-annotation warning before; it is now read.
