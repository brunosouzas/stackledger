## ADDED Requirements

### Requirement: Skill line links
On a skill, playbook or agent page, each skill line that stops at the item SHALL link to its journey on `/skill-map/` (`#journey-<name>`), as a component's followed journeys do. A line the skills map does not draw SHALL be named as text.

#### Scenario: Line link with its anchor
- **WHEN** the skill lines `publish` and `review` stop at `writer`
- **THEN** `writer`'s page links `/skill-map/#journey-publish` and `/skill-map/#journey-review`

#### Scenario: Line not drawn
- **WHEN** a line that stops at `writer` has no drawn stop on the skills map
- **THEN** `writer`'s page names it without a link

## MODIFIED Requirements

### Requirement: Skills sub-navigation
Every Skills page SHALL have the Skills division's sub-navigation (catalogue-site, Layout) linking `Map` (`/skill-map/`) when the skills map draws a line, then `List` (`/skills/`) and `Rules` (`/rules/`), Map first as in the Software division, the current page marked with `aria-current="page"`; an item page marks none and links back to the list.

#### Scenario: Rules page
- **WHEN** the reader opens `/rules/` of a set whose map draws a line
- **THEN** its sub-navigation links Map, List and Rules in that order and only `Rules` has `aria-current="page"`

#### Scenario: No Map without lines
- **WHEN** the set's map draws no line and the reader opens `/skills/`
- **THEN** its sub-navigation links List and Rules only, and `/skill-map/` still exists

### Requirement: Skills list
`/skills/` SHALL give the counts of skills, playbooks, agents and rules, and a table of every skill, playbook and agent with its name, kind, plugin, marketplace, description and number of rules, sorted by name then kind (skill, playbook, agent) by code point, each row linking to its page. A search box, a kind filter and, with a marketplace, a marketplace filter SHALL hide rows as the software list does; without JavaScript the whole table is shown.

#### Scenario: Search
- **WHEN** the reader types `REVIEW` in the search box
- **THEN** only rows with `review` in a shown cell, in any case, remain

#### Scenario: Kind filter
- **WHEN** the reader chooses the kind `playbook`
- **THEN** only playbook rows remain

#### Scenario: Nothing matches
- **WHEN** the search matches no row
- **THEN** the page says no item matches

#### Scenario: Without JavaScript
- **WHEN** JavaScript is disabled
- **THEN** the whole table is shown, unfiltered

#### Scenario: Every item rejected
- **WHEN** every `SKILL.md` and agent file found in the skills folders has an error in its own checks, so none joins the set
- **THEN** `/skills/`, `/skill-map/` and `/rules/` exist and say there are no skills, no skill lines and no rules

#### Scenario: Relation error keeps the page
- **WHEN** the playbook `release` lists the missing skill `ghost` and is otherwise valid
- **THEN** `release` is in the list and has its page

#### Scenario: Marketplace filter
- **WHEN** `loom:build-connector` comes from the marketplace titled `Loomwork` and `draft` from a loose folder, and the reader chooses `Loomwork`
- **THEN** the row of `loom:build-connector` shows the plugin `loom` and the marketplace title `Loomwork` ("Plugin on skills pages") and remains, and `draft`'s row, with empty plugin and marketplace cells, is hidden

#### Scenario: No marketplace filter for loose skills
- **WHEN** every item comes from a loose folder
- **THEN** the page has no marketplace filter

### Requirement: Skills map page
`/skill-map/` SHALL show the skills map in the page theme, with zoom, pan, reset, line highlight and, when a zone is drawn, the zone filter of the software map page, reading `data-zone` as a space-separated list. The filter SHALL read Marketplace (all zones marketplaces or loose), Playbook (all playbooks) or Zone. The lead SHALL say a line is a journey; the lines and their stops SHALL follow as links, each journey with the id `journey-<name>`. Each station SHALL link to its item page.

#### Scenario: Station link
- **WHEN** the reader clicks station `skill:writer`, or focuses it and presses Enter
- **THEN** the browser opens `writer`'s page

#### Scenario: Highlight a skill line
- **WHEN** the reader chooses line `publish` in the line chips, then chooses it again
- **THEN** every other line is dimmed, then restored

#### Scenario: Filter by a marketplace zone
- **WHEN** `draft` is a station of the marketplace `northwind-skills` and `audit` of `northwind-extra`, and the reader chooses the second
- **THEN** `draft` is dimmed and `audit` is not; choosing the first reverses it

#### Scenario: Filter by a playbook zone
- **WHEN** `writer` is in the playbook zones `release` and `review`, `editor` only in `release`, and the reader chooses `review`
- **THEN** `editor` is dimmed and `writer` is not; choosing `release` leaves both lit

#### Scenario: Filter label
- **WHEN** the drawn zones are all marketplaces
- **THEN** the filter is labelled Marketplace and its first option is All marketplaces

#### Scenario: No zone filter without zones
- **WHEN** the skills layout declares no zone
- **THEN** the page has no zone filter

#### Scenario: No skill lines
- **WHEN** the set has no line
- **THEN** the page says `No skill lines yet` and names `stackledger-skills.yaml` at the top of a skills folder and `spec.skills.map` of the Settings, and has no zoom, reset, line chips, zone filter or symbols legend

#### Scenario: Map without JavaScript
- **WHEN** JavaScript is disabled
- **THEN** the whole map is shown, at the size "Skills map shown size" gives

