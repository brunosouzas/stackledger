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
With a skill set, `/overview/skills/` SHALL be a grid of Workbench modules laid out as "Products page" is, with the modules of "Skills overview modules" in that order. A module with nothing to show SHALL NOT be drawn; with none drawn, the page SHALL say `Nothing to show yet` and link `/skills/`.

#### Scenario: Overview of the example set
- **WHEN** the site is built with the skill set of `examples/northwind-family`
- **THEN** `/overview/skills/` exists and draws its modules in the order of "Skills overview modules"

#### Scenario: Set with no item
- **WHEN** every item of the skill set is rejected
- **THEN** `/overview/skills/` draws no module and says `Nothing to show yet`, linking `/skills/`

### Requirement: Skills overview modules
The modules SHALL be: `Where do the skills come from?`, each marketplace with its numbers of plugins and items and the product that ships it; `What software do the skills need?`, up to 5 components named by the most items, with that number, then the number of components no item names; `Which skill journeys are there?`, each journey of the skills map with its stop count and number of followers; `Which skills do the processes use?`, up to 5 items used in process steps, with their steps.

#### Scenario: Marketplace shipped by a product
- **WHEN** the marketplace `loom` has 2 plugins and 5 items and the product `Loomwork skills` ships it
- **THEN** the module shows `loom`, `2 plugins`, `5 items` and `Loomwork skills`, linking its page

#### Scenario: No item names software
- **WHEN** no item declares `stackledger-software`
- **THEN** the software module is not drawn

#### Scenario: Six items in processes
- **WHEN** six items are used in process steps
- **THEN** the processes module lists 5, by shown name, and says `and 1 more`

#### Scenario: No process
- **WHEN** the catalogue has no valid process
- **THEN** the processes module is not drawn

### Requirement: Skills overview links
Each module of `/overview/skills/` SHALL close with its links: marketplaces `/skills/`; software `/software/`; journeys `/skill-map/` when the skills map draws a line, else none; processes `/processes/`. Every listed item SHALL link its own page.

#### Scenario: No lines
- **WHEN** the skills map draws no line
- **THEN** the journeys module is not drawn and no module links `/skill-map/`
