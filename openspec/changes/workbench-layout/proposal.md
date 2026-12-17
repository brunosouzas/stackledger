# The Workbench layout on signwright 0.30.0 (SW-445 phase 3)

## Problem

The site pins `@brunosouzas/signwright` 0.20.0. Release 0.24.0 broke its identity: IBM Plex replaced the Source fonts, orange means only "blocked", stackledger's accent is a new blue, and the marks come in two forms. The home is a banner and two link cards, and it does not say what needs a decision. The navigation is fixed at two divisions. Lists and reports overflow sideways on a phone. The site still carries the Astroplate base and overrides it. Phase 1's audit left findings 2 to 6, 9 and 10 for this layout.

The owner chose the Workbench direction in the studio of 2026-12-16 (vault `10-personal/projects/stackledger/evidence/2026-12-16-estudio-bancada.md`). The page tokens it needed came in signwright 0.30.0 (SW-446).

## What changes

- **Package:** `@brunosouzas/signwright` pinned at exactly `0.30.0`. The fonts are IBM Plex Sans, Serif and Mono, from `@fontsource/ibm-plex-*`; the Source packages leave. The accent is `#0019A8` in light and `#5B7BFF` in dark. The favicon, link icons, footer symbol and how-it-works diagram are drawn again by the package.
- **Tab bar:** the header becomes a tab bar. It holds the Signature mark and the site title, then a tab for each division that has data: Overview (`/`), Software and, with a skill set, Skills. Products and Processes are not tabs until phases 5 and 6. Each division keeps its sub-navigation, and both start with Map.
- **Home:** at the head, the Part (the stackledger memory stick), the title and the text. Below them, a grid of modules. Each module is titled by the question it answers, can carry a `stateSign`, and ends with a link to the full page. The modules are: "Needs attention" with four kinds of items, the map (2 × 2), cost, renewals with the `.ics` file, the software counts, the skills counts and the links. A module without data is not drawn, and the modules fill whole rows at 4, 2 and 1 columns. The banner goes.
- **Page tokens:** spacing, container, gutter and margin read `--ds-site-space-*` and `--ds-site-grid-*`. The pages get their side padding back at every width.
- **Phone:** below 640 px each row of the software list, the skills list, the rules index and the report tables becomes a labelled block, with no sideways scroll.
- **Astroplate removed:** `LICENSE-astroplate`, the base rules and the code derived from the theme (layout, header, footer, theme switch) go. One hand-written stylesheet, `site.css`, replaces them. The build still writes the `spec.site.colors` override into `override.css`.
- **Audit findings (2 to 6, 9, 10):**
  - Named-map lines are linked from component and skill pages.
  - A component on no line has no Journeys section.
  - Skill-journey links point to the journey on `/skill-map/`.
  - Marketplaces are named by their titles.
  - `/skills/` gets plugin and marketplace columns and a marketplace filter.
  - The skill map without lines has no controls, and the Skills sub-navigation then has no Map.
  - A named map's headings and stop names match its legend.

## Capabilities

### Modified Capabilities

- `catalogue-site`: layout and tab bar, look, fonts, accent, family mark, home page, page spacing, lists on a phone, component page journeys, named map pages; "Home banner art" is removed.
- `skills-site`: sub-navigation order, skills list columns and filter, empty skill map, journey links and marketplace titles, named-map lines on item pages.
- `metro-map`: "Themes" names IBM Plex Sans.
- `catalogue-pipeline`: the how-it-works diagram embeds IBM Plex, and site art writes no banner.

## Out of scope

- The division pages as grids of modules: Software and Skills keep their pages in the new frame. Grids for those pages come when Products and Processes add modules (phases 5 and 6).
- The process page and the `flow` format on it, including its dark ground (phase 6, `Process` kind).
- The demo rebuild, and making it public (phase 4).
- The Products section and the isometric pieces (phase 5).
- Currency conversion: amounts are never converted.
- New catalogue fields or settings. `spec.site.*` keeps its keys.
- The map's own drawing: its renewal ring stays the package's orange `renewalRing`.
- The process page is not in this phase. The card puts the `Process` kind in phase 6, and a process page needs that kind. The contract's fallback for the page (TRI-2, light `flow` in a frame) therefore does not apply yet.

## Implicit requirements

- **Errors and invalid input:** every added requirement has an error or boundary scenario. Broken `Settings` still give the default title, colours and text, and no links ("Look and theme", "Home links"). A licence with an unknown cost shows on the home as incomplete, never as zero.
- **Limits:** "Needs attention" shows at most 8 items and "Renewals" at most 5; both then count the rest and link to `/reports/`. The tab bar fits a 60-character title at 375 px.
- **Repetition and idempotency:** the home is computed at build from the same report data as `/reports/`, so two builds of one catalogue on one date give the same pages. `scripts/site-art.mjs` writes the same bytes on every run.
- **Concurrency:** n/a. The build is one process, as before.
- **Security:** no inline code, no new external request, the same CSP. The labelled phone blocks use CSS `attr()` only. Every new SVG file is checked as inert.
- **Logs and observability:** n/a. The build prints nothing new.

## Open questions (G1)

1. **Division pages:** the contract says each division is also a grid of modules. The spec keeps the Software and Skills pages as they are, in the new frame, and defers their grids to phases 5 and 6 (recommended, and written into "Out of scope"). Today each of those divisions has only one page per question, so a grid would repeat its sub-navigation. Agree, or make their grids now?
2. **Rest of audit 3 and 10:** three items have no requirement. They are a Journeys page in the Skills division, renaming "Journeys affected" and "Skills affected" on an item page, and redrawing a zone's long hull on a named map. The recommendation is to leave all three out: the skill journeys are on `/skill-map/`, the two headings list different things, and the hull is the map engine's, not the layout's. The alternative is to add them here.
3. **"Still used" for a deprecated component:** the spec counts a served component that lists it directly in `spec.dependsOn` (recommended). It could also count a line that stops at it, or a skill that declares it.
4. **Skills tab:** the spec opens `/skill-map/` when the skills map has lines and `/skills/` otherwise, as the Software tab opens the map. The alternative is always `/skills/`.

## Documentation

- `README.md`: the screenshot line and the identity paragraph.
- `docs/site.md`: the layout, the home modules, the marks, fonts and accent, the phone lists, and no Astroplate.
- `docs/architecture.md`: the module map, for the home data and grid helper.
- `docs/skills.md`: the "What the site shows" rows for the skills list, the skills map without lines and the item pages.
- `docs/roadmap.md`: a row for this change.
- `docs/demo.md`: no change (phase 4).
- `AGENTS.md`: its identity line (Source fonts, accent and art).
- `docs/map.md` (the font and the neighbourhood centre), `site/README.md`, the description in `scripts/favicon.json`, and the generated `docs/images/map-light.svg`, `map-dark.svg` and `test/fixtures/map-0.8.1/`, which are drawn again.
- New `docs/adr/0014-the-site-is-a-workbench.md`, with a row in `docs/adr/README.md`. It records the tab bar of divisions with data, the home as modules that answer questions with a state, and the end of the Astroplate base. These rules come from the vault's ADR-003 and the studio contract, and an open-source repository must hold them itself. The marks follow signwright ADR 0021, and the colours follow its ADR 0017.
- Vault, after the merge: `10-personal/projects/stackledger/` changelog and roadmap.
