# catalogue-site Specification

## Purpose
Defines the pages of the static catalogue site, what each shows from its view, how readers move between them, the little interactivity they have, and the site's look.

## Requirements

### Requirement: Layout
Every page SHALL share one layout: the tab bar ("Tab bar") with the site title (`spec.site.title`, default `stackledger`) linking `/`; under it the division's sub-navigation, for Software: Overview (`/overview/software/`), Map (`/map/`), Maps with a named map, List (`/software/`), Journeys, Reports; and none for Products or Processes; a footer with the stackledger version and no view name; and a theme switch following `prefers-color-scheme` until the reader picks one, then remembering it.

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
- **THEN** the header marks Software, the sub-navigation links Overview, Map (`/map/`), List and Journeys, Overview first, and only on `/journeys/` is Journeys marked with `aria-current="page"`

#### Scenario: Skills link
- **WHEN** the site is built with a skill set, and again without one
- **THEN** every page's header has a Skills tab in the first build and none in the second

#### Scenario: Products without sub-navigation
- **WHEN** `/products/` or a product page is opened
- **THEN** the header marks Products and there is no sub-navigation

#### Scenario: Processes without sub-navigation
- **WHEN** `/processes/` or a process page is opened
- **THEN** the header marks Processes and there is no sub-navigation

#### Scenario: Software overview marked
- **WHEN** `/overview/software/` is opened
- **THEN** the header marks Software and the sub-navigation marks only Overview with `aria-current="page"`

### Requirement: Look and theme
The default look SHALL follow the design system's `site` tokens: its colour tokens for light and dark, its type scale, and its fonts, delivered as "Font delivery" says: IBM Plex Sans for text, labels, the map and the diagrams, IBM Plex Serif for headings and the wordmark, IBM Plex Mono for code. `spec.site.colors` SHALL override the matching light-theme tokens only. When the `Settings` in use has an error, the site uses the default title and colours.

#### Scenario: Accent override
- **WHEN** `spec.site.colors.accent` is `#E4002B`
- **THEN** the light theme's accent variable is `#E4002B` and the dark theme's is the default

#### Scenario: Broken settings
- **WHEN** the `Settings` in use has an error in `spec.site.colors`
- **THEN** the site uses the default title and colours

#### Scenario: Lato shipped locally
- **WHEN** a site is built and `package.json` is read
- **THEN** Lato is no longer shipped: no file of the site names `Heebo`, `Signika` or `Lato`, and `package.json` has no `@fontsource/heebo`, `@fontsource/signika` or `@fontsource/lato` dependency

#### Scenario: Source font packages
- **WHEN** a site is built and `package.json` is read
- **THEN** `package.json` depends on `@fontsource/ibm-plex-sans` and `@fontsource/ibm-plex-serif` at exactly `5.3.1` and `@fontsource/ibm-plex-mono` at exactly `5.3.2`, has no `@fontsource/source-*` dependency, and every font file of the site has the bytes of one of their latin `woff2` files

### Requirement: Map page
The map page SHALL show the map of its view, in the light or dark theme following the page theme, with zoom in, zoom out and reset buttons, each with its icon ("Interface icons"), and drag to pan. Without JavaScript the whole map is still shown, at the size "Map shown size" gives.

#### Scenario: Zoom
- **WHEN** the reader presses zoom in twice and then reset
- **THEN** the map scales up twice and returns to its initial size

### Requirement: Map interaction
Choosing a line in the legend SHALL dim every other line's strokes and badges and every station that line does not stop at; choosing it again restores them. Choosing a zone in the zone filter SHALL dim every station not in that zone and every line with no stop in it. The page script makes each station focusable as a link: click or Enter opens its item page.

#### Scenario: Station link
- **WHEN** the reader clicks station `component:editor`, or focuses it and presses Enter
- **THEN** the browser opens the `editor` component page

#### Scenario: Highlight a line
- **WHEN** the reader chooses line `ship` in the legend
- **THEN** every other line is dimmed, and choosing `ship` again restores them

#### Scenario: Zone with a space in its name
- **WHEN** a component is in the zone `Team tools` and the reader chooses `Team tools` in the zone filter
- **THEN** that component's station stays lit and stations in other zones are dimmed

### Requirement: Software list
The software list SHALL be a table of every served component and licence with its title or name, kind, type, lifecycle or status, owner, product (when any component has one) and zone, sorted by reference, each row linking to its page, shown on a phone as "Lists on a phone" says. A search box SHALL hide rows that do not contain the typed text, ignoring case, in their shown cells; filters SHALL restrict by kind, zone, lifecycle and owner. Filtering works on the table rows themselves.

#### Scenario: Search
- **WHEN** the reader types `north` in the search box
- **THEN** only rows with `north` in a shown cell, in any case, remain

#### Scenario: Nothing matches
- **WHEN** the search matches no row
- **THEN** the page says no item matches

#### Scenario: Without JavaScript
- **WHEN** JavaScript is disabled
- **THEN** the full table is shown, unfiltered

#### Scenario: Product column
- **WHEN** the component `loomwork-cli` is a part of the product titled `Loomwork CLI`
- **THEN** `/software/` has a Product column after Owner, and that row's cell links `/products/loomwork-cli/`

#### Scenario: No product anywhere
- **WHEN** no component is a part of a product
- **THEN** `/software/` has no Product column

### Requirement: Component page
A component page SHALL show its title, name, description, type, lifecycle, owner, zone and tags; its licences with the licence fields of the view, each linking to its page; the journeys that stop at it, on the software map and on named maps ("Named map lines on item pages"); a neighbourhood diagram; the impact of removing it; and its unresolved references. A drawn line links to its page; a line drawn on no map is named as text. A component on no line SHALL have no Journeys section.

#### Scenario: Journeys
- **WHEN** `editor` is a stop of `ship` and `design`
- **THEN** its page links to the `design` and `ship` journey pages

#### Scenario: Line with one served stop
- **WHEN** `editor` is a stop of `old`, a line left with one served stop
- **THEN** its page names `old` without a link

#### Scenario: On no line
- **WHEN** `northwind-orders` is a stop of no line of any map and follows two skill journeys
- **THEN** its page has no Journeys section and no `No journey stops here`, and shows the "Skill journeys" section

### Requirement: Neighbourhood diagram
The neighbourhood diagram SHALL be a safe SVG drawn by stackledger: the item in the centre, its resolved direct dependencies on the left and direct dependants on the right. Next to it, a text list SHALL hold the same items: components and licences link to their pages, other resources are plain text. The page script opens a linked item's page when its box is clicked, or focused and Enter is pressed.

#### Scenario: Dependencies and dependants
- **WHEN** `forge` depends on `vault` and `editor` depends on `forge`
- **THEN** the diagram on `forge`'s page shows `vault` on the left and `editor` on the right, and the text list links both

#### Scenario: Resource without a page
- **WHEN** `forge` depends on resource `orders-db`, which is not a licence
- **THEN** `orders-db` is in the diagram and in the text list as plain text, without a link

### Requirement: Impact of removal
Item pages SHALL list every item that depends on the item directly or indirectly, with its depth, and the journeys affected, as the MCP `impact` tool computes them, and SHALL say when the list stops at 500.

#### Scenario: Indirect dependant
- **WHEN** `forge` depends on `vault` and `editor` depends on `forge`
- **THEN** `vault`'s page lists `forge` at depth 1 and `editor` at depth 2

