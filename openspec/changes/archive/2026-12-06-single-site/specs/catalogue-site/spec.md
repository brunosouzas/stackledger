## ADDED Requirements

### Requirement: Site pages
The site SHALL have a home page at `/`, a map page at `/map/`, a software list at `/software/`, one page per served component at `/software/<name>/`, one page per served licence at `/licences/<name>/`, a journeys list at `/journeys/`, one page per drawn line at `/journeys/<name>/`, and `/reports/` and `/renewals.ics`, as `licence-reports` defines, with `<name>` the item's `metadata.name` in lower case. It SHALL have no page under `/full/` or `/staff/`.

#### Scenario: Item pages
- **WHEN** the catalogue has components `editor` and `forge` and licence `licence-editor`
- **THEN** the site has `/software/editor/`, `/software/forge/` and `/licences/licence-editor/`

#### Scenario: No journeys
- **WHEN** the catalogue has no drawn line
- **THEN** the map page shows `No journeys yet` and the journeys list says there are none

#### Scenario: Reports at the root
- **WHEN** the site is built
- **THEN** it has `/reports/` and `/renewals.ics`, and no file under `full/` or `staff/`

#### Scenario: Map at /map/
- **WHEN** a site is built
- **THEN** `/map/` holds the map, `/` holds the home page with no map on it, and every link labelled `Map` to the software map, in the sub-navigation and the footer, targets `/map/`

### Requirement: Home page content
The home page SHALL show a banner with the site title as its `h1`, `spec.site.home.text` or `Your software and skills, mapped.` when unset, and the banner art ("Home banner art"); then a Software card with the view's counts of components, licences and drawn journeys, linking Map, List, Journeys and Reports; and, with a skill set, a Skills card with the counts of skills, playbooks, agents and rules, linking List, Map and Rules.

#### Scenario: Home counts and links
- **WHEN** the site is built from a catalogue with 3 components, 2 licences and 1 drawn journey, and a skill set of 2 skills, 1 playbook, 1 agent and 4 rules
- **THEN** the home shows those counts, links `/map/`, `/reports/`, `/skills/`, `/skill-map/` and `/rules/`, and shows the default text

#### Scenario: Home text
- **WHEN** `spec.site.home.text` is `Northwind tools`
- **THEN** the home banner shows `Northwind tools` and not the default sentence

#### Scenario: Home without skills
- **WHEN** a site is built without a skill set
- **THEN** its home has no Skills card and no link to `/skills/`

#### Scenario: Empty catalogue
- **WHEN** the catalogue has no component, licence or journey
- **THEN** the home shows the Software card with three zero counts

### Requirement: Licence page content
A licence page SHALL show its title, name, owner and all the `spec.licence` fields, the components that use it (each linking to its page), and the impact of removing it.

#### Scenario: Every licence field
- **WHEN** the site shows licence `licence-editor`, which has every licence field
- **THEN** the page shows vendor, status, cost, currency, cycle, renewal date, payer, seats, vault item and note

## MODIFIED Requirements

### Requirement: Layout
Every page SHALL share one layout: a header with the site title (from `spec.site.title`, default `stackledger`) linking the home page `/`, and the divisions Software (`/map/`) and, with a skill set, Skills (`/skills/`); under it the division's sub-navigation, for Software: Map (`/map/`), List (`/software/`), Journeys and Reports; a footer with the stackledger version and no view name; and a theme switch following `prefers-color-scheme` until the reader picks one, then remembering it.

#### Scenario: Theme remembered
- **WHEN** the reader chooses dark on one page and opens another page
- **THEN** the other page opens in dark

#### Scenario: Site title
- **WHEN** `spec.site.title` is `Northwind software`
- **THEN** every page's header and `title` element show `Northwind software`

#### Scenario: Default title
- **WHEN** the catalogue has no `spec.site.title`, or its `Settings` has an error
- **THEN** every page's header and `title` element show `stackledger`, also on the Skills pages

#### Scenario: Title opens the home
- **WHEN** the reader clicks the site title on `/skills/` or on `/software/editor/`
- **THEN** the home page `/` of the same site opens

#### Scenario: View in the footer
- **WHEN** any page is opened
- **THEN** its footer shows `stackledger` and its version and no view name

#### Scenario: Reports link
- **WHEN** any Software page is opened
- **THEN** its sub-navigation links Reports (`/reports/`)

#### Scenario: Software sub-navigation
- **WHEN** the reader opens `/journeys/`, then the page of the journey `ship`
- **THEN** the header marks Software, the sub-navigation links Map (`/map/`), List and Journeys, and only on `/journeys/` is Journeys marked with `aria-current="page"`

#### Scenario: Skills link
- **WHEN** the site is built with a skill set, and again without one
- **THEN** every page's header links Skills (`/skills/`) in the first build and none does in the second

