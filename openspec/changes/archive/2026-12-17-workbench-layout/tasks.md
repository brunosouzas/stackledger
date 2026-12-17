## 1. Package, fonts and art

- [x] 1.1 Pin `@brunosouzas/signwright` 0.30.0, replace the Source `@fontsource` packages with `@fontsource/ibm-plex-sans` 5.3.1, `-serif` 5.3.1 and `-mono` 5.3.2 (design §1) and update `src/site/build.ts`'s fonts, `src/map/themes.ts` (no accent) and the 900 weights of `src/map/svg.ts` and `src/map/strip.ts`. Verify:
  - catalogue-site "Look and theme": Source font packages and Lato shipped locally, `test/integration/site.test.ts` (integration).
  - "Font delivery": Source fonts shipped locally, Font CSS moved to a file and Missing font file in `test/integration/build.test.ts`; Accepted font CSS, Other style still fails and Font CSS differs between pages in `test/unit/site-relative.test.ts` (unit); Fonts load under the policy in `test/browser/site.spec.ts` (e2e).
  - "Font variables": Map drawn in the shipped face and Body and code faces in `test/browser/site.spec.ts` (e2e); Standalone map keeps the plain name in `test/integration/map.test.ts` (integration). Draw `docs/images/map-light.svg`, `map-dark.svg` and `test/fixtures/map-0.8.1/` again (`test/integration/map-example.test.ts`, `test/unit/map-backdrop.test.ts`).
  - "Wordmark": both scenarios in `test/browser/site.spec.ts` (e2e).
  - metro-map "Themes": its four scenarios in `test/unit/map-svg.test.ts` (unit); "Design system tokens": its four scenarios in `test/unit/map-svg.test.ts` (unit).
- [x] 1.2 `scripts/site-art.mjs` (and the description of `scripts/favicon.json`): the favicon, the Signature and the Part on each surface, the link icons, the symbols and the how-it-works diagram (its `color.state.caller` and `backend` boxes become `color.white`); delete `home-banner.json` and `home-banner.svg`. Verify:
  - catalogue-site "Family mark": Favicon is the family mark, Favicon is the cream tile with the blue s and the orange moon, and The ledger page stays in the banner in `test/unit/site-brand.test.ts` (unit); Header mark with a custom title and No other images in `test/integration/site.test.ts`; Mark in both themes in `test/browser/site.spec.ts` (e2e).
  - "Home links": Site art is inert in `test/unit/site-brand.test.ts`.
  - catalogue-pipeline "How it works diagram": all six scenarios, and "How it works generation": all three, in `test/unit/how-it-works.test.ts` and `test/unit/site-brand.test.ts` (unit).

## 2. Stylesheet and chrome

- [x] 2.1 Replace `base.css` and `pages.css` with `site/src/styles/site.css` on the `--ds-site-space-*` and `--ds-site-grid-*` tokens (design §5); rewrite the code derived from Astroplate (`Base.astro`, `Header.astro`, `Footer.astro`, `ThemeSwitch.astro`, the base rules) and delete `LICENSE-astroplate`; add a stylesheet check. Verify:
  - "Page spacing from tokens": Literal spacing refused and Negative or literal margin in `test/unit/site-css.test.ts` (unit, new); Side padding on a phone and on a laptop in `test/browser/site.spec.ts` (e2e).
  - "No Astroplate base": No Astroplate file and Astroplate named again in `test/unit/site-css.test.ts`; Colour override still written in `test/integration/site.test.ts`.
  - "Ink frame": its four scenarios in `test/browser/site.spec.ts` (e2e), on a home module.
  - "Site tokens from the design system": its five scenarios in `test/browser/site.spec.ts` (e2e).
  - "Look and theme": Accent override and Broken settings in `test/integration/site.test.ts`.
- [x] 2.2 Tab bar and sub-navigation (`Header.astro`, `SubNav.astro`, `Base.astro`; design §7). Verify:
  - "Tab bar": Overview marked on the home in `test/integration/site.test.ts` and `site-home.test.ts`, No future divisions in `test/integration/site-home.test.ts`; Tabs with a skill set and Skills tab without skill lines in `test/integration/site-skills.test.ts`; Skill set with no item in `test/integration/site-skills.test.ts`; Tab bar on a phone in `test/browser/site.spec.ts` (e2e).
  - "Layout": its eight scenarios in `test/integration/site.test.ts`, with Theme remembered in `test/browser/site.spec.ts` (e2e).
  - "Home page chrome": Home chrome and Home chrome with broken settings in `test/integration/site.test.ts`.
  - skills-site "Skills sub-navigation": Rules page and No Map without lines in `test/integration/site-skills.test.ts`.