### Requirement: Journey pages
The journeys list SHALL show every drawn line in line order with its badge, colour, title and number of stops. A journey page SHALL show a strip diagram (the line's served stops from the map model, in order, on a straight line in its colour, with badges of the other drawn lines at each stop) and a text list with the same stops and lines as links.

#### Scenario: Interchange on a strip
- **WHEN** line `ship` stops at `slack` and `slack` is also a stop of `design`
- **THEN** the `ship` page shows `slack` with a `design` badge, and its list links `slack` and the `design` journey page

### Requirement: Accessibility
Pages SHALL have one `h1`, landmarks for header, main and footer, visible focus and a text alternative for every diagram. The default colour tokens SHALL give text a contrast of at least 4.5:1 in both themes.

#### Scenario: Diagram alternative
- **WHEN** a component page shows its neighbourhood diagram
- **THEN** the page also lists the same dependencies and dependants as text links

### Requirement: Diagram style
The neighbourhood and strip diagrams SHALL use the map's theme and the design system's pieces: boxes are `nodeBlock`, the centre item in its `focus` state; edges are `messageArrow` curves with a head at their right-hand end; the strip's line is a `pipe`, its stops `stationMarker` and its badges `lineBadge`. A box without a page, and an empty column's "Nothing", SHALL be a `placeholder`: dashed, muted, without a shadow.

#### Scenario: Neighbourhood boxes
- **WHEN** `forge`'s neighbourhood diagram is drawn in the `light` theme
- **THEN** each linked box has an outline stroked `#121212` and no shadow shape before it

#### Scenario: Edges point right
- **WHEN** `forge` depends on `vault` and `editor` depends on `forge`, and `forge`'s diagram is drawn
- **THEN** it has two edges, each ending in a filled head whose tip touches the left side of the box to its right: `forge`'s box for the edge from `vault`, `editor`'s box for the edge from `forge`

#### Scenario: Strip line and stops
- **WHEN** the strip of line `ship` in `#FF0000` is drawn in the `dark` theme
- **THEN** the line is a `#FF0000` path over a wider `#121212` casing path, and each stop marker is outlined `#ADA79D` with no shadow shape before it

#### Scenario: Terminal badge over an end interchange
- **WHEN** line `ship` ends at `slack`, which is also a stop of `design`
- **THEN** in both themes the terminal badge above `slack`, with its outline, ends above the top of `slack`'s capsule with its outline

#### Scenario: Resource without a shadow
- **WHEN** `forge` depends on resource `orders-db`, which is not a licence
- **THEN** the `orders-db` box has a dashed outline and no shadow shape, and shows `orders-db` at the box's left inset with `resource` under it, both in the muted colour ("Neighbourhood placeholder box")

### Requirement: Home page chrome
The home page SHALL have no sub-navigation (overriding "Layout" for this page), its tab bar SHALL mark the Overview tab only, and its `title` element SHALL be the site title alone.

#### Scenario: Home chrome
- **WHEN** the home page is opened
- **THEN** it has no sub-navigation, the only header link with `aria-current` is the Overview tab, and its `title` element is the site title, without a page name before it

#### Scenario: Home chrome with broken settings
- **WHEN** the `Settings` in use has an error and the home is opened
- **THEN** its `title` element is `stackledger` and the Overview tab is still the only one marked

### Requirement: Home links
With `spec.site.home.links` set, the home SHALL have a links module asking `Where else?`, holding the `icon` links as a row ("Home link icons"), then the others as a list of `title` with `description`, if set, after it; each group in the order given. Every item SHALL be an anchor to its `url` that opens in a new tab ("External links in a new tab"). Without links, or with an error in the `Settings` in use, there is no links module; with the error the head shows the default text.

#### Scenario: Two links
- **WHEN** `spec.site.home.links` lists `Articles` (`https://example.org/articles/`, description `What I write`) then `Team wiki` (`http://wiki.example.org/`)
- **THEN** the links module shows `Articles` then `Team wiki`, each an anchor to its URL with `target="_blank"` and `rel="noopener noreferrer"` showing only its title, and `What I write` after `Articles`

#### Scenario: Icon row before text links
- **WHEN** `spec.site.home.links` lists `Source` (`icon: github`), then `Blog` (no icon, description `Posts`), then `Catalogue` (`icon: stackledger`)
- **THEN** the links module shows the row with `Source` then `Catalogue`, then the list with `Blog` and `Posts`; every anchor, in the row and in the list, has its link's `url` as `href`, `target="_blank"` and `rel="noopener noreferrer"`

#### Scenario: Only icon links
- **WHEN** every link of `spec.site.home.links` has `icon`
- **THEN** the links module shows the row and no list of text links

#### Scenario: Broken settings, no links
- **WHEN** the `Settings` has `spec.site.home.links` with one valid link and an error in `spec.site.colors`
- **THEN** the home has no links module and shows the default text

#### Scenario: Hostile link text
- **WHEN** a link's title is `<script>alert(1)</script>`
- **THEN** the home shows that text literally and holds no `script` element from it

#### Scenario: Site art is inert
- **WHEN** the Signature and Part files, the favicon and each link icon are read
- **THEN** none holds a `script`, `foreignObject` or `style` element, a `style` attribute, an attribute starting with `on`, or an `href` or `url(…)` other than an internal `url(#id)`

#### Scenario: Icon with broken settings
- **WHEN** the `Settings` has a link with `icon: github` and an error elsewhere
- **THEN** the home has no links module and no link icon

### Requirement: Home link icons
A link with `icon` SHALL be an anchor with no text but whitespace, `aria-label` equal to its `title` and the new-tab suffix, no `title` attribute, and only its own icon's two decorative `img` (`alt=""`) from `link-icons/`: `<icon>-light.svg` shown in the light theme, `<icon>-dark.svg` in the dark, each the design system's `linkIcon` for that surface. Its `description` SHALL NOT appear. The row SHALL come from CSS over separate anchors, never from a combined image, sprite or `background-image`.

#### Scenario: Link with an icon
- **WHEN** `spec.site.home.links` lists `Source` (`https://github.example.com/northwind/`, `icon: github`, description `Our code`) then `Blog` (`https://blog.example.com/`, no icon)
- **THEN** the anchor of `Source` has `aria-label="Source (opens in a new tab)"` and no `title` attribute, no text other than whitespace, and `img` elements with `alt=""` and relative `src` ending in `link-icons/github-light.svg` and `link-icons/github-dark.svg`; `Our code` is not in the page; the anchor of `Blog` holds no `img` and shows the text `Blog`

#### Scenario: Accessible name of an icon link
- **WHEN** the home with the `Source` icon link is opened in a browser
- **THEN** it has exactly one link with the accessible name `Source (opens in a new tab)`, its accessible description is empty and it has no `title` attribute, so no tooltip repeats the name to a screen reader

#### Scenario: Each icon link holds only its own icon
- **WHEN** the home lists the icon links `Site` (`icon: website`), `Source` (`icon: github`) and `Catalogue` (`icon: stackledger`)
- **THEN** each `ul.home-icon-links a` holds exactly two `img`, `link-icons/<its icon>-light.svg` and `link-icons/<its icon>-dark.svg`, and no anchor holds another link's icon

#### Scenario: Same icon twice
- **WHEN** the home lists `Source` (`https://github.example.com/northwind/`) and `Mirror` (`https://github.example.com/mirror/`), both with `icon: github`
- **THEN** the row has two separate anchors, each with its own `href` and `aria-label`, and each holds exactly its own two `img`, `github-light.svg` and `github-dark.svg`

#### Scenario: No combined image
- **WHEN** the home with icon links is opened in a browser
- **THEN** no element of the row (the `ul`, its items, anchors and images) has a computed `background-image` other than `none`

#### Scenario: Link with the stackledger icon
- **WHEN** `spec.site.home.links` also lists `Catalogue` (`https://catalogue.example.com/`, `icon: stackledger`)
- **THEN** the anchor of `Catalogue` is named `Catalogue (opens in a new tab)`, has no `title` attribute, and holds `img` elements with `alt=""` and relative `src` ending in `link-icons/stackledger-light.svg` and `link-icons/stackledger-dark.svg`, and both files are in each built site

#### Scenario: Link with the brunosouzas icon
- **WHEN** `spec.site.home.links` also lists `Bruno Souza` (`https://www.example.com/`, `icon: brunosouzas`)
- **THEN** the anchor of `Bruno Souza` is named `Bruno Souza (opens in a new tab)`, has no `title` attribute, and holds `img` elements with `alt=""` and relative `src` ending in `link-icons/brunosouzas-light.svg` and `link-icons/brunosouzas-dark.svg`, and both files are in each built site

#### Scenario: Hostile icon title
- **WHEN** a link with `icon: github` has the title `"><script>alert(1)</script>`
- **THEN** its anchor's `aria-label` holds that text literally, escaped, followed by ` (opens in a new tab)`, and the home holds no `script` element from it

#### Scenario: Link icon follows the theme
- **WHEN** the home with the `Source` link is shown in the light theme, then in the dark theme
- **THEN** only `github-light.svg` is visible in light and only `github-dark.svg` in dark, the shown one with the computed `display` `block`

#### Scenario: Link icon files are the design system's
- **WHEN** each file in `site/public/link-icons/` is read
- **THEN** there are twelve, one per icon and surface, each a 46 × 46 SVG whose shapes equal those of `linkIcon({ icon, x: 0, y: 0, surface })`

### Requirement: Site tokens from the design system
The colour, font-size, heading, spacing and grid variables of the site SHALL read the `site` variables of `@brunosouzas/signwright` (`--ds-site-*`), which the build ships in the site's own stylesheet. The accent, which is also the focus colour, SHALL read `--ds-brand-<theme>-stackledger-accent`, and the colour on primary `--ds-site-<theme>-body`; neither stays a literal.

#### Scenario: Palette from the design system
- **WHEN** a site is built
- **THEN** its stylesheet defines `--ds-site-light-body` and `--ds-site-dark-body` with the package's values, `--color-body` is `var(--ds-site-light-body)` in light and `var(--ds-site-dark-body)` in dark, and a page's body background is `#F6F3EC` in light and `#121110` in dark

#### Scenario: Accent stays stackledger's
- **WHEN** a site is built without `spec.site.colors`
- **THEN** `--color-accent` is `var(--ds-brand-light-stackledger-accent)` in light and `var(--ds-brand-dark-stackledger-accent)` in dark, also under `prefers-color-scheme: dark` with no choice made, and its computed value is `#0019A8` in light and `#5B7BFF` in dark

#### Scenario: Override keeps the dark accent
- **WHEN** a site is built with `spec.site.colors.accent: "#E4002B"`
- **THEN** the computed accent is `#E4002B` in light and `#5B7BFF` in dark

#### Scenario: Colour on primary
- **WHEN** a button is hovered in the light theme, then in the dark theme
- **THEN** its computed text colour is `#F6F3EC` in light and `#121110` in dark, the body colour of its theme

#### Scenario: Accent readable on the page
- **WHEN** a site is built without `spec.site.colors` and shown in each theme
- **THEN** the contrast of the computed accent against the computed body background is at least 4.5:1 in both themes

### Requirement: Ink frame
Home modules, buttons, line chips and tag chips SHALL have the identity's ink frame: an outline of `--ds-outline-small` in `--ds-color-ink` in the light theme and in `--ds-surface-dark-muted` in the dark theme, with no shadow and no rim, as the design system's shadow and rim width tokens are 0.

#### Scenario: Card frame in light
- **WHEN** a home module is shown in the light theme
- **THEN** its border is 3px solid `#121212` and its computed box shadow is `none`

#### Scenario: Card frame in dark
- **WHEN** the same module is shown in the dark theme
- **THEN** its border is 3px solid `#ADA79D` and its computed box shadow is `none`

#### Scenario: Pressed button keeps its frame
- **WHEN** a line chip button is hovered, then pressed (`aria-pressed="true"`), in either theme
- **THEN** its border stays the frame of its theme and its computed box shadow stays `none`

#### Scenario: Focus still visible
- **WHEN** a line chip button is focused with the keyboard in either theme
- **THEN** it shows the same focus outline as before this change, besides its frame

### Requirement: Family mark
The favicon SHALL be the design system's favicon for stackledger, built from `scripts/favicon.json`. The tab bar SHALL show stackledger's Signature before the site title, `signature-light.svg` in light and `signature-dark.svg` in dark, decorative (`alt=""`), and the home head its Part, `part-light.svg` and `part-dark.svg`, 48 CSS px wide. Templates SHALL write `img` only for these marks, the footer symbols and the home link icons.

#### Scenario: Favicon is the family mark
- **WHEN** `site/public/favicon.svg` is read
- **THEN** its shapes equal those of `coverTree` for `scripts/favicon.json`, which `validateCoverSpec` accepts with no problem

#### Scenario: Favicon is the cream tile with the blue s and the orange moon
- **WHEN** `site/public/favicon.svg` is read
- **THEN** it holds no `style` element and no `prefers-color-scheme` rule, and its fill and stroke colours are those of the package's drawing, the stackledger accent `#0019A8` among them

#### Scenario: The ledger page stays in the banner
- **WHEN** the files of `site/public/` are listed
- **THEN** there is no `brand-mark-dark.svg` and no `home-banner.svg`, and `signature-light.svg`, `signature-dark.svg`, `part-light.svg` and `part-dark.svg` each equal the package's `symbol` for `stackledger` in that form and surface

#### Scenario: Header mark with a custom title
- **WHEN** `spec.site.title` is `Northwind software` and any page is opened
- **THEN** the header link to the home holds two `img` with `alt=""` and relative `src` ending in `signature-light.svg` and `signature-dark.svg`, followed by `Northwind software`

#### Scenario: Mark in both themes
- **WHEN** any page is shown in the light theme, then in the dark theme
- **THEN** only `signature-light.svg` is visible in the header in light and only `signature-dark.svg` in dark, inline before the title

#### Scenario: No other images
- **WHEN** the site is built from the example with `spec.site.home.links` holding a link with an icon
- **THEN** every `img` element of every page is a header Signature, a home Part, a footer symbol (`symbol-light.svg` or `symbol-dark.svg`) or a home link icon

### Requirement: Strip interchange
On a journey strip, a stop that is also on another drawn line SHALL be a vertical capsule drawn by `stationMarker` with the interchange radius (`map.stopRadius` plus `map.interchangeExtra`), from 4 units above to 4 units below the line, so the terminal badge above it and the label below it stay clear of its outline.

#### Scenario: Strip interchange is a capsule
- **WHEN** line `ship` stops at `slack`, which is also a stop of `design`
- **THEN** `slack`'s marker on the `ship` strip is a closed `path` taller than it is wide, centred on the line, and its label starts below the capsule's outline

### Requirement: Diagram box titles
A diagram box whose title is empty after trimming SHALL show the item's reference instead (for example `component:forge`), so a title the catalogue allows never stops the build.

#### Scenario: Blank title
- **WHEN** component `forge` has `metadata.title` `" "` and the site is built
- **THEN** the build succeeds and `forge`'s box in every neighbourhood diagram shows `component:forge`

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

### Requirement: Inline icon markup
Each interface icon SHALL be an `svg` element inline in the page's HTML, written at build time as `toSvg` of an `svg` root (`viewBox` `0 0 24 24`, `width` and `height` 16, `aria-hidden="true"`, `focusable="false"`) holding the piece's body at `(0, 0)`; never an `img` nor a CSS background. Each button keeps its accessible name: `Zoom in`, `Zoom out`, `Reset` and the calendar link's text.

#### Scenario: Icon is the design system's
- **WHEN** each of the six site icons is read
- **THEN** it equals `toSvg` of the `svg` root above holding `uiIcon({ name, x: 0, y: 0, colour }).body`, with `colour` `currentColor` for the four button icons, `color.white` for `sun` and `color.ink` for `moon`

#### Scenario: Interface icons are inert
- **WHEN** every inline `svg` of every built page that is not a map, a diagram or a line badge is read
- **THEN** none holds a `script`, `foreignObject` or `style` element, a `style` attribute, an attribute starting with `on`, or an `href` or `url(…)`

### Requirement: Neighbourhood placeholder box
A box without a page in the neighbourhood diagram SHALL be the design system's `nodeBlock` with `state` `placeholder` and the item's kind as `subtitle`: dashed, muted, without shadow, the title above the muted kind.

#### Scenario: Empty column keeps no subtitle
- **WHEN** `forge` has no dependants
- **THEN** the right column shows the dashed `Nothing` placeholder, centred, with no subtitle

### Requirement: Map shown size
The map page SHALL show the map at its initial viewBox width in CSS pixels (one unit per pixel), or narrower when the frame's room is smaller, keeping its proportions. The room is the page's content column minus the frame's borders. The frame's content box SHALL be as wide as the shown map, and the frame centred in the column. Zoom and pan SHALL NOT change the map's size on the page. No inline style or script SHALL be needed for this.

#### Scenario: Map narrower than the page
- **GIVEN** a 1360-pixel-wide window and a software map whose viewBox is narrower than the room (the small test catalogue under `/extra/`)
- **WHEN** the reader opens its map page
- **THEN** the map is as wide as its viewBox, the frame's content box is as wide as the map, and the frame's left and right distances to the content column's edges are equal (each within 1 pixel)

#### Scenario: Map wider than the page
- **GIVEN** a 390-pixel-wide window and the example software map
- **WHEN** the reader opens the map page
- **THEN** the map is as wide as the frame's content box, its height keeps the viewBox proportions (within 1 pixel), and the page has no horizontal scroll

#### Scenario: Zoom keeps the shown size
- **WHEN** the reader presses zoom in twice, then drags the map
- **THEN** the map's width and height on the page are the same as before (within 1 pixel)

#### Scenario: Shown size without JavaScript
- **GIVEN** JavaScript is disabled, a 1360-pixel-wide window and the small test catalogue's software map
- **WHEN** the reader opens its map page
- **THEN** the whole map is shown, as wide as its viewBox (within 1 pixel)

### Requirement: Map backdrop
`stackledger build` SHALL draw the software map of each view with the catalogue's backdrop ("Map settings"). When it is a city, the map page SHALL show, right under the map frame, the line `Map data © OpenStreetMap contributors`, with `OpenStreetMap contributors` an anchor to `https://www.openstreetmap.org/copyright` that opens in a new tab ("External links in a new tab"). With `neutral` there is no such line.

#### Scenario: London map on the page
- **WHEN** the site is built from a catalogue with `spec.map.backdrop: london`
- **THEN** the map page of each view embeds the light and the dark map, each with the `london` backdrop group and the SVG credit

#### Scenario: London credit on the page
- **WHEN** the site is built from a catalogue with `spec.map.backdrop: london`
- **THEN** the map page of each view shows the credit line under the map frame, with its anchor to the OpenStreetMap copyright page, `target="_blank"`, `rel="noopener noreferrer"` and the accessible name `OpenStreetMap contributors (opens in a new tab)`

#### Scenario: Credit readable on a phone
- **GIVEN** a 390-pixel-wide window and a site built with `spec.map.backdrop: london`
- **WHEN** the reader opens the map page
- **THEN** the credit line is visible with a computed font size of at least 12 pixels

#### Scenario: No credit without a city
- **WHEN** the site is built from the example catalogue, which has no `spec.map`
- **THEN** no page contains `OpenStreetMap`

### Requirement: Wordmark
The header's site title SHALL be set in IBM Plex Serif, italic, weight 700, on every page and whatever `spec.site.title` holds, in the face the site ships ("Font delivery").

#### Scenario: Wordmark face
- **WHEN** any page is opened in the light theme, then in the dark theme
- **THEN** the first family of the site title's computed `font-family`, unquoted, starts with `IBM Plex Serif-`, the family the Fonts API generates, its `font-style` is `italic`, its `font-weight` is 700, and `document.fonts` holds a loaded italic 700 face of that family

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

### Requirement: Font delivery
The build SHALL deliver the fonts with Astro's Fonts API and its local provider, naming its files by root-relative paths (`./src/fonts/<file>`). It SHALL move the Fonts API's `<style>` elements ("Accepted font CSS") into one file `_astro/fonts.css`, each `url()` relative to it, linked once where the first was. Every HTML page, in sorted path order, SHALL yield the first one's font CSS; a page that differs or has none, or any other `<style>`, SHALL fail the build before publication.

#### Scenario: Source fonts shipped locally
- **WHEN** a site is built
- **THEN** `_astro/fonts.css` declares `@font-face` rules for IBM Plex Sans (400, 600 and 700 normal), IBM Plex Serif (700 normal and italic) and IBM Plex Mono (400 normal) whose files are in the site's own folder, only IBM Plex Sans 400 normal and IBM Plex Serif 700 normal are preloaded, and no page requests a font from another origin

#### Scenario: Font CSS moved to a file
- **WHEN** a site is built
- **THEN** no page holds a `<style>` element, each page links `_astro/fonts.css` once with a relative URL (`../../_astro/fonts.css` from `software/editor/index.html`), the page's CSP meta precedes that link and every font preload link, and every `url()` of that file is `fonts/<file>.woff2` and resolves to a font file of the site

#### Scenario: Accepted font CSS
- **GIVEN** pages from Astro whose `<style>` elements hold only `:root` blocks of `--font-*` custom properties and `@font-face` blocks whose descriptors are among `font-family`, `src` (`url(/_astro/fonts/<file>.woff2)`, `local("…")`, `format()`), `font-display`, `font-weight`, `font-style`, `size-adjust`, `ascent-override`, `descent-override`, `line-gap-override` and `unicode-range`, including a fallback face with `src:local("Arial")` whose quoted family name holds `:`, `;` and `}`
- **WHEN** the build moves the font CSS
- **THEN** it succeeds, the quoted text is kept whole, and `_astro/fonts.css` holds that CSS with only its `url()` values changed

#### Scenario: Other style still fails
- **GIVEN** a page from Astro holding `<style>p{color:red}</style>`, a style with an `@import` or `@media` rule, an `@font-face` with a descriptor outside "Accepted font CSS" (`font-feature-settings`), a font style whose `:root` block also declares `color: red`, or a font `url()` outside `/_astro/fonts/`
- **WHEN** the build moves the font CSS
- **THEN** the build fails naming that page, and nothing is published

#### Scenario: Font CSS differs between pages
- **GIVEN** pages from Astro where, in sorted path order, a later page's font CSS differs from the first page's by one character, or a page has no font CSS
- **WHEN** the build moves the font CSS
- **THEN** the build fails naming that page, and nothing is published

#### Scenario: Fonts load under the policy
- **WHEN** the home, a component page and the map page are each opened in a headless browser and `document.fonts.ready` has resolved
- **THEN** no page reports a CSP violation, and the faces loaded, counted across the three pages, include IBM Plex Sans 400, 600 and 700, IBM Plex Serif 700 normal and italic, and IBM Plex Mono 400

#### Scenario: Missing font file
- **GIVEN** one of the font files the fonts configuration names is missing from the installed packages
- **WHEN** `stackledger build` runs
- **THEN** the build fails with an error naming that file, and nothing is published

### Requirement: Font variables
Site CSS SHALL take the families from the Fonts API's variables `--font-primary` (IBM Plex Sans), `--font-secondary` (IBM Plex Serif) and `--font-mono` (IBM Plex Mono, for `code`), defined only in `_astro/fonts.css`, not `--ds-site-font-*`. As the Fonts API renames the families (`IBM Plex Sans-<hash>`), a site CSS rule SHALL set `font-family: var(--font-primary)` on every inline `svg` with a `font-family` attribute (map, diagrams). Standalone SVG files keep the plain names.

#### Scenario: Map drawn in the shipped face
- **WHEN** the map page and a component page with a neighbourhood diagram are opened, in either theme
- **THEN** the first family of the computed `font-family` of the map's `svg` and of the neighbourhood diagram's `svg`, unquoted, starts with `IBM Plex Sans-`, and a station label's computed family is the same

#### Scenario: Body and code faces
- **WHEN** any page is opened, then a component page
- **THEN** the first family of the computed `font-family`, unquoted, starts with `IBM Plex Sans-` for the body and `IBM Plex Serif-` for an `h1`, and on the component page with `IBM Plex Mono-` for a `code` element, and `document.fonts` holds a loaded IBM Plex Mono 400 face of that family

#### Scenario: Standalone map keeps the plain name
- **WHEN** `stackledger map` writes an SVG to stdout
- **THEN** its root `font-family` names `'IBM Plex Sans'` with no generated suffix, as metro-map "Themes" says

### Requirement: Home link icon row
The icon links SHALL be a `ul` with `role="list"` (VoiceOver drops list semantics under `list-style: none`), side by side, wrapping when the page is narrow. Each icon SHALL be 2rem (32 × 32 CSS pixels at the default text size), each anchor's target at least 24 × 24 CSS pixels (WCAG 2.2, 2.5.8), the site's focus ring visible around an anchor on keyboard focus, and the gap between two anchors the same across and between lines and wider than two focus rings.

#### Scenario: Icons side by side
- **WHEN** the home lists eight icon links in a 1280-pixel-wide window
- **THEN** the row's `ul` has `role="list"` and is exposed as a list of eight items; their anchors share one top, the gap between two neighbouring anchors is more than 10 pixels (two rings of a 3-pixel outline 2 pixels out), each icon shows at 32 × 32 and each anchor is at least 24 × 24

#### Scenario: Focus ring on an icon link
- **WHEN** the reader moves the keyboard focus to the first icon link
- **THEN** that anchor is focused and its outline is 3 pixels, solid, in the accent colour; no ancestor up to the section has an `overflow` other than `visible`, and the outline box lies inside the viewport

#### Scenario: Narrow row
- **WHEN** the same home with eight icon links is shown in a 320-pixel-wide window
- **THEN** the row wraps: at least one anchor has a top different from the first anchor's, the vertical gap between the lines equals the gap between neighbours on a line, both more than 10 pixels, no anchor extends past the page's container, and each is still at least 24 × 24

### Requirement: External links in a new tab
On every page, an anchor to another site (an `href` that is an absolute URL: the home links, the item links and the map credit, the only ones site-security allows) SHALL have `target="_blank"` and `rel="noopener noreferrer"`, and its accessible name SHALL end with ` (opens in a new tab)`: in `aria-label` for a link whose only content is an icon, in visually hidden text inside the anchor otherwise, so the text on screen does not change. It SHALL NOT get a `title` attribute.

#### Scenario: Text link in a new tab
- **WHEN** `spec.site.home.links` lists `Blog` (`https://blog.example.com/`, no icon)
- **THEN** its anchor has `target="_blank"` and `rel="noopener noreferrer"`, no `title`, the text `Blog` followed by a `span` with the class `visually-hidden` holding ` (opens in a new tab)`, and in a browser its accessible name is `Blog (opens in a new tab)` and the span's box is at most 1 × 1 pixel

#### Scenario: Icon link in a new tab
- **WHEN** `spec.site.home.links` lists `Source` (`https://github.example.com/northwind/`, `icon: github`)
- **THEN** its anchor has `target="_blank"`, `rel="noopener noreferrer"`, `aria-label="Source (opens in a new tab)"`, no `title` and no text other than whitespace

#### Scenario: Item link in a new tab
- **WHEN** the component `editor` has the link `{url: https://github.example.com/northwind/editor, title: Source}`
- **THEN** on its page the anchor has `target="_blank"`, `rel="noopener noreferrer"`, no `title`, and the accessible name `Source (opens in a new tab)`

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
Every anchor whose `href` is relative (a page or file of the same site: header, sub-navigation, home modules, tables, item, journey, report, product, family and skills pages, the calendar download) SHALL have no `target` attribute and no ` (opens in a new tab)` in its name or text.

#### Scenario: Only external anchors open a new tab
- **WHEN** the site is built from catalogues with home icon links, home text links, item links and `spec.map.backdrop: london`, and from a catalogue with a skill set
- **THEN** across every HTML page, each anchor with `target` has an absolute `href` and `target="_blank"`, each anchor with an absolute `href` has `target="_blank"`, `rel="noopener noreferrer"` and no `title`, and no anchor with a relative `href` has `target` or the text `opens in a new tab`

#### Scenario: No external link, no new tab
- **WHEN** the site is built from the example catalogue, which has no home links, no item links and no city backdrop
- **THEN** no page has an anchor with `target` or the text `opens in a new tab`

#### Scenario: Internal link in the same tab
- **WHEN** the reader clicks the software module's `Map` link in a browser
- **THEN** the map page opens in the same tab and no new tab opens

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
- **THEN** `/map/` holds the map, `/` holds the home page with the map only inside its map module, without controls, and every link labelled `Map` to the software map, in the sub-navigation and the footer, targets `/map/`

### Requirement: Home page content
The home SHALL open with a head holding the Part ("Family mark"), the site title as its `h1` and `spec.site.home.text` or `Your software and skills, mapped.`; then the grid ("Home grid") of the attention, map, cost, renewals, software, skills, products, processes and links modules, in that order, each with the counts and closing links "Home module links" gives.

#### Scenario: Home counts and links
- **WHEN** the site is built from a catalogue with 3 components, 2 licences and 1 drawn journey, and a skill set of 2 skills, 1 playbook, 1 agent and 4 rules in one marketplace, whose map draws 2 journeys
- **THEN** the home shows those counts, `2 journeys` and `1 marketplace` in the skills module, links `/map/`, `/reports/`, `/skills/`, `/skill-map/` and `/rules/`, and shows the default text

#### Scenario: Home text
- **WHEN** `spec.site.home.text` is `Northwind tools`
- **THEN** the home head shows `Northwind tools` and not the default sentence

#### Scenario: Home without skills
- **WHEN** a site is built without a skill set
- **THEN** its home has no skills module and no link to `/skills/`

#### Scenario: Empty catalogue
- **WHEN** the catalogue has no component, licence or journey
- **THEN** the home shows the software module with three zero counts and the attention module with `Nothing needs attention`

#### Scenario: Part at the head
- **WHEN** the home is shown in the light theme, then in the dark theme
- **THEN** its head shows only `part-light.svg` in light and only `part-dark.svg` in dark, 48 CSS px wide, before the `h1`, and no other page holds a Part

### Requirement: Licence page content
A licence page SHALL show its title, name, owner and all the `spec.licence` fields, the components that use it (each linking to its page), and the impact of removing it.

#### Scenario: Every licence field
- **WHEN** the site shows licence `licence-editor`, which has every licence field
- **THEN** the page shows vendor, status, cost, currency, cycle, renewal date, payer, seats, vault item and note

### Requirement: Tab bar
The header SHALL be a tab bar: the Signature mark and the site title linking `/`, then the tabs Overview `/`, Software `/overview/software/`, Skills when the build has a skill set (even one with no item), Products `/products/` with a valid system, Processes `/processes/` with a valid process, then the theme switch. The tab of the page's division SHALL have `aria-current="page"`; on the home, Overview. The Skills tab SHALL open `/overview/skills/`.

#### Scenario: Tabs with a skill set
- **WHEN** the site is built with a skill set whose map draws a line and no system, and `/software/editor/` is opened
- **THEN** the header shows the tabs Overview, Software and Skills in that order, Software has `aria-current="page"`, Software targets `/overview/software/`, and Skills targets `/overview/skills/`

#### Scenario: Products tab
- **WHEN** the site is built with a skill set and a system, and `/families/loomwork/` is opened
- **THEN** the tabs are Overview, Software, Skills and Products in that order, and Products targets `/products/` and has `aria-current="page"`

#### Scenario: No system
- **WHEN** the catalogue has no valid system, even with a domain
- **THEN** no tab is named Products and no `/products/` or `/families/` page exists

#### Scenario: Skills tab without skill lines
- **WHEN** the skill set's map draws no line
- **THEN** the Skills tab still targets `/overview/skills/`, whose modules link no `/skill-map/`

#### Scenario: Overview marked on the home
- **WHEN** the home is opened
- **THEN** only the Overview tab has `aria-current="page"`

#### Scenario: Skill set with no item
- **WHEN** every item of the given skill set is rejected
- **THEN** the header still has the Skills tab, targeting `/overview/skills/`, and `/skills/` says there are no skills

#### Scenario: Tab bar on a phone
- **WHEN** `spec.site.title` holds 60 characters, the build has a skill set and no system, and a page is shown 375 px wide
- **THEN** no element of the header is wider than the window or past its right edge, and the three tabs and the theme switch are each at least 24 × 24 px

#### Scenario: Four tabs on a phone
- **WHEN** `spec.site.title` holds 60 characters, the build has a skill set and a system, and a page is shown 375 px wide
- **THEN** no element of the header is wider than the window or past its right edge, and the four tabs and the theme switch are each at least 24 × 24 px

#### Scenario: No future divisions
- **WHEN** a site is built from a catalogue with no valid process
- **THEN** no tab of the header is named `Processes` and no `/processes/` page exists

#### Scenario: Processes tab
- **WHEN** the site is built with a skill set, a system and a process, and `/processes/deliver-change/` is opened
- **THEN** the tabs are Overview, Software, Skills, Products and Processes in that order, and Processes targets `/processes/` and has `aria-current="page"`

#### Scenario: Five tabs on a phone
- **WHEN** `spec.site.title` holds 60 characters, the build has a skill set, a system and a process, and a page is shown 375 px wide
- **THEN** no element of the header is wider than the window or past its right edge, and the five tabs and the theme switch are each at least 24 × 24 px

### Requirement: Workbench module
A home module SHALL be an `article` with the site's ink frame and no shadow, whose `h2` is the question it answers, optionally followed by one state badge (a disc of `color.state.<state>` beside a `stateSign`, `aria-hidden="true"`) and its visible word, then its content and its closing links ("Home page content"). Outside the map drawing it SHALL NOT use a colour without a state, a decorative drawing, or a board or dotted ground.

#### Scenario: Module parts
- **WHEN** the home is built from a catalogue with licences
- **THEN** the cost module is an `article` with a 3px ink border and computed box shadow `none`, an `h2`, one inline `svg` with `aria-hidden="true"` followed by a visible state word, and a last link to `/reports/`

#### Scenario: Sign never alone
- **WHEN** any module of the home shows a state
- **THEN** a visible word follows its badge: on the attention module `Nothing needs attention` or the word of its first item; on the cost module `Complete` or `<n> incomplete`; on the renewals module `Overdue`, `Renews` or `Nothing renews`; on the processes module `All declared`, `1 gap` or `<n> gaps`

#### Scenario: Module without a state
- **WHEN** the software, skills, products, map or links module is shown, a module of `/products/`, or a module of `/overview/software/` or `/overview/skills/` other than the missing-fields module
- **THEN** it holds no state badge and no `color.state.*` colour outside the map drawing

#### Scenario: State badge is inert
- **WHEN** a built home or `/overview/software/` is parsed
- **THEN** every state badge `svg` has no `script`, `foreignObject` or `style` element, no `style` or `on*` attribute, and no `href` or `url(…)`

### Requirement: Home grid
The home's modules SHALL be one grid: 4 columns from 1024 CSS px, 2 from 640 px, 1 below, with the gutter between them. The map module SHALL span 2 columns and 2 rows where there are 2 or more columns. A module without data SHALL NOT be drawn, and the modules SHALL fill whole rows: at each column count, every cell of the grid's rows is covered by exactly one module.

#### Scenario: Map two by two
- **WHEN** the home of a catalogue with a drawn line and an active licence is shown 1280 px wide
- **THEN** the map module is twice as wide as the cost module plus one gutter, and spans the height of two rows

#### Scenario: No empty cell
- **WHEN** the modules are placed for every combination of map, licences, skill set, products, processes and links present or absent, at 4, 2 and 1 columns
- **THEN** every cell of every row is covered by exactly one module, and the map spans 2 × 2 wherever there are 2 or more columns

#### Scenario: Placement drawn as computed
- **WHEN** the home of the example with a map, licences, a skill set, products, processes and links is shown 1280, 800 and 375 px wide
- **THEN** each module's grid row and column, as the browser lays them out, are those the placement gave it for that column count

#### Scenario: Module without data
- **WHEN** the catalogue has no licence, no drawn line, no system and no process, and the build has no skill set and no links
- **THEN** the home has the attention and software modules only, and no cost, renewals, map, skills, products, processes or links module

### Requirement: Map module
With a drawn line, the home SHALL have a map module asking `What does it look like?` that holds the software map, the same drawing as `/map/` in the page theme, without its city backdrop and with no zoom, line chips, zone filter or legend, scaled to the module's width, and links `/map/`. Its stations are not links on the home.

#### Scenario: Map on the home
- **WHEN** the home of a catalogue with a drawn line is opened
- **THEN** the map module holds the map's `svg` with the lines of `/map/`, no `button` and no `select`, and its last link targets `/map/`

#### Scenario: Backdrop left on the map page
- **WHEN** `spec.map.backdrop` is `london`
- **THEN** the home's map module draws no backdrop and holds no `OpenStreetMap` text, and `/map/` keeps its backdrop and credit

#### Scenario: No line, no map module
- **WHEN** the catalogue has components and no drawn line
- **THEN** the home has no map module and no map `svg`

### Requirement: Needs attention
The first module SHALL ask `What needs attention?` and list, each with its badge, word and page link: the report's overdue renewals (`failure`, Overdue), incomplete licences (`blocked`, Incomplete) and renewals in the window (`transitional`, Renews), and deprecated components (lifecycle read as metro-map does) that a served component lists in `spec.dependsOn` (`transitional`, Deprecated). Its badge SHALL be its first item's state, or `healthy` with `Nothing needs attention`.

#### Scenario: Four kinds in order
- **WHEN** on 2027-06-01 the active licences are `a`, which renews on 2027-05-01, `b`, with cost `unknown`, and `c`, which renews on 2027-06-20, and the deprecated component `old` is a dependency of `editor`
- **THEN** the module lists `a` (Overdue), `b` (Incomplete), `c` (Renews), then `old` (Deprecated), each linking its page, and its title sign is `failure`

#### Scenario: Nothing needs attention
- **WHEN** no licence is overdue, incomplete or in the window, and no deprecated component is used
- **THEN** the module shows the `healthy` sign and `Nothing needs attention`

#### Scenario: More than eight
- **WHEN** twelve licences renew in the window
- **THEN** the module lists the first 8 by date and says `4 more`

#### Scenario: Deprecated and unused
- **WHEN** the deprecated component `old` has no dependant
- **THEN** `old` is not in the module

### Requirement: Needs attention order
The attention items SHALL be grouped as listed, overdue and renewals by date then reference, as `/reports/` orders them, incomplete by title, deprecated by name. A licence SHALL appear once, in its first group. A renewal date of `unknown` adds no item. At most 8 items SHALL be shown, then `<n> more`, and the module links `/reports/`. "Incomplete" is the report's: a licence of status active, to-confirm or to-buy with an unknown cost, currency or cycle.

#### Scenario: Overdue and incomplete
- **WHEN** licence `a` is overdue and has cost `unknown`
- **THEN** `a` is listed once, as Overdue

#### Scenario: Same date
- **WHEN** the licences `licence-zeta` and `licence-alpha` both renew on 2027-06-20
- **THEN** `licence-alpha` is listed before `licence-zeta`, as on `/reports/`

#### Scenario: Unknown renewal date
- **WHEN** an active licence with a known cost has the renewal date `unknown`
- **THEN** it adds no item to the module

### Requirement: Cost and renewals modules
With a licence in the catalogue, the home SHALL have a cost module with the report's recurring rows per currency (the unknown-currency row included), monthly and yearly, never converted, badge `blocked` with `<n> incomplete` (the report's incomplete licences) or `healthy` with `Complete`; and a renewals module with the overdue renewals and those in the window, at most 5 then `<n> more`, badge `failure` (Overdue), `transitional` (Renews) or `healthy` (Nothing renews), linking `renewals.ics`.