### Requirement: Brand mark
The favicon SHALL be the design system's `ledgerMark` at size 32 in a 32 × 32 SVG. The header SHALL show the mark before the site title as decorative images (`alt=""`) loaded from the site's own folder: `favicon.svg` in the light theme, and `brand-mark-dark.svg`, the `ledgerMark` drawn for the dark surface, in the dark theme. The site's templates SHALL write `img` elements only for the header marks, the footer symbols, the home banner and the home link icons.

#### Scenario: Favicon is the mark
- **WHEN** `site/public/favicon.svg` is read
- **THEN** it is a 32 × 32 SVG whose shapes equal those of `ledgerMark({ x: 0, y: 0, size: 32 })`

#### Scenario: Favicon is the page mark
- **WHEN** `site/public/favicon.svg` is read
- **THEN** its first shape is a `rect` at (0.625, 0.625), 30.75 × 30.75, `rx` 6.6, filled `#FFFFFF` and stroked `#121212` with width 1.25, and it has no other `rect`

#### Scenario: Dark mark is the dark ledgerMark
- **WHEN** `site/public/brand-mark-dark.svg` is read
- **THEN** it is a 32 × 32 SVG whose shapes equal those of `ledgerMark({ x: 0, y: 0, size: 32, surface: "dark" })`, whose page `rect` is stroked `#ADA79D`, with no other `rect`

#### Scenario: Header mark with a custom title
- **WHEN** `spec.site.title` is `Northwind software` and any page is opened
- **THEN** the header link to the home holds an `img` with `alt=""` and a relative `src` ending in `favicon.svg`, then one ending in `brand-mark-dark.svg`, followed by `Northwind software`

#### Scenario: Mark follows the theme
- **WHEN** any page is shown in the light theme, then in the dark theme
- **THEN** only `favicon.svg` is visible in the header in light and only `brand-mark-dark.svg` in dark, inline before the title

#### Scenario: No other images
- **WHEN** the site is built from the example with `spec.site.home.links` holding a link with an icon
- **THEN** every `img` element of every page is a header mark, a footer symbol (`symbol-light.svg` or `symbol-dark.svg`), the home banner or a home link icon

### Requirement: Interface icons
The zoom in, zoom out and reset buttons of `/map/` and `/skill-map/`, and the link to `renewals.ics` on `/reports/`, SHALL start with the design system's `uiIcon` `zoomIn`, `zoomOut`, `reset` and `download` in `currentColor`, so each follows its button's text colour, also on hover. The theme switch SHALL show `uiIcon` `sun` in `color.white` in the light theme and `moon` in `color.ink` in the dark theme.

#### Scenario: Zoom buttons with icons
- **WHEN** `/map/` and `/skill-map/` of the example are built
- **THEN** each page's zoom in, zoom out and reset buttons hold, in that order, an inline `svg` equal to the `zoomIn`, `zoomOut` and `reset` icon, the first two with `aria-label` `Zoom in` and `Zoom out`, the third followed by the text `Reset`

#### Scenario: Calendar button with an icon
- **WHEN** the site of the example is built
- **THEN** the link to `renewals.ics` on `/reports/` starts with an inline `svg` equal to the `download` icon, followed by its text

#### Scenario: Icon follows the button colour
- **WHEN** the reader hovers the zoom in button, in the light theme and in the dark theme
- **THEN** before and during the hover, the computed `stroke` of the icon's magnifier `path` equals the button's computed text colour and its computed `fill` stays `none`

#### Scenario: Theme switch icons
- **WHEN** any page is shown in the light theme, then in the dark theme, with JavaScript
- **THEN** the switch shows only the `sun` icon in light and only the `moon` icon in dark, each equal to its site icon

### Requirement: Wordmark
The header's site title SHALL be set in Source Serif 4, italic, weight 700, on every page and whatever `spec.site.title` holds, in the face the site ships ("Font delivery").

#### Scenario: Wordmark face
- **WHEN** any page is opened in the light theme, then in the dark theme
- **THEN** the first family of the site title's computed `font-family`, unquoted, starts with `Source Serif 4-`, the family the Fonts API generates, its `font-style` is `italic`, its `font-weight` is 700, and `document.fonts` holds a loaded italic 700 face of that family

#### Scenario: Wordmark with the longest title
- **WHEN** `spec.site.title` holds 60 characters and a page is opened
- **THEN** the whole title is set in the same face, style and weight as the default title

### Requirement: Parent brand endorsement
The footer SHALL show, after the stackledger version, the design system's `symbol` as decorative images (`alt=""`, `width` and `height` 16) from the site's own folder, `symbol-light.svg` in the light theme and `symbol-dark.svg` in the dark one, as the header marks do, then `by Bruno Souza`, none inside a link. `scripts/site-art.mjs` SHALL write both from the `symbol` piece on each surface. No SVG file of the sites SHALL hold a `style` element.

