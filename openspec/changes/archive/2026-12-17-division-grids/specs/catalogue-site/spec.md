## MODIFIED Requirements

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

## ADDED Requirements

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