#### Scenario: Two currencies
- **WHEN** the active licences cost 10 EUR monthly and 120 USD yearly
- **THEN** the cost module shows an EUR row and a USD row with the amounts `/reports/` shows, and no total across them

#### Scenario: Unknown cost
- **WHEN** one active licence has cost `unknown`
- **THEN** the cost module shows the `blocked` sign and `1 incomplete`, and that licence adds no zero to a total

#### Scenario: Nothing recurring
- **WHEN** every licence of the catalogue is cancelled
- **THEN** the cost module says there is no recurring cost and shows `Complete`, and the renewals module shows `Nothing renews`

#### Scenario: Renewals with the calendar
- **WHEN** six licences renew in the window and none is overdue
- **THEN** the renewals module lists the first 5 by date and says `1 more`, shows the `transitional` badge with `Renews`, and links `renewals.ics` with a relative URL

### Requirement: Page spacing from tokens
Every `margin`, `padding`, `gap`, `row-gap` and `column-gap` value of the site's stylesheet SHALL be `0`, `auto` or a `var(--ds-site-space-*)` or `var(--ds-site-grid-*)` of `@brunosouzas/signwright`. The container SHALL be at most `--ds-site-grid-container` wide, with side padding `--ds-site-grid-margin` below 640 CSS px and `--ds-site-grid-gutter` from 640 px, on every page.