#### Scenario: Footer endorsement
- **WHEN** any page is opened
- **THEN** its footer shows the stackledger version, then an `img` with `alt=""`, `width` 16, `height` 16 and a relative `src` ending in `symbol-light.svg`, then the same with `symbol-dark.svg`, then `by Bruno Souza`, and no `a` element holds the images or the text

#### Scenario: Symbol follows the theme
- **WHEN** any page is shown in the light theme, then in the dark theme
- **THEN** only `symbol-light.svg` is visible in the footer in light and only `symbol-dark.svg` in dark, inline before `by Bruno Souza`

#### Scenario: Symbol files are the design system's
- **WHEN** `site/public/symbol-light.svg` and `site/public/symbol-dark.svg` are read
- **THEN** each equals the drawing of the package's `symbol` piece on its surface, `light` and `dark`, as `scripts/site-art.mjs` writes it

#### Scenario: Symbol files are inert
- **WHEN** `site/public/symbol-light.svg` and `site/public/symbol-dark.svg` are parsed
- **THEN** neither has a `script`, `foreignObject` or `style` element, a `style` attribute, an attribute starting with `on`, or an `href` or `url(…)` other than an internal `url(#id)`

#### Scenario: No SVG of the sites holds a style
- **WHEN** the site is built from the example with a home link icon
- **THEN** no `.svg` file of the site holds a `style` element

### Requirement: External links in a new tab
On every page, an anchor to another site (an `href` that is an absolute URL: the home links and the map credit, the only ones site-security allows) SHALL have `target="_blank"` and `rel="noopener noreferrer"`, and its accessible name SHALL end with ` (opens in a new tab)`: in `aria-label` for an icon link, in visually hidden text inside the anchor otherwise, so the text on screen does not change. It SHALL NOT get a `title` attribute.

#### Scenario: Text link in a new tab
- **WHEN** `spec.site.home.links` lists `Blog` (`https://blog.example.com/`, no icon)
- **THEN** its anchor has `target="_blank"` and `rel="noopener noreferrer"`, no `title`, the text `Blog` followed by a `span` with the class `visually-hidden` holding ` (opens in a new tab)`, and in a browser its accessible name is `Blog (opens in a new tab)` and the span's box is at most 1 × 1 pixel

#### Scenario: Icon link in a new tab
- **WHEN** `spec.site.home.links` lists `Source` (`https://github.example.com/northwind/`, `icon: github`)
- **THEN** its anchor has `target="_blank"`, `rel="noopener noreferrer"`, `aria-label="Source (opens in a new tab)"`, no `title` and no text other than whitespace

#### Scenario: Map credit in a new tab
- **WHEN** the map page of a site built with `spec.map.backdrop: london` is opened in a browser
- **THEN** the credit line reads `Map data © OpenStreetMap contributors` on screen, and its link has `target="_blank"`, `rel="noopener noreferrer"` and the accessible name `OpenStreetMap contributors (opens in a new tab)`

#### Scenario: The reader keeps their place
- **WHEN** the reader clicks the `Blog` link on the home in a browser
- **THEN** a new tab opens on `https://blog.example.com/`, it has no `window.opener` and an empty `document.referrer`, and the home stays open at its own address in the first tab

#### Scenario: Hostile title in a new-tab link
- **WHEN** an icon link's title is `"><script>alert(1)</script>`
- **THEN** its `aria-label` is that title escaped followed by ` (opens in a new tab)`, and the home holds no `script` element from it

### Requirement: Internal links in the same tab
Every anchor whose `href` is relative (a page or file of the same site: header, sub-navigation, cards, tables, item, journey, report and skills pages, the calendar download) SHALL have no `target` attribute and no ` (opens in a new tab)` in its name or text.

#### Scenario: Only external anchors open a new tab
- **WHEN** the site is built from catalogues with home icon links, home text links and `spec.map.backdrop: london`, and from a catalogue with a skill set
- **THEN** across every HTML page, each anchor with `target` has an absolute `href` and `target="_blank"`, each anchor with an absolute `href` has `target="_blank"`, `rel="noopener noreferrer"` and no `title`, and no anchor with a relative `href` has `target` or the text `opens in a new tab`

#### Scenario: No external link, no new tab
- **WHEN** the site is built from the example catalogue, which has no home links and no city backdrop
- **THEN** no page has an anchor with `target` or the text `opens in a new tab`

#### Scenario: Internal link in the same tab
- **WHEN** the reader clicks the home card's `Map` link in a browser
- **THEN** the map page opens in the same tab and no new tab opens

## REMOVED Requirements

### Requirement: Pages
**Reason**: ADR 13: one private site at the root
**Migration**: Site pages, the same requirement under a new name (its scenarios changed).

### Requirement: Home page
**Reason**: ADR 13: one private site at the root
**Migration**: Home page content, the same requirement under a new name (its scenarios changed).

### Requirement: Licence page
**Reason**: ADR 13: one private site at the root
**Migration**: Licence page content, the same requirement under a new name (its scenario changed).
