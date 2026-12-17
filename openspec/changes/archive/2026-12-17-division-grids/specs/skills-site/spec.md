## MODIFIED Requirements

### Requirement: Skills pages
When a skill set is built, the site SHALL have the overview `/overview/skills/`, the list `/skills/`, the map `/skill-map/`, the rules index `/rules/`, and one page per item: `/skills/<file>/` for a skill, `/playbooks/<file>/` for a playbook and `/agents/<file>/` for an agent, `<file>` being the page file name `stackledger skills map` gives the item, without `.md`. Without a skill set, none of these pages SHALL exist.

#### Scenario: Item pages
- **WHEN** the set has the skill `writer`, the playbook `release` and the agent `reviewer`
- **THEN** the site has `/skills/writer/`, `/playbooks/release/` and `/agents/reviewer/`

#### Scenario: Name that is not a file name
- **WHEN** a skill is named `Writer`
- **THEN** its page is `/skills/_577269746572/`

#### Scenario: Skill and agent with one name
- **WHEN** the set has a skill and an agent both named `reviewer`
- **THEN** the site has `/skills/reviewer/` and `/agents/reviewer/`

#### Scenario: No skill set
- **WHEN** a site is built without a skill set
- **THEN** it has no `/overview/skills/`, `/skills/`, `/skill-map/`, `/rules/`, `/playbooks/` or `/agents/` folder and no page links to one

### Requirement: Skills sub-navigation
Every Skills page SHALL have the Skills division's sub-navigation (catalogue-site, Layout) linking `Overview` (`/overview/skills/`), then `Map` (`/skill-map/`) when the skills map draws a line, then `List` (`/skills/`) and `Rules` (`/rules/`), Overview first as in the Software division, the current page marked with `aria-current="page"`; an item page marks none and links back to the list.

#### Scenario: Rules page
- **WHEN** the reader opens `/rules/` of a set whose map draws a line
- **THEN** its sub-navigation links Overview, Map, List and Rules in that order and only `Rules` has `aria-current="page"`

#### Scenario: No Map without lines
- **WHEN** the set's map draws no line and the reader opens `/skills/`
- **THEN** its sub-navigation links Overview, List and Rules only, and `/skill-map/` still exists

#### Scenario: Skills overview marked
- **WHEN** `/overview/skills/` is opened
- **THEN** the header marks Skills and the sub-navigation marks only Overview

## ADDED Requirements

### Requirement: Skills overview page
With a skill set, `/overview/skills/` SHALL be a grid of Workbench modules laid out as "Products page" is, with the modules marketplaces, software, journeys, then processes. A module with nothing to show SHALL NOT be drawn; with none drawn, the page SHALL say `Nothing to show yet` and link `/skills/`.

#### Scenario: Four modules in order
- **WHEN** the set has a marketplace, an item that names a catalogue component, a drawn journey, and a process step uses an item
- **THEN** `/overview/skills/` draws the marketplaces, software, journeys and processes modules in that order

#### Scenario: Set with no item
- **WHEN** every item of the skill set is rejected
- **THEN** `/overview/skills/` draws no module and says `Nothing to show yet`, linking `/skills/`

### Requirement: Marketplaces module
The module `Where do the skills come from?` SHALL list each marketplace, uncapped, by its title as the Skills list shows it, ignoring case, with `<n> plugin(s)` that hold an item and `<n> item(s)`, and the products that ship it, each linking its page; then `Loose` with its items when there are loose items. It links `/skills/`.

#### Scenario: Marketplace shipped by a product
- **WHEN** the marketplace `loom` has 2 plugins with 5 items and the product `Loomwork skills` ships it
- **THEN** the module shows `loom`, `2 plugins`, `5 items` and `Loomwork skills`, linking its page

#### Scenario: Only loose items
- **WHEN** the set has 3 loose skills and no marketplace
- **THEN** the module shows only `Loose` with `3 items`

### Requirement: Software the skills need
The module `What software do the skills need?` SHALL list up to 5 catalogue components named in the `stackledger-software` of skills and playbooks, by the most items, then by `metadata.name`, each linking its page with `1 item` or `<n> items`, then `<n> more`. A name that matches no component is not counted. It links `/software/`.

#### Scenario: No item names software
- **WHEN** no item declares `stackledger-software`, or each name matches no component
- **THEN** the module is not drawn

#### Scenario: Two items need one component
- **WHEN** the skill `writer` and the playbook `release` both name `github`
- **THEN** the module lists `github` first with `2 items`

### Requirement: Skill journeys module
The module `Which skill journeys are there?` SHALL list the journeys the skills map draws, in its order, each linking `/skill-map/#journey-<name>` with `<n> stop(s)` and, when components follow it, `<n> component(s)`, up to 5 then `<n> more`. It links `/skill-map/`.

#### Scenario: Seven journeys
- **WHEN** the skills map draws 7 journeys, the first with 3 stops followed by 2 components
- **THEN** the module lists 5, the first linking `/skill-map/#journey-<name>` with `3 stops` and `2 components`, and says `2 more`

#### Scenario: No lines
- **WHEN** the skills map draws no line
- **THEN** the module is not drawn and no module links `/skill-map/`

### Requirement: Skills in processes module
The module `Which skills do the processes use?` SHALL list up to 5 items used in valid process steps, by name ignoring case, then kind, each linking its page with its steps as `<step> of <process>`, the process linking its page, then `<n> more`. It links `/processes/`.

#### Scenario: Six items in processes
- **WHEN** six items are used in process steps
- **THEN** the module lists 5 by name and says `1 more`

#### Scenario: No process
- **WHEN** the catalogue has no valid process
- **THEN** the module is not drawn