#### Scenario: Side padding on a phone
- **WHEN** the map page, a component page and the reports page are shown 375 px wide
- **THEN** each page's `h1` starts 16 px from the left edge of the window

#### Scenario: Side padding on a laptop
- **WHEN** the same pages are shown 1024 px wide
- **THEN** each page's `h1` starts 24 px from the left edge

#### Scenario: Negative or literal margin
- **GIVEN** the site's stylesheet with a visually hidden rule given `margin: -1px`
- **WHEN** the stylesheet check runs
- **THEN** it fails naming that rule

#### Scenario: Literal spacing refused
- **GIVEN** the site's stylesheet with one rule given `padding: 1rem`
- **WHEN** the stylesheet check runs
- **THEN** it fails naming that rule

### Requirement: Lists on a phone
Below 640 CSS px, every row of the software list, the skills list, the rules index and the tables of `/reports/` SHALL be a block in which each value follows its column heading, with no horizontal scroll of the table or the page. The tables SHALL keep their table, row, column header and cell roles. The search and filters SHALL hide blocks as they hide rows.

#### Scenario: Software list at 375 px
- **WHEN** `/software/` is shown 375 px wide
- **THEN** no element of the page is wider than the window, and each row shows `Owner` and `Zone` with its values

#### Scenario: Search on a phone
- **WHEN** the reader types `north` in the search box at 375 px
- **THEN** only blocks with `north` in a shown value remain