### Requirement: Journeys followed by a project
The section SHALL show the declared journeys that the skills map draws, in the order of the map's lines (not of the annotation), each with its badge and title and a link to its journey on `/skill-map/` (`#journey-<name>`). A declared name that matches no drawn journey SHALL be listed as plain text marked "not drawn". Names are compared ignoring ASCII case.

#### Scenario: Order follows the map
- **WHEN** `editor` declares `integration, change` and the map lists `change` before `integration`
- **THEN** the page lists `change` first, linking `/skill-map/#journey-change`, and the items of `change` before those only `integration` adds

#### Scenario: Name that matches no journey
- **WHEN** `editor` declares `change` and `ghost`, and no drawn journey is named `ghost`
- **THEN** the page lists `change` as a journey, and `ghost` as text marked not drawn

#### Scenario: Name in another case
- **WHEN** a component declares `Change` and the journey is named `change`
- **THEN** the journey is followed

### Requirement: Skills and marketplaces of a project
The section SHALL list the skills and agents on the followed journeys, each once, in the order they first appear, each linked to its page with its kind; and the marketplaces those items come from, each once, in the same order, named by its title ("Plugin on skills pages"), with the items of a loose folder under one entry named Loose skills.

#### Scenario: Skills and marketplaces of a project
- **WHEN** `editor` declares `change`, the journey `change` stops at `engineering:spec`, `engineering:review` and `release:ship`, and `engineering` and `release` belong to the marketplace `foundry`, titled `Foundry`
- **THEN** its page lists the journey `change`, the three items each once and linked, and the marketplace `Foundry` once, and not the name `foundry`

#### Scenario: Skill shared by two journeys
- **WHEN** `editor` declares `change` and `integration`, and both stop at `engineering:review`
- **THEN** `engineering:review` is listed once

#### Scenario: Items of two marketplaces
- **WHEN** a followed journey stops at an item of `studio` and one of `foundry`
- **THEN** both marketplaces are listed, in the order of the stops

#### Scenario: Loose skill
- **WHEN** a followed journey stops at a skill of a loose folder
- **THEN** the page lists the entry Loose skills among the marketplaces

### Requirement: Plugin on skills pages
The page of a skill, playbook or agent of a plugin SHALL show the plugin and the marketplace's title after the kind, and the lists and the Skills list SHALL name it by its qualified name; its URL SHALL be `<kind folder>/<plugin>--<name>/`, as the map's page file name says. Two agents with one plain name in different plugins SHALL have two pages. A marketplace's title is the title the skills map gives its zone, else its manifest name. An item of a loose folder SHALL show neither.

#### Scenario: Agents with one name
- **WHEN** the plugins `writing` and `review` each hold the agent `reviewer`
- **THEN** `/agents/writing--reviewer/` and `/agents/review--reviewer/` exist and each shows its plugin

#### Scenario: Loose skill
- **WHEN** a skill comes from a loose folder
- **THEN** its page shows no plugin or marketplace

#### Scenario: Marketplace title on an item page
- **WHEN** the skill `loom:build-connector` comes from the marketplace `loomwork-skills`, whose zone the skills map titles `Loomwork`
- **THEN** its page shows `Loomwork` and not `loomwork-skills`

#### Scenario: Marketplace without a zone title
- **WHEN** the set has no skills map file
- **THEN** each item of a plugin shows its marketplace's manifest name

### Requirement: Skills map shown size
`/skill-map/` SHALL size the skills map and its frame as the software map page does (catalogue-site, "Map shown size"): the initial viewBox width in CSS pixels, or narrower when the frame's room is smaller, the frame's content box as wide as the map and centred, and the same size while zooming and panning, with no inline style or script.

#### Scenario: Skills map not enlarged
- **GIVEN** a 1360-pixel-wide window and the example skills map, whose viewBox is narrower than the room
- **WHEN** the reader opens `/skill-map/`
- **THEN** the map is as wide as its viewBox, the frame's content box is as wide as the map, and the frame's left and right distances to the content column's edges are equal (each within 1 pixel)

#### Scenario: Same ink as the software map
- **GIVEN** a 1360-pixel-wide window
- **WHEN** the reader opens `/map/` and `/skill-map/`
- **THEN** neither map shows more than 1.01 pixels per initial viewBox unit, and the software map's pixels per unit are within 6% of the skills map's (6% since the page grid of `workbench-layout`, whose 24-pixel side padding narrows the software map's frame)

#### Scenario: Skills map just wider than the room
- **GIVEN** a 677-pixel-wide window, so that the room is narrower than the skills map's 675.6-unit viewBox
- **WHEN** the reader opens `/skill-map/`
- **THEN** the map is as wide as the frame's content box (within 1 pixel) and the page has no horizontal scroll

#### Scenario: Skills map on a phone
- **GIVEN** a 390-pixel-wide window
- **WHEN** the reader opens `/skill-map/`
- **THEN** the map is as wide as the frame's content box (within 1 pixel) and the page has no horizontal scroll

#### Scenario: Skills zoom keeps the shown size
- **WHEN** the reader presses zoom in twice on `/skill-map/`, then drags the map
- **THEN** the map's width and height on the page are the same as before (within 1 pixel)

#### Scenario: Skills shown size without JavaScript
- **GIVEN** JavaScript is disabled and a 1360-pixel-wide window
- **WHEN** the reader opens `/skill-map/`
- **THEN** the whole map is shown, as wide as its viewBox (within 1 pixel)
