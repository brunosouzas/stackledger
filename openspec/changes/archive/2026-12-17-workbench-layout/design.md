# Design: workbench-layout

The contract is the studio of 2026-12-16: the vault note `10-personal/projects/stackledger/evidence/2026-12-16-estudio-bancada.md` and the SW-445 card. Its rules, which ADR 0014 records in this repository:

- A board of modules, each one answering a question.
- Each module may show one state, always with the sign and a word, never with colour alone.
- A plain ground, with the Signature in the bar and the Part only at the head of the home.
- The home opens with what needs attention, with the map 2 × 2 beside it.
- A module without data is not drawn, and the grid closes with no holes.
- Never: colour without a state, decorative drawings, amounts converted between currencies, or a board or dotted ground.

The decisions below are the ones that contract leaves open.

## 1. Fonts

signwright 0.30.0 ships IBM Plex as TTF only, in five faces: Sans 400 and 700, Serif 700, Mono 400 and 700. It has no Serif italic, and the site needs that face for the wordmark. The site keeps Astro's Fonts API and the `@fontsource` packages, at exactly these versions:

| Package | Version | Faces |
|---|---|---|
| `@fontsource/ibm-plex-sans` | 5.3.1 | 400, 600, 700 |
| `@fontsource/ibm-plex-serif` | 5.3.1 | 700 normal and italic |
| `@fontsource/ibm-plex-mono` | 5.3.2 | 400 |

All three are latin `woff2` files under OFL 1.1. IBM Plex stops at 700, so the 900 labels of the map and the journey strip (`src/map/svg.ts`, `src/map/strip.ts`) become 700. Rejected: reading the package's TTFs. They are larger, and they have no italic.

## 2. Marks

- **Header:** the Signature for each surface. `scripts/site-art.mjs` writes `site/public/signature-light.svg` and `signature-dark.svg` with `symbol({ brand: 'stackledger', surface })`. The Signature's letter takes the text colour, so one file cannot serve both themes.
- **Favicon:** stays `format: favicon`, as the package draws it.
- **Home head:** the Part, `part-light.svg` and `part-dark.svg`, from `form: 'part'`, shown at 48 CSS px. ADR 0021 asks for 24 px or more.
- **Gone:** `home-banner.svg`, its spec and `ledgerMark` on the site. The maps keep their own pieces.
- **Colours that left the package:** `scripts/how-it-works.json` used `color.state.caller` and `color.state.backend`, which 0.24.0 removed. Those boxes become `color.white`, as the package's upgrade table says. The map theme drops its unused `accent` field.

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
- **Renewals:** the overdue renewals and those in the window, by date then reference as `/reports/`, at most 5 then a count, and the `.ics` link. Its state is `failure` when a renewal is overdue, `transitional` when one falls in the window, `healthy` otherwise.
- **Software, skills and links:** counts and links as today. Skills adds journeys and marketplaces, and links Map only when the skills map draws a line.
- **Map:** the software map's SVG, the same drawing as `/map/`, written inline in both themes the way the map page writes it (the `Themed` component). It has no controls and no page script, so its stations are not links. It is scaled to the module's width and linked to `/map/`. The software module is always drawn, because its zero counts are an answer, not missing data.
- **Divisions:** the Software tab is always shown, because its list, map and reports exist even for an empty catalogue. The Skills tab is shown whenever the build is given a skill set, even one whose items were all rejected, because its pages then exist and say there are none.
- **Deprecated:** lifecycle `deprecated` as metro-map reads it (ignoring case), listed directly in a served component's `spec.dependsOn`. Other readings of "still used" (a line stops at it, a skill declares it) are a G1 question.
- **Map module:** drawn without the city backdrop, so the OpenStreetMap credit stays on `/map/` only.
- **Precedence:** a licence that is both overdue and incomplete is listed once, in its first group. A renewal date of `unknown` adds nothing, and `/reports/` already lists it under unknown dates.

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

The template writes the spans as classes (`w4-2 h4-2` for 4 columns, `w2-N h2-N` for 2, none for 1), one set for each breakpoint, so the CSS needs no script. A unit test checks that the boxes tile a rectangle for every subset of modules.

## 4. State badges

A badge is one SVG, 40 × 20 units, drawn at 20 CSS px high. On the left is a disc of `color.state.<state>`, `r` 7, with an ink stroke of 2 units, as the sign beside it has. On the right is `stateSign({ kind, cx: 29, cy: 10, r: 9 })`, the package's white disc and ink sign. The coloured part holds the state and the sign stands beside it, as signwright ADR 0017 and the `stateSign` README say. The flow badges' internal paths are not public, so the badge does not use them. It is drawn at build into a small SVG string, the same way `src/site/ui-icons.ts` writes the interface icons. It is written inline with `aria-hidden="true"`, and a visible word always follows it:

| Module | healthy | transitional | blocked | failure |
|---|---|---|---|---|
| attention (worst item) | Nothing needs attention | Renews or Deprecated | Incomplete | Overdue |
| cost | Complete | — | `<n> incomplete` | — |
| renewals | Nothing renews | Renews | — | Overdue |

The software, skills, map and links modules carry no badge.

## 5. Spacing and the stylesheet

- **One stylesheet:** `site/src/styles/site.css` replaces `base.css` and `pages.css`. `tokens.css`, the copied `ds-tokens.css`, the generated `override.css` (the `spec.site.colors` override, `src/site/build.ts`) and the build's `fonts.css` stay as they are.
- **Visually hidden:** the hidden header row uses `clip-path: inset(50%)`, `width: 1px` and `height: 1px`, with no negative margin.
- **Spacing:** every `margin`, `padding` and `gap` value is `0`, `auto` or a `var(--ds-site-space-*)`.
- **Container:** at most `--ds-site-grid-container` wide. Its side padding is `--ds-site-grid-margin` below 640 px and `--ds-site-grid-gutter` from 640 px.
- **Gaps:** the module grid's gap is `--ds-site-grid-gutter`.
- **Breakpoints:** they stay literals (`640px`, `1024px`), as SW-446 decided. A unit test parses `site.css` to check the spacing rule.

## 6. Phone lists

- Each table cell carries `data-label`, its column heading. The table, rows, header cells and cells carry `role="table"`, `row`, `columnheader` and `cell`, because a table shown as blocks loses its implicit roles in Chromium and WebKit.
- A `[hidden] { display: none }` rule comes after the block rules, so the search and filters keep hiding rows.
- The rules index (`/rules/`) is a list too, and follows the same pattern.
- The impact tables of item pages and the rules table of a skill page are not lists: they keep a frame that scrolls sideways, as today, now in `site.css`.
- Below 640 px, `table`, `tr` and `td` display as blocks, and `td::before` shows `content: attr(data-label)`.
- The header row is hidden visually but kept for screen readers.
- No script; the CSP is unchanged.

## 7. Tab bar

- **Order:** the Signature and the title (to `/`), then the tabs Overview, Software and Skills, then the theme switch.
- **Targets:** Software opens `/map/`. Skills opens `/skill-map/` when the skills map has a line, otherwise `/skills/` (open question 2).
- **Current tab:** marked with `aria-current="page"`. On the home that is Overview, on other pages their division.
- **Sub-navigation:** stays under the bar. Software has Map, Maps, List, Journeys and Reports. Skills has Map (only with lines), List and Rules.