#### Scenario: Other lists at 375 px
- **WHEN** `/skills/`, `/rules/` and `/reports/` of a build with licences and a skill set are shown 375 px wide
- **THEN** no element of any page is wider than the window, and each row of each table shows its column headings with its values

#### Scenario: Roles kept on a phone
- **WHEN** `/software/` is shown 375 px wide and its accessibility tree is read
- **THEN** it holds a table whose column headers are the headings of the 1024 px table, and one row per item

#### Scenario: Table at 1024 px
- **WHEN** `/software/` is shown 1024 px wide
- **THEN** it is a table with one header row and one row per item, as before

### Requirement: No Astroplate base
The site SHALL ship no Astroplate file, rule or derived code: no `LICENSE-astroplate` and no file of `site/` naming Astroplate. Its hand-written rules SHALL be one stylesheet, `site.css`, reading the design system's variables, beside the generated token, colour override and font files the build writes.

#### Scenario: No Astroplate file
- **WHEN** the files of `site/` are listed and read
- **THEN** there is no `LICENSE-astroplate`, no file holds the word `Astroplate` in any case, and the only stylesheets are `site.css`, `tokens.css`, `ds-tokens.css` and the generated `override.css`

#### Scenario: Astroplate named again
- **GIVEN** a copy of `site/` in which one component's comment names Astroplate
- **WHEN** the stylesheet check runs
- **THEN** it fails naming that file

