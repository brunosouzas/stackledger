# The Workbench layout on signwright 0.30.0 (SW-445 phase 3)

## Problem

The site pins `@brunosouzas/signwright` 0.20.0. Release 0.24.0 broke its identity: IBM Plex replaced the Source fonts, orange means only "blocked", stackledger's accent is a new blue, and the marks come in two forms. The home is a banner and two link cards, and it does not say what needs a decision. The navigation is fixed at two divisions. Lists and reports overflow sideways on a phone. The site still carries the Astroplate base and overrides it. Six audit findings from phase 1 were left for this layout.

The owner chose the Workbench direction in the studio of 2026-12-16 (vault `10-personal/projects/stackledger/evidence/2026-12-16-estudio-bancada.md`). The page tokens it needed came in signwright 0.30.0 (SW-446).

## What changes

- **Package:** `@brunosouzas/signwright` pinned at exactly `0.30.0`. The fonts are IBM Plex Sans, Serif and Mono, from `@fontsource/ibm-plex-*`; the Source packages leave. The accent is `#0019A8` in light and `#5B7BFF` in dark. The favicon, link icons, footer symbol and how-it-works diagram are drawn again by the package.
- **Tab bar:** the header becomes a tab bar. It holds the Signature mark and the site title, then a tab for each division that has data: Overview (`/`), Software and, with a skill set, Skills. Products and Processes are not tabs until phases 5 and 6. Each division keeps its sub-navigation, and both start with Map.
- **Home:** at the head, the Part (the stackledger memory stick), the title and the text. Below them, a grid of modules. Each module is titled by the question it answers, can carry a `stateSign`, and ends with a link to the full page. The modules are: "Needs attention" with four kinds of items, the map (2 × 2), cost, renewals with the `.ics` file, the software counts, the skills counts and the links. A module without data is not drawn, and the modules fill whole rows at 4, 2 and 1 columns. The banner goes.
- **Page tokens:** spacing, container, gutter and margin read `--ds-site-space-*` and `--ds-site-grid-*`. The pages get their side padding back at every width.
- **Phone:** below 640 px each row of the software list, the skills list and the report tables becomes a labelled block, with no sideways scroll.
- **Astroplate removed:** `LICENSE-astroplate`, `override.css` and the base rules go. The site's own stylesheet replaces them.
- **Audit findings:**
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

## Implicit requirements

- **Errors and invalid input:** broken `Settings` still give the default title, colours and text, and no links ("Look and theme", "Home links"). A licence with an unknown cost shows on the home as incomplete, never as zero.
- **Limits:** "Needs attention" shows at most 8 items and then counts the rest. "Renewals" shows at most 5. Both link to `/reports/`.
- **Repetition and idempotency:** the home is computed at build from the same report data as `/reports/`, so two builds of one catalogue on one date give the same pages. `scripts/site-art.mjs` writes the same bytes on every run.
- **Concurrency:** n/a. The build is one process, as before.
- **Security:** no inline code, no new external request, the same CSP. The labelled phone blocks use CSS `attr()` only. Every new SVG file is checked as inert.
- **Logs and observability:** n/a. The build prints nothing new.

## Open questions (G1)

1. **Division pages:** keep the current Software and Skills pages in the new frame, and leave module grids for those divisions to phases 5 and 6 (recommended), or turn them into module grids now?
2. **Skills tab:** open `/skill-map/` when the skill map has lines, otherwise `/skills/`, as the Software tab opens the map (recommended), or always `/skills/`?
3. **Version:** `feat:` (0.19.0, recommended). No setting, command or catalogue field changes, only the look. Or `feat!:`?

## Documentation

- `README.md`: the screenshot line and the identity paragraph.
- `docs/site.md`: the layout, the home modules, the marks, fonts and accent, the phone lists, and no Astroplate.
- `docs/architecture.md`: the module map, for the home data and grid helper.
- `docs/roadmap.md`: a row for this change.
- `docs/demo.md`: no change (phase 4).
- No ADR. The layout follows the vault's ADR-003 and the studio contract. The marks follow signwright ADR 0021, and the colours follow its ADR 0017.
- Vault, after the merge: `10-personal/projects/stackledger/` changelog and roadmap.
