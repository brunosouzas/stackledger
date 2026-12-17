## ADDED Requirements

### Requirement: Tab bar
The header SHALL be a tab bar: the Signature mark and the site title linking `/`, then the tabs Overview `/`, Software `/map/` and, when the build has a skill set (even one with no item), Skills, then the theme switch. The tab of the page's division SHALL have `aria-current="page"`; on the home, Overview. The Skills tab SHALL open `/skill-map/` when the skills map draws a line, otherwise `/skills/`. No tab names Products or Processes.

#### Scenario: Tabs with a skill set
- **WHEN** the site is built with a skill set whose map draws a line, and `/software/editor/` is opened
- **THEN** the header shows the tabs Overview, Software and Skills in that order, Software has `aria-current="page"`, and Skills targets `/skill-map/`

#### Scenario: Skills tab without skill lines
- **WHEN** the skill set's map draws no line
- **THEN** the Skills tab targets `/skills/`

#### Scenario: Overview marked on the home
- **WHEN** the home is opened
- **THEN** only the Overview tab has `aria-current="page"`

#### Scenario: Skill set with no item
- **WHEN** every item of the given skill set is rejected
- **THEN** the header still has the Skills tab, targeting `/skills/`, which says there are no skills

#### Scenario: Tab bar on a phone
- **WHEN** `spec.site.title` holds 60 characters, the build has a skill set, and a page is shown 375 px wide
- **THEN** no element of the header is wider than the window or past its right edge, and the three tabs and the theme switch are each at least 24 × 24 px

#### Scenario: No future divisions
- **WHEN** any page of any build is opened
- **THEN** no tab of the header is named `Products` or `Processes`

### Requirement: Workbench module
A home module SHALL be an `article` with the site's ink frame and no shadow, whose `h2` is the question it answers, optionally followed by one state badge (a disc of `color.state.<state>` beside a `stateSign`, `aria-hidden="true"`) and its visible word, then its content and its closing links ("Home page content"). Outside the map drawing it SHALL NOT use a colour without a state, a decorative drawing, or a board or dotted ground.

#### Scenario: Module parts
- **WHEN** the home is built from a catalogue with licences
- **THEN** the cost module is an `article` with a 3px ink border and computed box shadow `none`, an `h2`, one inline `svg` with `aria-hidden="true"` followed by a visible state word, and a last link to `/reports/`

#### Scenario: Sign never alone
- **WHEN** any module of the home shows a state
- **THEN** a visible word follows its badge: on the attention module `Nothing needs attention` or the word of its first item; on the cost module `Complete` or `<n> incomplete`; on the renewals module `Overdue`, `Renews` or `Nothing renews`

#### Scenario: Module without a state
- **WHEN** the software, skills, map or links module is shown
- **THEN** it holds no state badge and no `color.state.*` colour outside the map drawing

#### Scenario: State badge is inert
- **WHEN** a built home is parsed
- **THEN** every state badge `svg` has no `script`, `foreignObject` or `style` element, no `style` or `on*` attribute, and no `href` or `url(…)`

### Requirement: Home grid
The home's modules SHALL be one grid: 4 columns from 1024 CSS px, 2 from 640 px, 1 below, with the gutter between them. The map module SHALL span 2 columns and 2 rows where there are 2 or more columns. A module without data SHALL NOT be drawn, and the modules SHALL fill whole rows: at each column count, every cell of the grid's rows is covered by exactly one module.

#### Scenario: Map two by two
- **WHEN** the home of a catalogue with a drawn line and an active licence is shown 1280 px wide
- **THEN** the map module is twice as wide as the cost module plus one gutter, and spans the height of two rows

#### Scenario: No empty cell
- **WHEN** the modules are placed for every combination of map, licences, skill set and links present or absent, at 4, 2 and 1 columns
- **THEN** every cell of every row is covered by exactly one module, and the map spans 2 × 2 wherever there are 2 or more columns

#### Scenario: Placement drawn as computed
- **WHEN** the home of the example with a map, licences, a skill set and links is shown 1280, 800 and 375 px wide
- **THEN** each module's grid row and column, as the browser lays them out, are those the placement gave it for that column count

#### Scenario: Module without data
- **WHEN** the catalogue has no licence and no drawn line, and the build has no skill set and no links
- **THEN** the home has the attention and software modules only, and no cost, renewals, map, skills or links module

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
Each module SHALL close with its links: attention and cost `/reports/`; renewals `renewals.ics`; map `/map/`; software Map, List, Journeys and Reports; skills Map (only when the skills map draws a line), List and Rules; links none of its own. The software module SHALL count components, licences and drawn journeys; the skills module skills, playbooks, agents, rules, journeys and marketplaces.