#### Scenario: Colour override still written
- **WHEN** a site is built with `spec.site.colors.accent: "#E4002B"`
- **THEN** the build writes the override into `override.css`, and it is the last stylesheet a page loads before the fonts

### Requirement: Home module links
Each module SHALL close with its links: attention and cost `/reports/`; renewals `renewals.ics`; map `/map/`; software Map, List, Journeys and Reports; skills Map (only when the skills map draws a line), List and Rules; products `See all products`; processes `See all processes`; links none of its own. The software module SHALL count components, licences and drawn journeys; the skills module skills, playbooks, agents, rules, journeys and marketplaces; the products module products and families.

#### Scenario: Skills module without lines
- **WHEN** the skill set's map draws no line
- **THEN** the skills module links List and Rules and not `/skill-map/`, and counts `0 journeys`

#### Scenario: Products module link
- **WHEN** the catalogue has a valid system
- **THEN** the products module's last link is `See all products`, targeting `/products/`

#### Scenario: Processes module link
- **WHEN** the catalogue has a valid process
- **THEN** the processes module's last link is `See all processes`, targeting `/processes/`

### Requirement: Named map lines on item pages
A component page and a skill, playbook or agent page SHALL list, with the journeys of the software or skills map, each line of a named map that stops at the item, with its map's title, linking `/maps/<map>/`. A line that a named map draws SHALL NOT be called not drawn.

#### Scenario: Line drawn on a named map
- **WHEN** `loomwork-cli` is a stop of the line `tools` of the named map `family` and of no software-map line
- **THEN** its page links `tools` to `/maps/family/` and holds no `not drawn`

#### Scenario: Skill on a named map
- **WHEN** the skill `loom:build-connector` is a stop of two lines of the named map `family`
- **THEN** its page lists both lines with a link to `/maps/family/` and does not say that no journey stops there

#### Scenario: Agent on a named map
- **WHEN** the agent `reviewer` is a stop of a line of the named map `family`
- **THEN** its page lists that line with a link to `/maps/family/`

#### Scenario: Item on no named map
- **WHEN** a catalogue has a named map and `editor` is a stop of none of its lines
- **THEN** `editor`'s page has no link to `/maps/`

### Requirement: Named map page words
A named map page SHALL head its legend and its list of lines with the same word, `Journeys`, and name each stop in the list by the title the map's label shows, linking its page; a stop without a title shows its name, and a stop without a page is plain text.

#### Scenario: Stops by title
- **WHEN** the named map `family` stops at `loomwork-http-connector`, titled `Loomwork HTTP connector`
- **THEN** its list shows `Loomwork HTTP connector`, linking `/software/loomwork-http-connector/`, under a heading `Journeys`

#### Scenario: Stop without a title or page
- **WHEN** the named map stops at the component `forge`, which has no title, and at the resource `orders-db`
- **THEN** its list shows `forge` linking its page, and `orders-db` as plain text

### Requirement: Named map pages
With one or more named maps, the site SHALL have `/maps/`, listing them by title with the number of lines and stations, and `/maps/<name>/`, a page per map with the map in both themes, zoom, pan, line highlight, the zone filter in list mode, the line chips, the legend symbols, and under them each line with its stops as links. A stop opens `software/<name>/` or the skill page.

#### Scenario: List
- **WHEN** the catalogue has the named maps `family` and `partners`
- **THEN** `/maps/` lists both, each linking to `/maps/<name>/`

#### Scenario: Station links
- **WHEN** the reader opens a component station and a skill station of a named map
- **THEN** the first opens `software/<name>/` and the second `skills/<file>/`

#### Scenario: Empty map
- **WHEN** a named map draws no line
- **THEN** its page says so and shows no map tools

#### Scenario: Hostile name
- **WHEN** a skill name holds a control character
- **THEN** no page text or attribute holds it