- [x] 2.3 Lists on a phone: `data-label` on every cell of the software list, the skills list and the report tables, and the CSS blocks (design §6). Verify:
  - "Lists on a phone": Software list at 375 px, Search on a phone, Table at 1024 px and Roles kept on a phone in `test/browser/site.spec.ts`; Other lists at 375 px in `test/browser/site-skills.spec.ts` (e2e).
  - "Software list": Search, Nothing matches and Without JavaScript in `test/browser/site.spec.ts` (e2e).

## 3. Home

- [x] 3.1 `src/site/home.ts`: the attention, cost and renewals data from the report and the components, and `placeModules` (design §3), in the site data. Verify:
  - "Needs attention": its four scenarios, and "Needs attention order": its three, in `test/unit/site-home.test.ts` (unit, new, the data) and `test/integration/site-home.test.ts` (integration, new: the built home's items, words, links and badge).
  - "Cost and renewals modules": Two currencies, Unknown cost and Nothing recurring in `test/unit/site-home.test.ts`; Renewals with the calendar in `test/integration/site-home.test.ts`.
  - "Home grid": No empty cell in `test/unit/site-home.test.ts`; Placement drawn as computed in `test/browser/site.spec.ts` (e2e).
- [x] 3.2 `site/src/pages/index.astro`: the head with the Part, the modules and the state signs (design §4). Verify:
  - "Home page content": Part at the head in `test/browser/site.spec.ts` (e2e), and its four other scenarios in `test/integration/site.test.ts` and `test/integration/site-skills.test.ts`.
  - "Home links": Two links, Icon row before text links, Only icon links, Broken settings no links, Hostile link text and Icon with broken settings in `test/integration/site.test.ts`.
  - "Workbench module": Sign never alone, Module without a state and State badge is inert in `test/integration/site-home.test.ts`; Module parts in `test/browser/site.spec.ts` (e2e).
  - "Map module": its three scenarios in `test/integration/site-home.test.ts`.
  - "Home module links": Skills module without lines in `test/integration/site-skills.test.ts`.
  - site-security "Escaped catalogue text": Hostile title and No icon from catalogue text in `test/integration/site.test.ts`.
  - "Site pages": its four scenarios, and "Internal links in the same tab": its three, in `test/integration/site.test.ts` and `test/browser/site.spec.ts` as today.
  - "Home grid": Module without data in `test/integration/site-home.test.ts`; Map two by two in `test/browser/site.spec.ts` (e2e).

## 4. Audit findings

- [x] 4.1 Component and skill pages list named-map lines and drop the empty Journeys section; skill-journey links get anchors; marketplaces are named by title. Verify:
  - catalogue-site "Named map lines on item pages": its four scenarios, "Component page": Journeys, Line with one served stop and On no line, and "Named map page words": Stops by title and Stop without a title or page, in `test/integration/named-maps.test.ts` (built from `examples/northwind-family`) and the component-page scenarios in `test/integration/site.test.ts`.
  - skills-site "Journeys followed by a project": three scenarios, "Skills and marketplaces of a project": four, in `test/browser/site-skills.spec.ts` (e2e, Project journeys, with the anchor checked there); "Plugin on skills pages": four, in `site-skills.test.ts` and `skills-marketplace.test.ts`; "Skill line links": two, in `site-skills.test.ts`.
- [x] 4.2 `/skills/` plugin and marketplace columns and filter; the skill map without lines has no controls. Verify:
  - skills-site "Skills list": Search, Kind filter, Nothing matches, Without JavaScript and Marketplace filter in `test/browser/site-skills.spec.ts` (e2e); Every item rejected, Relation error keeps the page and No marketplace filter for loose skills in `test/integration/site-skills.test.ts`.
  - skills-site "Skills map page": No skill lines in `test/integration/site-skills.test.ts`; the other seven in `test/browser/site-skills.spec.ts` (e2e).
- [x] 4.3 skills-site "Skills map shown size": the limit of Same ink as the software map rises from 5% to 6% (owner's decision, 2026-12-17), as the 24 px grid padding narrows the software map's frame. Verify: Same ink as the software map in `test/browser/site-skills.spec.ts` (e2e).

## 5. Docs and stills

- [x] 5.1 README, `AGENTS.md`, `docs/site.md`, `docs/architecture.md`, `docs/roadmap.md` and the new ADR 0014 with its row, as the proposal's Documentation says. Verify: `grep -rln "Source Sans\|Source Serif\|Source Code\|Astroplate\|home-banner\|3B5BDB\|7D8CFF\|state.caller" README.md AGENTS.md docs/site.md docs/map.md docs/architecture.md site/ scripts/` finds nothing.
- [x] 5.2 Stills for S4: the home, the map page, a component page, `/software/` and `/skills/` at 1280 and 375 px, light and dark, from `examples/northwind-journeys/catalogue` with its skills. Verify: the PNGs are attached to the pull request.
