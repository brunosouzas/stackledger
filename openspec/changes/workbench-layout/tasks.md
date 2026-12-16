## 1. Package, fonts and art

- [ ] 1.1 Pin `@brunosouzas/signwright` 0.30.0, replace the Source `@fontsource` packages with `@fontsource/ibm-plex-sans` 5.3.1, `-serif` 5.3.1 and `-mono` 5.3.2 (design §1) and update `src/site/build.ts`'s fonts and `src/map/themes.ts` (no `color.state.caller`). Verify:
  - catalogue-site "Look and theme": Source font packages and Lato shipped locally, `test/integration/site.test.ts` (integration).
  - "Font delivery": Source fonts shipped locally, Font CSS moved to a file and Missing font file in `test/integration/site.test.ts`; Accepted font CSS, Other style still fails and Font CSS differs between pages in `test/unit/site-relative.test.ts` (unit); Fonts load under the policy in `test/browser/site.spec.ts` (e2e).
  - "Font variables": Map drawn in the shipped face and Body and code faces in `test/browser/site.spec.ts` (e2e); Standalone map keeps the plain name in `test/unit/map-svg.test.ts` (unit).
  - "Wordmark": both scenarios in `test/browser/site.spec.ts` (e2e).
  - metro-map "Themes": its four scenarios in `test/unit/map-svg.test.ts` (unit).
- [ ] 1.2 `scripts/site-art.mjs`: the favicon, the Signature and the Part on each surface, the link icons, the symbols and the how-it-works diagram; delete `home-banner.json` and `home-banner.svg`. Verify:
  - catalogue-site "Family mark": Favicon is the family mark, Favicon is the cream tile with the blue s and the orange moon, and The ledger page stays in the banner in `test/unit/site-brand.test.ts` (unit); Header mark with a custom title and No other images in `test/integration/site.test.ts`; Mark in both themes in `test/browser/site.spec.ts` (e2e).
  - "Home links": Site art is inert in `test/unit/site-brand.test.ts`.
  - catalogue-pipeline "How it works diagram": all six scenarios, and "How it works generation": all three, in `test/unit/how-it-works.test.ts` and `test/unit/site-brand.test.ts` (unit).

## 2. Stylesheet and chrome

- [ ] 2.1 Replace `base.css`, `override.css` and `pages.css` with `site/src/styles/site.css` on the `--ds-site-space-*` and `--ds-site-grid-*` tokens (design §5); delete `LICENSE-astroplate`; add a stylesheet check. Verify:
  - "Page spacing from tokens": Literal spacing refused in `test/unit/site-css.test.ts` (unit, new); Side padding on a phone and on a laptop in `test/browser/site.spec.ts` (e2e).
  - "No Astroplate base": No Astroplate file in `test/unit/site-css.test.ts`.
  - "Site tokens from the design system": its five scenarios in `test/browser/site.spec.ts` (e2e).
  - "Look and theme": Accent override and Broken settings in `test/integration/site.test.ts`.
- [ ] 2.2 Tab bar and sub-navigation (`Header.astro`, `SubNav.astro`, `Base.astro`; design §7). Verify:
  - "Tab bar": Overview marked on the home and No future divisions in `test/integration/site.test.ts`; Tabs with a skill set and Skills tab without skill lines in `test/integration/site-skills.test.ts`.
  - "Layout": its eight scenarios in `test/integration/site.test.ts`, with Theme remembered in `test/browser/site.spec.ts` (e2e).
  - "Home page chrome": Home chrome in `test/integration/site.test.ts`.
  - skills-site "Skills sub-navigation": Rules page and No Map without lines in `test/integration/site-skills.test.ts`.
- [ ] 2.3 Lists on a phone: `data-label` on every cell of the software list, the skills list and the report tables, and the CSS blocks (design §6). Verify:
  - "Lists on a phone": its three scenarios in `test/browser/site.spec.ts` (e2e).
  - "Software list": Search, Nothing matches and Without JavaScript in `test/browser/site.spec.ts` (e2e).

## 3. Home

- [ ] 3.1 `src/site/home.ts`: the attention, cost and renewals data from the report and the components, and `placeModules` (design §3), in the site data. Verify:
  - "Needs attention": its four scenarios in `test/unit/site-home.test.ts` (unit, new).
  - "Cost and renewals modules": Two currencies, Unknown cost and Renewals with the calendar in `test/unit/site-home.test.ts`.
  - "Home grid": No empty cell for every subset at 4, 2 and 1 columns in `test/unit/site-home.test.ts`, and for the full example at 1280, 800 and 375 px in `test/browser/site.spec.ts` (e2e).
- [ ] 3.2 `site/src/pages/index.astro`: the head with the Part, the modules and the state signs (design §4). Verify:
  - "Home page content": its four scenarios in `test/integration/site.test.ts` and `test/integration/site-skills.test.ts`.
  - "Home links": Two links, Icon row before text links, Only icon links, Broken settings no links, Hostile link text and Icon with broken settings in `test/integration/site.test.ts`.
  - "Workbench module": Sign never alone in `test/integration/site.test.ts`; Module parts in `test/browser/site.spec.ts` (e2e).
  - "Home grid": Module without data in `test/integration/site.test.ts`; Map two by two in `test/browser/site.spec.ts` (e2e).

## 4. Audit findings

- [ ] 4.1 Component and skill pages list named-map lines and drop the empty Journeys section; skill-journey links get anchors; marketplaces are named by title. Verify:
  - catalogue-site "Named map lines on item pages": both scenarios, "Component page": Journeys, Line with one served stop and On no line, and "Named map page words": Stops by title, all in `test/integration/site.test.ts` (built from `examples/northwind-family` and `northwind-journeys`).
  - skills-site "Journeys followed by a project": three scenarios, and "Skills and marketplaces of a project": four scenarios, in `test/integration/site-skills.test.ts`.
- [ ] 4.2 `/skills/` plugin and marketplace columns and filter; the skill map without lines has no controls. Verify:
  - skills-site "Skills list": Search, Kind filter, Nothing matches, Without JavaScript and Marketplace filter in `test/browser/site-skills.spec.ts` (e2e); Every item rejected, Relation error keeps the page and No marketplace filter for loose skills in `test/integration/site-skills.test.ts`.
  - skills-site "Skills map page": No skill lines in `test/integration/site-skills.test.ts`; the other seven in `test/browser/skills-map.spec.ts` (e2e).

## 5. Docs and stills

- [ ] 5.1 README, `docs/site.md`, `docs/architecture.md` and `docs/roadmap.md`, as the proposal's Documentation says. Verify: `grep -rn "Source Sans\|Astroplate\|home-banner\|3B5BDB" README.md docs/site.md docs/architecture.md site/` finds nothing.
- [ ] 5.2 Stills for S4: the home, the map page, a component page, `/software/` and `/skills/` at 1280 and 375 px, light and dark, from `examples/northwind-journeys/catalogue` with its skills. Verify: the PNGs are attached to the pull request.
