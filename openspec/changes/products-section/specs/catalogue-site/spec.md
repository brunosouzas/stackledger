## MODIFIED Requirements

### Requirement: Tab bar
The header SHALL be a tab bar: the Signature mark and the site title linking `/`, then the tabs Overview `/`, Software `/map/`, Skills when the build has a skill set (even one with no item), and Products `/products/` when the catalogue has a valid system, then the theme switch. The tab of the page's division SHALL have `aria-current="page"`; on the home, Overview. The Skills tab SHALL open `/skill-map/` when the skills map draws a line, otherwise `/skills/`. No tab names Processes.

#### Scenario: Tabs with a skill set
- **WHEN** the site is built with a skill set whose map draws a line and no system, and `/software/editor/` is opened
- **THEN** the header shows the tabs Overview, Software and Skills in that order, Software has `aria-current="page"`, and Skills targets `/skill-map/`

#### Scenario: Products tab
- **WHEN** the site is built with a skill set and a system, and `/families/loomwork/` is opened
- **THEN** the tabs are Overview, Software, Skills and Products in that order, and Products targets `/products/` and has `aria-current="page"`

#### Scenario: No system
- **WHEN** the catalogue has no valid system, even with a domain
- **THEN** no tab is named Products and no `/products/` or `/families/` page exists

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
- **WHEN** `spec.site.title` holds 60 characters, the build has a skill set and no system, and a page is shown 375 px wide
- **THEN** no element of the header is wider than the window or past its right edge, and the three tabs and the theme switch are each at least 24 × 24 px

#### Scenario: Four tabs on a phone
- **WHEN** `spec.site.title` holds 60 characters, the build has a skill set and a system, and a page is shown 375 px wide
- **THEN** no element of the header is wider than the window or past its right edge, and the four tabs and the theme switch are each at least 24 × 24 px

#### Scenario: No future divisions
- **WHEN** any page of any build is opened
- **THEN** no tab of the header is named `Processes`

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

### Requirement: Home page content
The home SHALL open with a head holding the Part ("Family mark"), the site title as its `h1` and `spec.site.home.text` or `Your software and skills, mapped.`; then the grid ("Home grid") of the attention, map, cost, renewals, software, skills, products and links modules, in that order, each with the counts and closing links "Home module links" gives.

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

### Requirement: Home grid
The home's modules SHALL be one grid: 4 columns from 1024 CSS px, 2 from 640 px, 1 below, with the gutter between them. The map module SHALL span 2 columns and 2 rows where there are 2 or more columns. A module without data SHALL NOT be drawn, and the modules SHALL fill whole rows: at each column count, every cell of the grid's rows is covered by exactly one module.

#### Scenario: Map two by two
- **WHEN** the home of a catalogue with a drawn line and an active licence is shown 1280 px wide
- **THEN** the map module is twice as wide as the cost module plus one gutter, and spans the height of two rows

#### Scenario: No empty cell
- **WHEN** the modules are placed for every combination of map, licences, skill set, products and links present or absent, at 4, 2 and 1 columns
- **THEN** every cell of every row is covered by exactly one module, and the map spans 2 × 2 wherever there are 2 or more columns

#### Scenario: Placement drawn as computed
- **WHEN** the home of the example with a map, licences, a skill set, products and links is shown 1280, 800 and 375 px wide
- **THEN** each module's grid row and column, as the browser lays them out, are those the placement gave it for that column count

#### Scenario: Module without data
- **WHEN** the catalogue has no licence, no drawn line and no system, and the build has no skill set and no links
- **THEN** the home has the attention and software modules only, and no cost, renewals, map, skills, products or links module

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

### Requirement: Layout
Every page SHALL share one layout: the tab bar ("Tab bar") with the site title (from `spec.site.title`, default `stackledger`) linking the home page `/`; under it the division's sub-navigation, for Software: Map (`/map/`), Maps when there is a named map, List (`/software/`), Journeys and Reports, and none for Products; a footer with the stackledger version and no view name; and a theme switch following `prefers-color-scheme` until the reader picks one, then remembering it.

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

#### Scenario: Products without sub-navigation
- **WHEN** `/products/` or a product page is opened
- **THEN** the header marks Products and there is no sub-navigation

### Requirement: Workbench module
A home module SHALL be an `article` with the site's ink frame and no shadow, whose `h2` is the question it answers, optionally followed by one state badge (a disc of `color.state.<state>` beside a `stateSign`, `aria-hidden="true"`) and its visible word, then its content and its closing links ("Home page content"). Outside the map drawing it SHALL NOT use a colour without a state, a decorative drawing, or a board or dotted ground.

#### Scenario: Module parts
- **WHEN** the home is built from a catalogue with licences
- **THEN** the cost module is an `article` with a 3px ink border and computed box shadow `none`, an `h2`, one inline `svg` with `aria-hidden="true"` followed by a visible state word, and a last link to `/reports/`

#### Scenario: Sign never alone
- **WHEN** any module of the home shows a state
- **THEN** a visible word follows its badge: on the attention module `Nothing needs attention` or the word of its first item; on the cost module `Complete` or `<n> incomplete`; on the renewals module `Overdue`, `Renews` or `Nothing renews`

#### Scenario: Module without a state
- **WHEN** the software, skills, products, map or links module is shown, or a module of `/products/`
- **THEN** it holds no state badge and no `color.state.*` colour outside the map drawing

#### Scenario: State badge is inert
- **WHEN** a built home is parsed
- **THEN** every state badge `svg` has no `script`, `foreignObject` or `style` element, no `style` or `on*` attribute, and no `href` or `url(…)`

### Requirement: Home module links
Each module SHALL close with its links: attention and cost `/reports/`; renewals `renewals.ics`; map `/map/`; software Map, List, Journeys and Reports; skills Map (only when the skills map draws a line), List and Rules; products `See all products`; links none of its own. The software module SHALL count components, licences and drawn journeys; the skills module skills, playbooks, agents, rules, journeys and marketplaces; the products module products and families.

#### Scenario: Skills module without lines
- **WHEN** the skill set's map draws no line
- **THEN** the skills module links List and Rules and not `/skill-map/`, and counts `0 journeys`

#### Scenario: Products module link
- **WHEN** the catalogue has a valid system
- **THEN** the products module's last link is `See all products`, targeting `/products/`

## ADDED Requirements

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
