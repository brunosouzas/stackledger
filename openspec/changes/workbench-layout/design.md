# Design: workbench-layout

The contract is the studio of 2026-12-16: the vault note `10-personal/projects/stackledger/evidence/2026-12-16-estudio-bancada.md` and the SW-445 card. The decisions below are the ones that contract leaves open.

## 1. Fonts

signwright 0.30.0 ships IBM Plex as TTF only, in five faces: Sans 400 and 700, Serif 700, Mono 400 and 700. It has no Serif italic, and the site needs that face for the wordmark. The site keeps Astro's Fonts API and the `@fontsource` packages, at exactly these versions:

| Package | Version | Faces |
|---|---|---|
| `@fontsource/ibm-plex-sans` | 5.3.1 | 400, 600, 700 |
| `@fontsource/ibm-plex-serif` | 5.3.1 | 700 normal and italic |
| `@fontsource/ibm-plex-mono` | 5.3.2 | 400 |

All three are latin `woff2` files under OFL 1.1. IBM Plex stops at 700, so the map's 900 labels become 700. Rejected: reading the package's TTFs. They are larger, and they have no italic.

## 2. Marks

- **Header:** the Signature for each surface. `scripts/site-art.mjs` writes `site/public/signature-light.svg` and `signature-dark.svg` with `symbol({ brand: 'stackledger', surface })`. The Signature's letter takes the text colour, so one file cannot serve both themes.
- **Favicon:** stays `format: favicon`, as the package draws it.
- **Home head:** the Part, `part-light.svg` and `part-dark.svg`, from `form: 'part'`, shown at 48 CSS px. ADR 0021 asks for 24 px or more.
- **Gone:** `home-banner.svg`, its spec and `ledgerMark` on the site. The maps keep their own pieces.

## 3. Home data and the grid

`src/site/home.ts` computes the home's modules at build, from the same `Report` as `/reports/` and from the view's components:

- **Attention:**
  - Overdue renewals are `failure`.
  - Incomplete licences are `blocked`.
  - Renewals in the window are `transitional`, by date.
  - Deprecated components that something still depends on are `transitional`, by name.
  - At most 8 items, then a count of the rest.
  - The module's state is the worst present, in the order failure, blocked, transitional. With no item, the state is `healthy`.
- **Cost:** the recurring totals per currency, monthly and yearly, never converted. It counts the incomplete licences, and its state is `blocked` when any licence is incomplete.
- **Renewals:** the overdue renewals and the next ones, at most 5, and the `.ics` link. Its state is `failure` when a renewal is overdue, `transitional` when one falls in the window, `healthy` otherwise.
- **Software, skills and links:** counts and links as today. Skills adds journeys and marketplaces.

A module "has no data" when its source is empty:

| Module | Drawn when |
|---|---|
| map | a line is drawn |
| cost, renewals | the catalogue has a licence |
| skills | there is a skill set |
| links | `spec.site.home.links` is set |
| attention, software | always |

**Placement:** a pure function `placeModules(modules, columns)` gives each module its column span and row span, for 4, 2 and 1 columns.

- Widths at 4 columns: attention 2, map 2 × 2, cost 1, renewals 1, software 1, skills 1, links 2.
- At 2 columns, the 4-wide spans become 2 and the others keep their width.
- At 1 column, every module is 1 × 1.
- The function packs the modules in order. Each row that would be left short gets its last module stretched to the row's end, and a map without a module beside it takes the full width.

The template writes the spans as classes (`span-c2`, `span-r2` and so on), one set for each breakpoint, so the CSS needs no script. A unit test checks that the boxes tile a rectangle for every subset of modules.

## 4. State signs

`stateSign` is drawn at build into small SVG strings, the same way `src/site/ui-icons.ts` writes the interface icons. It is written inline with `aria-hidden="true"`, next to a visible word: Overdue, Incomplete, Renews, Deprecated, or "Nothing needs attention". The colour never carries the state alone (signwright ADR 0017).

## 5. Spacing and the stylesheet

- **One stylesheet:** `site/src/styles/site.css` replaces `base.css` and `override.css`, together with `pages.css`, which moves into it.
- **Spacing:** every `margin`, `padding` and `gap` value is `0`, `auto` or a `var(--ds-site-space-*)`.
- **Container:** at most `--ds-site-grid-container` wide. Its side padding is `--ds-site-grid-margin` below 640 px and `--ds-site-grid-gutter` from 640 px.
- **Gaps:** the module grid's gap is `--ds-site-grid-gutter`.
- **Breakpoints:** they stay literals (`640px`, `1024px`), as SW-446 decided. A unit test parses `site.css` to check the spacing rule.

## 6. Phone lists

- Each table cell carries `data-label`, its column heading.
- Below 640 px, `table`, `tr` and `td` display as blocks, and `td::before` shows `content: attr(data-label)`.
- The header row is hidden visually but kept for screen readers.
- No script; the CSP is unchanged.

## 7. Tab bar

- **Order:** the Signature and the title (to `/`), then the tabs Overview, Software and Skills, then the theme switch.
- **Targets:** Software opens `/map/`. Skills opens `/skill-map/` when the skills map has a line, otherwise `/skills/` (open question 2).
- **Current tab:** marked with `aria-current="page"`. On the home that is Overview, on other pages their division.
- **Sub-navigation:** stays under the bar. Software has Map, Maps, List, Journeys and Reports. Skills has Map (only with lines), List and Rules.
