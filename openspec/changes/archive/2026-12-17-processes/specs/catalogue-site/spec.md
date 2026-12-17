## MODIFIED Requirements

### Requirement: Tab bar
The header SHALL be a tab bar: the Signature mark and the site title linking `/`, then the tabs Overview `/`, Software `/map/`, Skills when the build has a skill set (even one with no item), Products `/products/` with a valid system, Processes `/processes/` with a valid process, then the theme switch. The tab of the page's division SHALL have `aria-current="page"`; on the home, Overview. The Skills tab SHALL open `/skill-map/` when the skills map draws a line, otherwise `/skills/`.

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
- **WHEN** a site is built from a catalogue with no valid process
- **THEN** no tab of the header is named `Processes` and no `/processes/` page exists

#### Scenario: Processes tab
- **WHEN** the site is built with a skill set, a system and a process, and `/processes/deliver-change/` is opened
- **THEN** the tabs are Overview, Software, Skills, Products and Processes in that order, and Processes targets `/processes/` and has `aria-current="page"`

#### Scenario: Five tabs on a phone
- **WHEN** `spec.site.title` holds 60 characters, the build has a skill set, a system and a process, and a page is shown 375 px wide
- **THEN** no element of the header is wider than the window or past its right edge, and the five tabs and the theme switch are each at least 24 × 24 px

### Requirement: Layout
Every page SHALL share one layout: the tab bar ("Tab bar") with the site title (from `spec.site.title`, default `stackledger`) linking the home page `/`; under it the division's sub-navigation, for Software: Map (`/map/`), Maps when there is a named map, List (`/software/`), Journeys and Reports, and none for Products or Processes; a footer with the stackledger version and no view name; and a theme switch following `prefers-color-scheme` until the reader picks one, then remembering it.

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

#### Scenario: Processes without sub-navigation
- **WHEN** `/processes/` or a process page is opened
- **THEN** the header marks Processes and there is no sub-navigation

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

### Requirement: Workbench module
A home module SHALL be an `article` with the site's ink frame and no shadow, whose `h2` is the question it answers, optionally followed by one state badge (a disc of `color.state.<state>` beside a `stateSign`, `aria-hidden="true"`) and its visible word, then its content and its closing links ("Home page content"). Outside the map drawing it SHALL NOT use a colour without a state, a decorative drawing, or a board or dotted ground.

#### Scenario: Module parts
- **WHEN** the home is built from a catalogue with licences
- **THEN** the cost module is an `article` with a 3px ink border and computed box shadow `none`, an `h2`, one inline `svg` with `aria-hidden="true"` followed by a visible state word, and a last link to `/reports/`

#### Scenario: Sign never alone
- **WHEN** any module of the home shows a state
- **THEN** a visible word follows its badge: on the attention module `Nothing needs attention` or the word of its first item; on the cost module `Complete` or `<n> incomplete`; on the renewals module `Overdue`, `Renews` or `Nothing renews`; on the processes module `All declared`, `1 gap` or `<n> gaps`

#### Scenario: Module without a state
- **WHEN** the software, skills, products, map or links module is shown, or a module of `/products/`
- **THEN** it holds no state badge and no `color.state.*` colour outside the map drawing

#### Scenario: State badge is inert
- **WHEN** a built home is parsed
- **THEN** every state badge `svg` has no `script`, `foreignObject` or `style` element, no `style` or `on*` attribute, and no `href` or `url(…)`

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

## ADDED Requirements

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
