## ADDED Requirements

### Requirement: Software a skill uses
The page of a skill or playbook that declares software SHALL have a section "Software it uses": each declared name once, in the order written; a component of the catalogue by its title, linked to its page; any other name as text marked "not in the catalogue", cleaned of control and format characters. An item that declares nothing SHALL have no such section.

#### Scenario: Linked software
- **WHEN** the skill `publish` declares `wiki` and the catalogue has it
- **THEN** its page links to `/software/wiki/`

#### Scenario: Name not in the catalogue
- **WHEN** a skill declares `ghost` and no component has that name
- **THEN** its page shows `ghost` as text marked not in the catalogue

#### Scenario: Nothing declared
- **WHEN** a skill declares no software
- **THEN** its page has no "Software it uses" section

### Requirement: Skills that use a component
The page of a component that at least one skill or playbook declares SHALL have a section "Skills that use it" linking each of them once, with its kind, in the order of the skills list.

#### Scenario: Two skills use one component
- **WHEN** `ship` and `munit` declare `build-runner`
- **THEN** the page of `build-runner` links both

#### Scenario: Component nobody declares
- **WHEN** no skill declares `portal`
- **THEN** its page has no "Skills that use it" section

### Requirement: Skills affected by a change
When any item of the set declares software, the impact section of every component and licence page SHALL list "Skills affected": each item that declares the item or something that depends on it, with those components linked; and each item that brings in an affected one, with one it brings in. Each appears once; relation cycles end. With none it SHALL say no skill is affected.

#### Scenario: Through a dependency
- **WHEN** `orders` depends on `gateway` and a skill declares `orders`
- **THEN** the page of `gateway` lists the skill as using `orders`

#### Scenario: Through a relation
- **WHEN** the playbook `release` loads `ship`, and `ship` declares `build-runner`
- **THEN** the page of `build-runner` lists `ship` as using it and `release` as bringing in `ship`

#### Scenario: Licence page
- **WHEN** `build-runner` depends on a licence and `ship` declares `build-runner`
- **THEN** the licence page lists `ship`

#### Scenario: Cycle
- **WHEN** two skills load each other and one declares `wiki`
- **THEN** the page of `wiki` lists each once

#### Scenario: Nobody declares software
- **WHEN** no item of the set declares software
- **THEN** no page has "Skills affected"

### Requirement: Order and limit of the affected skills
The items that declare come first, in the order of the skills list; then those that bring them in, nearest first, each naming the first affected item through which it was reached. When the dependants list is cut at its limit, the section SHALL say skills may be missing.

#### Scenario: Declaring items first
- **WHEN** `release` loads `ship`, and `munit` and `ship` declare `build-runner`
- **THEN** the list is `munit`, `ship`, then `release`

#### Scenario: Cut at the limit
- **WHEN** the dependants of a component were cut at the limit
- **THEN** its "Skills affected" says skills may be missing; a list that was not cut says nothing