#### Scenario: Skills module without lines
- **WHEN** the skill set's map draws no line
- **THEN** the skills module links List and Rules and not `/skill-map/`, and counts `0 journeys`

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

## MODIFIED Requirements

### Requirement: Layout
Every page SHALL share one layout: the tab bar ("Tab bar") with the site title (from `spec.site.title`, default `stackledger`) linking the home page `/`; under it the division's sub-navigation, for Software: Map (`/map/`), Maps when there is a named map, List (`/software/`), Journeys and Reports; a footer with the stackledger version and no view name; and a theme switch following `prefers-color-scheme` until the reader picks one, then remembering it.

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
- **THEN** the header marks Software, the sub-navigation links Map (`/map/`), List and Journeys, Map first, and only on `/journeys/` is Journeys marked with `aria-current="page"`

#### Scenario: Skills link
- **WHEN** the site is built with a skill set, and again without one
- **THEN** every page's header has a Skills tab in the first build and none in the second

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

### Requirement: Wordmark
The header's site title SHALL be set in IBM Plex Serif, italic, weight 700, on every page and whatever `spec.site.title` holds, in the face the site ships ("Font delivery").

#### Scenario: Wordmark face
- **WHEN** any page is opened in the light theme, then in the dark theme
- **THEN** the first family of the site title's computed `font-family`, unquoted, starts with `IBM Plex Serif-`, the family the Fonts API generates, its `font-style` is `italic`, its `font-weight` is 700, and `document.fonts` holds a loaded italic 700 face of that family

#### Scenario: Wordmark with the longest title
- **WHEN** `spec.site.title` holds 60 characters and a page is opened
- **THEN** the whole title is set in the same face, style and weight as the default title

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

### Requirement: Home page chrome
The home page SHALL have no sub-navigation (overriding "Layout" for this page), its tab bar SHALL mark the Overview tab only, and its `title` element SHALL be the site title alone.

#### Scenario: Home chrome
- **WHEN** the home page is opened
- **THEN** it has no sub-navigation, the only header link with `aria-current` is the Overview tab, and its `title` element is the site title, without a page name before it

#### Scenario: Home chrome with broken settings
- **WHEN** the `Settings` in use has an error and the home is opened
- **THEN** its `title` element is `stackledger` and the Overview tab is still the only one marked

### Requirement: Home page content
The home SHALL open with a head holding the Part ("Family mark"), the site title as its `h1` and `spec.site.home.text` or `Your software and skills, mapped.`; then the grid ("Home grid") of the attention, map, cost, renewals, software, skills and links modules, in that order, each with the counts and closing links "Home module links" gives.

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

### Requirement: Software list
The software list SHALL be a table of every served component and licence with its title or name, kind, type, lifecycle or status, owner and zone, sorted by reference, each row linking to its page, shown on a phone as "Lists on a phone" says. A search box SHALL hide rows that do not contain the typed text, ignoring case, in their shown cells; filters SHALL restrict by kind, zone, lifecycle and owner. Filtering works on the table rows themselves.

#### Scenario: Search
- **WHEN** the reader types `north` in the search box
- **THEN** only rows with `north` in a shown cell, in any case, remain

#### Scenario: Nothing matches
- **WHEN** the search matches no row
- **THEN** the page says no item matches

#### Scenario: Without JavaScript
- **WHEN** JavaScript is disabled
- **THEN** the full table is shown, unfiltered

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

### Requirement: Internal links in the same tab
Every anchor whose `href` is relative (a page or file of the same site: header, sub-navigation, home modules, tables, item, journey, report and skills pages, the calendar download) SHALL have no `target` attribute and no ` (opens in a new tab)` in its name or text.

#### Scenario: Only external anchors open a new tab
- **WHEN** the site is built from catalogues with home icon links, home text links and `spec.map.backdrop: london`, and from a catalogue with a skill set
- **THEN** across every HTML page, each anchor with `target` has an absolute `href` and `target="_blank"`, each anchor with an absolute `href` has `target="_blank"`, `rel="noopener noreferrer"` and no `title`, and no anchor with a relative `href` has `target` or the text `opens in a new tab`

#### Scenario: No external link, no new tab
- **WHEN** the site is built from the example catalogue, which has no home links and no city backdrop
- **THEN** no page has an anchor with `target` or the text `opens in a new tab`

#### Scenario: Internal link in the same tab
- **WHEN** the reader clicks the software module's `Map` link in a browser
- **THEN** the map page opens in the same tab and no new tab opens

## REMOVED Requirements

### Requirement: Home banner art
**Reason**: The Workbench home opens with the Part and the attention module (studio of 2026-12-16); the banner's orange line now means "blocked" (signwright ADR 0017) and its character `sinal` left the package in 0.24.0.
**Migration**: None for users: `home-banner.svg` and `scripts/home-banner.json` are deleted, and no setting named the banner.