#### Scenario: No backdrop
- **WHEN** `spec.map.backdrop` is `london`
- **THEN** the named maps are drawn without a backdrop and show no credit

#### Scenario: Behind the same sign-in
- **WHEN** the site is built
- **THEN** the maps are files of the one site at the root, under the same policy headers, with no external request

### Requirement: Maps navigation
The Software sub-navigation SHALL have Maps after Map only when there is a named map. Without one, no `/maps/` page exists and the pages are as before.

#### Scenario: No named map
- **WHEN** the catalogue has none
- **THEN** there is no `/maps/` page, no Maps entry in the sub-navigation, and the pages are as before

### Requirement: Products division pages
With a valid system the site SHALL have `/products/`, `/products/<name>/` per valid system and `/families/<name>/` per valid domain, `<name>` the `metadata.name` in lower case. Without a valid system it SHALL have none of them, even with a domain.

#### Scenario: Product pages
- **WHEN** the catalogue has the valid system `Loomwork-CLI` and the valid domain `loomwork`
- **THEN** the site has `/products/`, `/products/loomwork-cli/` and `/families/loomwork/`

#### Scenario: Domain without any system
- **WHEN** the catalogue has a valid domain and no valid system
- **THEN** the site has no `/products/` and no `/families/` page

### Requirement: Product names and order
A product's or family's shown name SHALL be its `metadata.title`, else its `metadata.name`. Products, families and parts SHALL be ordered by shown name, ignoring case, then by name; channels and SPDX expressions by number of products, most first, then alphabetically. A missing family, channel, SPDX expression or description SHALL leave its line out.

#### Scenario: Name without a title
- **WHEN** the system `loomwork-cli` has no `metadata.title` and no annotations
- **THEN** it is shown as `loomwork-cli`, and its page has no family, channel or `Published under` line

#### Scenario: Order
- **WHEN** the systems are titled `beta`, `Alpha` and `gamma`
- **THEN** they are listed `Alpha`, `beta`, `gamma`

### Requirement: Products module
With a valid system, the home SHALL draw the products module, titled `What do we build?`: the numbers of products and families, and the first 5 products in the order of "Product names and order", each linking its page, then `See all products` linking `/products/`.

#### Scenario: Products on the home
- **WHEN** the catalogue has 3 systems in 1 domain
- **THEN** the products module shows `3 products`, `1 family`, the 3 titles linking `/products/<name>/` and `See all products`

#### Scenario: No family
- **WHEN** the catalogue has 2 systems and no domain
- **THEN** the products module shows `2 products` and `0 families`

#### Scenario: Seven products
- **WHEN** the catalogue has 7 systems
- **THEN** the module lists the first 5 by shown name and still shows `7 products`

### Requirement: Products page
`/products/` SHALL be a grid of Workbench modules, one column each with the column counts of "Home grid", the last one spanning the rest of its row: Families (each domain's title, linking `/families/<name>/`, with its number of products), Products (each system's title linking its page, its family and its channels), Channels (each channel with its number of products) and Published under (each SPDX expression with its number of products). A module with nothing to show SHALL NOT be drawn.

#### Scenario: Products of a family
- **WHEN** the catalogue has the domain `loomwork` with 3 systems, two with `stackledger/channel: maven-central` and one with `npm`
- **THEN** `/products/` shows `Loomwork` with 3 products, the 3 products, `maven-central` with 2 and `npm` with 1

#### Scenario: Last module fills its row
- **WHEN** `/products/` has 3 modules and is shown 1280 px wide
- **THEN** the third module spans the last 2 of the 4 columns

#### Scenario: No domain and no annotation
- **WHEN** the catalogue has 2 systems without `spec.domain` and without annotations
- **THEN** `/products/` shows the Products module only, and each product shows no family

### Requirement: Product page content
`/products/<system>/` SHALL show the system's title, description and owner, its family linking `/families/<name>/`, its channels, `Published under` and the SPDX expression, its links, and its parts: the components whose `spec.system` matches it, each linking `software/<name>/` with its type and lifecycle.

#### Scenario: Product with parts
- **WHEN** the system `loomwork-connectors` has `stackledger/spdx: Apache-2.0` and two components name it in `spec.system`
- **THEN** its page shows `Published under` `Apache-2.0` and both components, linking their pages

#### Scenario: Product without parts
- **WHEN** no component names the system
- **THEN** its page says it has no parts

#### Scenario: Hostile description
- **WHEN** a system's description is `<script>alert(1)</script>`
- **THEN** the page shows it as text and holds no `script` element from it

### Requirement: Plugins of a product
When a system names a marketplace of the skill set in `stackledger/marketplace`, its page SHALL show that marketplace's title and, for each plugin, its name and its skills, playbooks and agents, each linking its page. Without a skill set, or with a marketplace the set lacks, the page SHALL show the name only, without plugins.

#### Scenario: Product with a marketplace
- **WHEN** the system `loomwork-skills` names the marketplace `loomwork-skills`, whose plugin `loom` holds the skill `build-connector` and the agent `reviewer`
- **THEN** its page shows the plugin `loom` with both items, linking `/skills/loom--build-connector/` and `/agents/loom--reviewer/`

#### Scenario: Marketplace without a skill set
- **WHEN** the build has no skill set and the system names `loomwork-skills`
- **THEN** its page shows `loomwork-skills` and no plugin

#### Scenario: Marketplace the set lacks
- **WHEN** the build has a skill set without the marketplace `ghost` and the system names `ghost`
- **THEN** its page shows `ghost` and no plugin

### Requirement: Family page content
`/families/<domain>/` SHALL show the domain's title, description, owner and links, and its products, each linking its page with its channels. When the domain names a named map in `stackledger/map`, the page SHALL draw that map as `/maps/<name>/` does and link that page.

#### Scenario: Family with a map
- **WHEN** the domain `loomwork` has `stackledger/map: family` and the named map `family` draws one line
- **THEN** `/families/loomwork/` lists its products, draws the map and links `/maps/family/`

#### Scenario: Family without products
- **WHEN** no valid system names the domain
- **THEN** its page says it has no products

#### Scenario: Family map without lines
- **WHEN** the domain's named map draws no line
- **THEN** the family page says the map draws no journey, shows no map tools, and still links `/maps/<name>/`

### Requirement: Product of a component on the site
A component page whose component is a part of a valid product SHALL show `Product` and the product's shown name, linking `products/<system>/`; otherwise it shows no `Product` line.

#### Scenario: Part on its page
- **WHEN** the component `loomwork-cli` names the system `loomwork-cli`, titled `Loomwork CLI`
- **THEN** its page shows `Product` `Loomwork CLI`, linking `/products/loomwork-cli/`

#### Scenario: Product with an error
- **WHEN** a component names a system that has no `spec.owner`
- **THEN** its page shows no `Product` line and no link to `/products/`

