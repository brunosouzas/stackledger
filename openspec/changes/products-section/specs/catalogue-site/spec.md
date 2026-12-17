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
- **WHEN** `spec.site.title` holds 60 characters, the build has a skill set and a system, and a page is shown 375 px wide
- **THEN** no element of the header is wider than the window or past its right edge, and the four tabs and the theme switch are each at least 24 × 24 px

#### Scenario: No future divisions
- **WHEN** any page of any build is opened
- **THEN** no tab of the header is named `Processes`

### Requirement: External links in a new tab
On every page, an anchor to another site (an `href` that is an absolute URL: the home links, the item links and the map credit, the only ones site-security allows) SHALL have `target="_blank"` and `rel="noopener noreferrer"`, and its accessible name SHALL end with ` (opens in a new tab)`: in `aria-label` for an icon link, in visually hidden text inside the anchor otherwise, so the text on screen does not change. It SHALL NOT get a `title` attribute.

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

## ADDED Requirements

### Requirement: Products module
With a valid system, the home SHALL draw the products module, titled `What do we build?`: the numbers of products and families, and up to 5 products by title, each linking its page, then `See all products` linking `/products/`.

#### Scenario: Products on the home
- **WHEN** the catalogue has 3 systems in 1 domain
- **THEN** the products module shows `3 products`, `1 family`, the 3 titles linking `/products/<name>/` and `See all products`

#### Scenario: Seven products
- **WHEN** the catalogue has 7 systems
- **THEN** the module lists the first 5 by title and still shows `7 products`

### Requirement: Products page
`/products/` SHALL be a grid of Workbench modules: Families (each domain's title, linking `/families/<name>/`, with its number of products), Products (each system's title linking its page, its family and its channels), Channels (each channel with its number of products) and Published under (each SPDX expression with its number of products). A module with nothing to show SHALL NOT be drawn.

#### Scenario: Products of a family
- **WHEN** the catalogue has the domain `loomwork` with 3 systems, two with `stackledger/channel: maven-central` and one with `npm`
- **THEN** `/products/` shows `Loomwork` with 3 products, the 3 products, `maven-central` with 2 and `npm` with 1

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

### Requirement: Family page content
`/families/<domain>/` SHALL show the domain's title, description, owner and links, and its products, each linking its page with its channels. When the domain names a named map in `stackledger/map`, the page SHALL draw that map as `/maps/<name>/` does and link that page.

#### Scenario: Family with a map
- **WHEN** the domain `loomwork` has `stackledger/map: family` and the named map `family` draws one line
- **THEN** `/families/loomwork/` lists its products, draws the map and links `/maps/family/`

#### Scenario: Family without products
- **WHEN** no system names the domain
- **THEN** its page says it has no products

### Requirement: Product of a component on the site
A component page whose component is a part of a product SHALL show `Product` and the product's title, linking `products/<system>/`. The software list SHALL have a Product column, after Owner, when any component is a part of a product, and none otherwise.

#### Scenario: Part on its page
- **WHEN** the component `loomwork-cli` names the system `loomwork-cli`, titled `Loomwork CLI`
- **THEN** its page shows `Product` `Loomwork CLI`, linking `/products/loomwork-cli/`, and its row in `/software/` has that link in the Product column

#### Scenario: No product anywhere
- **WHEN** no component names a system
- **THEN** `/software/` has no Product column

### Requirement: Links on item pages
The page of a component, licence, system or domain SHALL show its shown `metadata.links` in their order under `Links`, each with its title (or its URL's host when it has none) and, when its `icon` is a home link icon, that icon; an item without links SHALL show no `Links`.

#### Scenario: Link without a title
- **WHEN** a licence has the link `{url: https://vendor.example.com/account}`
- **THEN** its page shows `vendor.example.com` as the link's text

#### Scenario: Unknown icon
- **WHEN** a link has `icon: dashboard`, which is not a home link icon
- **THEN** it is shown with its title and no icon
