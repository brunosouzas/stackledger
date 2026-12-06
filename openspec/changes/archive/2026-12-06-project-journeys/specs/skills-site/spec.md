## ADDED Requirements

### Requirement: Skill journeys of a project
With a skill set, the page of a component that declares the annotation `stackledger/journeys` SHALL have a section "Skill journeys", computed from the journeys and not from any list of skills in the catalogue. A component that declares nothing, and a build without a skill set, SHALL have no such section.

#### Scenario: No declaration
- **WHEN** a component has no `stackledger/journeys` annotation
- **THEN** its page has no "Skill journeys" section

#### Scenario: No skill set
- **WHEN** the build reads no skills and a component declares journeys
- **THEN** its page has no "Skill journeys" section

### Requirement: Journeys followed by a project
The section SHALL show the declared journeys that the skills map draws, in the order of the map's lines (not of the annotation), each with its badge and title and a link to `/skill-map/`. A declared name that matches no drawn journey SHALL be listed as plain text marked "not drawn". Names are compared ignoring ASCII case.

#### Scenario: Order follows the map
- **WHEN** `editor` declares `integration, change` and the map lists `change` before `integration`
- **THEN** the page lists `change` first, and the items of `change` before those only `integration` adds

#### Scenario: Name that matches no journey
- **WHEN** `editor` declares `change` and `ghost`, and no drawn journey is named `ghost`
- **THEN** the page lists `change` as a journey, and `ghost` as text marked not drawn

#### Scenario: Name in another case
- **WHEN** a component declares `Change` and the journey is named `change`
- **THEN** the journey is followed

### Requirement: Skills and marketplaces of a project
The section SHALL list the skills and agents on the followed journeys, each once, in the order they first appear, each linked to its page with its kind; and the marketplaces those items come from, each once, in the same order, with the items of a loose folder under one entry named Loose skills.

#### Scenario: Skills and marketplaces of a project
- **WHEN** `editor` declares `change`, the journey `change` stops at `engineering:spec`, `engineering:review` and `release:ship`, and `engineering` and `release` belong to the marketplace `foundry`
- **THEN** its page lists the journey `change`, the three items each once and linked, and the marketplace `foundry` once

#### Scenario: Skill shared by two journeys
- **WHEN** `editor` declares `change` and `integration`, and both stop at `engineering:review`
- **THEN** `engineering:review` is listed once

#### Scenario: Items of two marketplaces
- **WHEN** a followed journey stops at an item of `studio` and one of `foundry`
- **THEN** both marketplaces are listed, in the order of the stops

#### Scenario: Loose skill
- **WHEN** a followed journey stops at a skill of a loose folder
- **THEN** the page lists the entry Loose skills among the marketplaces

### Requirement: Journey names on the page
Names from the annotation SHALL be cleaned of control and format characters before they are matched or shown, and the page SHALL show them as text.

#### Scenario: Hostile journey name
- **WHEN** the annotation holds a name with U+001B or `<script>`
- **THEN** the page holds no raw control character and no element made from the name

### Requirement: Components following a journey
On `/skill-map/`, under each journey in "Journeys and their stops", the page SHALL list the components that declare it, in the order of their names, each linked to its page, or say that no component follows it. The lists SHALL be there when at least one component declares a journey; a catalogue where none does shows no list, as before. The list SHALL come from the same computation as the component pages.

#### Scenario: Followed by two components
- **WHEN** `editor` and `forge` declare `change`
- **THEN** under the journey `change` the page links `editor` and `forge`

#### Scenario: Nobody declares journeys
- **WHEN** no component of the catalogue declares any journey
- **THEN** the page has no "Followed by" lines

#### Scenario: Followed by nobody
- **WHEN** no component declares `publish`
- **THEN** under the journey `publish` the page says no component follows it