### Requirement: Links on item pages
The page of a component, licence, system or domain SHALL show its shown `metadata.links` in their order under `Links`, each with its title (or its URL's host when it has none) and, when its `icon` is a home link icon, that icon; an item without links SHALL show no `Links`.

#### Scenario: Link without a title
- **WHEN** a licence has the link `{url: https://vendor.example.com/account}`
- **THEN** its page shows `vendor.example.com` as the link's text

#### Scenario: Unknown icon
- **WHEN** a link has `icon: dashboard`, which is not a home link icon
- **THEN** it is shown with its title and no icon

### Requirement: Not-found page
The build SHALL write `404.html` at the root of the site in the shared layout, overriding "Layout" and "Tab bar" for this page: the tab bar with no tab marked, no sub-navigation, the heading `Page not found`, one line, a link to the home page and the footer. Its `title` SHALL be `Page not found | <site title>`. A host that answers unknown paths with the top-level `404.html`, as Cloudflare Pages does, then serves this page with status 404.

#### Scenario: Page written
- **WHEN** a site is built from the example
- **THEN** `<out>/404.html` has the `h1` `Page not found`, a link to `/`, the title `Page not found | stackledger`, no tab with `aria-current` and no sub-navigation

#### Scenario: Unknown path on a host
- **WHEN** the built site is served by a host that answers unknown paths with `404.html`, status 404 and the headers `_headers` gives `/*`, and `/staff/` and `/no-such/page/` are opened in a headless browser
- **THEN** each answers 404 with the not-found page, its stylesheet, fonts and images load with no failed request and no CSP violation, and its home link opens `/`

### Requirement: Processes division pages
With a valid process the site SHALL have `/processes/` and `/processes/<name>/` per valid process, `<name>` the `metadata.name` in lower case. Without one it SHALL have neither.

#### Scenario: Process pages
- **WHEN** the catalogue has the valid process `Deliver-Change`
- **THEN** the site has `/processes/` and `/processes/deliver-change/`

#### Scenario: Process with an error
- **WHEN** the only process has no `spec.owner`
- **THEN** the site has no `/processes/` page

### Requirement: Processes module
With a valid process, the home SHALL draw the processes module, titled `How do we work?`: the numbers of processes and gates, the coverage state (`All declared` with no gap, else `1 gap` or `<n> gaps` with the transitional state), and up to 5 processes by shown name, each linking its page.

#### Scenario: Processes on the home
- **WHEN** the catalogue has 2 processes with 3 gates in all and no coverage gap
- **THEN** the module shows `2 processes`, `3 gates`, `All declared` with the healthy badge and both titles

#### Scenario: Gaps on the home
- **WHEN** one product follows no process
- **THEN** the module shows `1 gap` beside the transitional badge

#### Scenario: Seven processes
- **WHEN** the catalogue has 7 processes
- **THEN** the module lists the first 5 by shown name and still shows `7 processes`

### Requirement: Processes page
`/processes/` SHALL be a grid of Workbench modules laid out as "Products page" is: Processes (each shown name linking its page, its lifecycle, its number of steps and of followers), Gates (each gate's process, step, role and decision) and Coverage ("Process coverage"). A module with nothing to show SHALL NOT be drawn, except Coverage, always drawn.

#### Scenario: Two processes
- **WHEN** the catalogue has `deliver-change`, with 2 gates and 3 followers, and `release`, deprecated with 1 gate
- **THEN** `/processes/` lists both with their lifecycles and counts, and the Gates module lists 3 gates

#### Scenario: No gate
- **WHEN** no step of any process has a gate
- **THEN** `/processes/` draws no Gates module

### Requirement: Process coverage
Coverage SHALL list, as declared in the catalogue: valid products whose own `stackledger/processes` names no valid process (parts neither cover nor inherit), active processes nobody follows, and each pair of an item and a deprecated process it follows. Its heading SHALL say `Declared in the catalogue`, and it SHALL never say compliant. With no entry it SHALL say `Every product declares a process`.

#### Scenario: Gaps
- **WHEN** the system `loomwork-skills` follows no process, the process `audit` has no follower, and the component `forge` follows the deprecated `release`
- **THEN** the Coverage module lists those three, each linking its page, and the count of gaps is 3

#### Scenario: No gap
- **WHEN** every product follows a valid process, every active process has a follower, and nothing follows a deprecated one
- **THEN** `/processes/` draws Coverage with `Every product declares a process` and the home module shows `All declared`

#### Scenario: Parts do not cover a product
- **WHEN** the system `loomwork-cli` has no `stackledger/processes` and its part, the component `loomwork-cli`, follows `deliver-change`
- **THEN** Coverage lists the system as a gap, and the component's page shows `Follows` only for its own annotation

#### Scenario: No product
- **WHEN** the catalogue has processes and no system
- **THEN** Coverage lists no product gap

### Requirement: Process page content
`/processes/<name>/` SHALL show the shown name, summary, owner, lifecycle and source (a skill linking its page, as text without a skill set; or a link showing its host, per "External links in a new tab"); "The path"; a Gates module; Software used, each component linking its page with its removal impact count; Skills used, linking their pages (as text without a skill set); and Followed by, linking their pages. A module with nothing to show SHALL NOT be drawn.

#### Scenario: Process page
- **WHEN** the process `deliver-change` uses `component:github` in two steps and `agent:reviewer`, and `loomwork-cli` follows it
- **THEN** its page lists `github` once with its impact count, `reviewer` under Skills used, and `Loomwork CLI` under Followed by

#### Scenario: Deprecated process
- **WHEN** the process is deprecated, and another is active
- **THEN** the first page shows `Deprecated` beside the transitional badge, the second `Active` beside the healthy badge

#### Scenario: Skill source without a skill set
- **WHEN** `spec.source` is `skill:change-flow`, a step uses `agent:reviewer`, and no skill set is read
- **THEN** the page shows both as text with no link to `/skills/` or `/agents/`

#### Scenario: Nothing used
- **WHEN** no step uses anything and no step has a gate
- **THEN** the page draws no Gates, Software used or Skills used module

### Requirement: The path
"The path" SHALL list the steps in order and draw them with signwright's `flow` format in one lane, one node per step in order, a gate's step as a decision node, in rows of up to 4, in the wide layout from 1024 CSS px and the standing layout below, each in the light and dark theme. Its text SHALL hold no backtick markup.

#### Scenario: Path on a desktop and a phone
- **WHEN** a process of 4 steps, one with a gate, is shown 1280 px and 375 px wide
- **THEN** the wide drawing shows 4 nodes, one a decision node, at 1280 px, and the standing drawing at 375 px, each in the current theme only

#### Scenario: Twelve steps
- **WHEN** a process has 12 steps, each name of at most 40 characters with no word over 12 letters, and every step has a gate
- **THEN** it is drawn in 3 rows of 4, beside the ordered list, and the build report has no `Process` line

#### Scenario: Path that does not fit
- **WHEN** signwright reports that a process's flow does not fit, for example a step name too long for its node
- **THEN** the page shows only the ordered list of the steps, and the build report names the process

### Requirement: Processes on item pages
A component or system page SHALL show `Follows` with each valid process it follows, linking its page. A component page SHALL show `Used in` with each step that uses it, the step's name and the process's shown name linking its page, ordered by process then step order.

#### Scenario: Component used in a step
- **WHEN** the step `Merge` of `Deliver a change` uses `component:github`, and `github` follows no process
- **THEN** the `github` page shows `Used in` `Merge` of `Deliver a change` and no `Follows`

#### Scenario: Product that follows a process
- **WHEN** the system `loomwork-cli` follows `deliver-change`
- **THEN** its product page shows `Follows` `Deliver a change`, linking `/processes/deliver-change/`

### Requirement: Process names and order
A process's shown name SHALL be its `metadata.title`, else its `metadata.name`. Processes SHALL be ordered by shown name, ignoring case, then by name; gates and Used in entries by process, then step order; coverage entries by kind (products, processes, followers) then shown name; software, skills and followers by shown name.

#### Scenario: Name without a title
- **WHEN** the process `release` has no `metadata.title`
- **THEN** it is shown as `release`

#### Scenario: Gates in order
- **WHEN** `deliver-change` has gates at steps 2 and 4 and `audit` one at step 1
- **THEN** the Gates module lists `audit` step 1, then `deliver-change` steps 2 and 4

### Requirement: Software overview page
The site SHALL have `/overview/software/`, a grid of Workbench modules laid out as "Products page" is, with the modules cost, most depended on, missing fields, then journeys and maps. A module with nothing to show SHALL NOT be drawn; with none drawn, the page SHALL say `Nothing to show yet` and link `/software/`. `/overview/` itself has no page.

#### Scenario: Three modules in order
- **WHEN** the catalogue has an active licence with a monthly cost, a component with a dependant and a journey
- **THEN** `/overview/software/` draws the cost, most depended on, and journeys and maps modules in that order, and no missing-fields module

#### Scenario: Empty catalogue
- **WHEN** the catalogue has one component, with no licence, no dependant and no journey
- **THEN** `/overview/software/` draws no module and says `Nothing to show yet`, linking `/software/`

#### Scenario: Component named overview
- **WHEN** a component is named `overview`
- **THEN** its page is `/software/overview/` and `/overview/software/` is still the overview

### Requirement: Cost by owner and zone
The cost module, titled `Who owns the cost?`, SHALL show the report's owner and zone groupings, in the report's order, its synthetic groups included: each group with its recurring monthly amount per currency, or `—`, and its number of incomplete licences when not zero. Amounts SHALL never be added across currencies. It links `/reports/`.

#### Scenario: Cost in two currencies
- **WHEN** one owner's licences cost 10 EUR monthly and 120 USD yearly
- **THEN** that owner's row shows the EUR and USD monthly amounts as `/reports/` shows them and no total that adds them

#### Scenario: Only incomplete licences
- **WHEN** a zone's only licence has `cost: unknown`
- **THEN** its row shows `—` and `1 incomplete`

### Requirement: Most depended on
The module `What would hurt most to remove?` SHALL list up to 5 components with a removal impact, as their pages count it (direct and transitive dependants), by that count then `metadata.name`, each with `1 depends on it`, `<n> depend on it` or, when cut, `<n>+ depend on it`, then `<n> more`. It links `/software/`.

#### Scenario: Six components with dependants
- **WHEN** six components have dependants, and two have 3 each, more than the others
- **THEN** the module lists 5, those two first in name order, each with `3 depend on it`, and says `1 more`

#### Scenario: No dependant
- **WHEN** no component has a dependant
- **THEN** the module is not drawn

### Requirement: Missing fields
The module `What is missing from the licences?` SHALL list every licence of the report's "Incomplete licences", in its order, each linking its page with its unknown fields, with the badge `blocked` and `<n> incomplete`. Unlike the home's attention module, it is not capped and names the fields. It links `/reports/`.

#### Scenario: Incomplete licence
- **WHEN** an active licence has `cost: unknown`
- **THEN** the module lists it, linking its page, with `cost`, beside the blocked badge and `1 incomplete`

#### Scenario: No incomplete licence
- **WHEN** every licence is complete, and one has the renewal date `unknown`
- **THEN** the module is not drawn

### Requirement: Journeys and maps
The module `Which journeys and maps are there?` SHALL list the journeys in the order of `/journeys/`, each linking its page with `<n> stop(s)`, then the named maps by title ignoring case, each linking `/maps/<name>/` with `<n> line(s)`; up to 5 of each, then `<n> more`. It links `/journeys/` and, with a named map, `/maps/`.

#### Scenario: Journeys without named maps
- **WHEN** the catalogue has journeys and no named map
- **THEN** the module links `/journeys/` and not `/maps/`

#### Scenario: Seven journeys
- **WHEN** the catalogue has 7 journeys
- **THEN** the module lists the first 5 and says `2 more`
