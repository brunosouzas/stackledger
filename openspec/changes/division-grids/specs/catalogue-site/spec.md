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

## ADDED Requirements

### Requirement: Software overview page
The site SHALL have `/overview/software/`, a grid of Workbench modules laid out as "Products page" is, with the modules of "Software overview modules" in that order. A module with nothing to show SHALL NOT be drawn; with none drawn, the page SHALL say `Nothing to show yet` and link `/software/`.

#### Scenario: Overview of the example
- **WHEN** the site of `examples/northwind-family` is built
- **THEN** `/overview/software/` exists and draws its modules in the order of "Software overview modules"

#### Scenario: Empty catalogue
- **WHEN** the catalogue has one component, with no licence, no dependant and no journey
- **THEN** `/overview/software/` draws no module and says `Nothing to show yet`, linking `/software/`

#### Scenario: Component named overview
- **WHEN** a component is named `overview`
- **THEN** its page is `/software/overview/` and `/overview/software/` is still the overview

### Requirement: Software overview modules
The modules SHALL be: `Who pays for what?`, the recurring cost per month by owner and by zone, per currency, never converted; `What would hurt most to remove?`, up to 5 components with dependants, by number of dependants then name, each with that number; `What is missing from the licences?`, each incomplete licence with what is unknown; `Which journeys and maps are there?`, each journey with its stop count, then each named map.

#### Scenario: Cost in two currencies
- **WHEN** one owner pays 10 EUR and 5 USD a month
- **THEN** that owner's row shows `10.00 EUR` and `5.00 USD` and no total that adds them

#### Scenario: Six components with dependants
- **WHEN** six components have dependants, and two have 3 each
- **THEN** the module lists 5, those two first in name order, each with `3 depend on it`, and says `and 1 more`

#### Scenario: Incomplete licence
- **WHEN** a licence has no `renewsOn` and its status needs one
- **THEN** the missing-fields module lists it, linking its page, with what is unknown, beside the transitional badge

#### Scenario: No incomplete licence
- **WHEN** every licence is complete
- **THEN** the missing-fields module is not drawn

### Requirement: Software overview links
Each module of `/overview/software/` SHALL close with its links: cost `/reports/`; most depended on `/software/`; missing fields `/reports/`; journeys and maps `/journeys/` and, with a named map, `/maps/`. Every listed item SHALL link its own page.

#### Scenario: Journeys without named maps
- **WHEN** the catalogue has journeys and no named map
- **THEN** the journeys module links `/journeys/` and not `/maps/`
