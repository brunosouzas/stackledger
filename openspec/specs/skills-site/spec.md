# skills-site Specification

## Purpose
Defines the Skills section that `stackledger build` adds to each site when it is given a skill set: the list of skills, playbooks and agents, the skills metro map, one page per item with an SVG diagram of its declared relations, and the rules index.

## Requirements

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

### Requirement: Skill and playbook pages
A skill or playbook page SHALL show its name as the `h1`, its kind, its description, the relation diagram, the lists "Brought in by" and "Brings in" (each item with its relation kind and a link to its page), "Reached through", the skill lines that stop at it, its rules in file order with ID, group, text, why and check, and its source files.

#### Scenario: Playbook page
- **WHEN** the playbook `release` loads `writer` and `editor` and uses the agent `reviewer`
- **THEN** its page lists under "Brings in" `editor` (loads), `reviewer` (uses) and `writer` (loads), linking `/skills/editor/`, `/agents/reviewer/` and `/skills/writer/`

#### Scenario: Rules on a skill page
- **WHEN** `writer`'s `rules.md` holds `- **WR-1** Short sentences.` under `## Writing (WR)`, then `  Why: readers skim.` and `  Check: no sentence over 30 words.`
- **THEN** `writer`'s page shows `WR-1` with the group `Writing (WR)`, the text, the why and the check

#### Scenario: Reached through a playbook
- **WHEN** the playbook `ship` loads the playbook `release`, which loads `writer`
- **THEN** `writer`'s page lists `ship` under "Reached through" and not under "Brought in by"

#### Scenario: Lines at an item
- **WHEN** the skill lines `publish` and `review` stop at `writer`
- **THEN** `writer`'s page names both lines

#### Scenario: Item with no relation
- **WHEN** the skill `notes` brings nothing in and nothing brings it in
- **THEN** its page says so under both lists and its diagram shows only `notes`

### Requirement: Agent pages
An agent page SHALL show its name as the `h1`, the kind `agent`, its description, the relation diagram, "Brought in by" (the skills and playbooks that use it), "Brings in" (the skills and playbooks it preloads), "Reached through", the skill lines that stop at it and its agent file.

#### Scenario: Agent page
- **WHEN** the agent `reviewer` preloads `code-review` and the playbook `release` uses it
- **THEN** its page lists `release` (uses) under "Brought in by" and `code-review` (preloads) under "Brings in"

### Requirement: Declared relations on the site
The pages SHALL show exactly the relations and the "Reached through" items `stackledger skills map` gives for the same set: declared relations only, a name not in the set not shown, a repeated name shown once, a self-relation kept.

#### Scenario: Same as the Markdown map
- **WHEN** the example skill set is built and also mapped with `stackledger skills map`
- **THEN** every item page lists the same "Brought in by", "Brings in" and "Reached through" items, with the same relation kinds, as its Markdown page

#### Scenario: Missing relation target
- **WHEN** a playbook lists `ghost` in `stackledger-skills` and there is no such skill
- **THEN** no page shows `ghost`

### Requirement: Relation diagram
Each item page SHALL hold a safe SVG drawn by stackledger in the style of the neighbourhood diagram: the item in the centre, what brings it in on the left, what it brings in on the right, each box naming the item and its relation kind, and each edge an arrow pointing right. A neighbour on both sides SHALL appear on both; a self-relation SHALL show the item on both sides. Skills SHALL be boxes, playbooks pills and agents hexagons.

#### Scenario: Diagram of a skill
- **WHEN** `writer` is loaded by `release`
- **THEN** `writer`'s diagram has a box `release` with the text `loads` on the left of the centre box `writer`, and an edge from `release` whose head's tip touches `writer`'s box

#### Scenario: Two playbooks that load each other
- **WHEN** `a` loads `b` and `b` loads `a`
- **THEN** `a`'s diagram shows `b` on both sides

#### Scenario: Shapes
- **WHEN** a diagram shows a skill, a playbook and an agent
- **THEN** the playbook's box is a `rect` whose `rx` is half its height, the agent's a six-point `polygon`, and the skill's a `rect` with a smaller `rx`

### Requirement: Relation diagram safety
The relation diagram SHALL use only the element names, attribute names and attribute values the metro-map spec allows, write every text through XML escaping, and show at most 64 code points of a name, then `…`, with the full name in a `title`.

#### Scenario: Hostile name
- **WHEN** a skill is named `<script>alert(1)</script>` and is loaded by `release`
- **THEN** `release`'s diagram parses as XML, every element and attribute name is on the allow-lists, and the name appears only as text

#### Scenario: Long name
- **WHEN** a skill name has 70 code points
- **THEN** its box shows the first 64 and `…`, and its `title` holds the whole name

### Requirement: Relation diagram budget
A side with more than 100 items SHALL NOT be drawn: the diagram SHALL be replaced by a sentence giving the number of relations, and the lists still hold every item.

#### Scenario: At the budget
- **WHEN** a playbook loads exactly 100 skills
- **THEN** its page has a diagram with 100 boxes on the right

#### Scenario: Over the budget
- **WHEN** a playbook loads 101 skills
- **THEN** its page has no relation diagram, says it has 101 relations, and lists all 101

### Requirement: Diagram links
Every box of the relation diagram SHALL carry `data-ref` with the item's station reference (`skill:<file>`, `playbook:<file>` or `agent:<file>`, as the metro-map spec defines it), and the page script SHALL open that item's page when the box is clicked, or focused and Enter is pressed. The lists SHALL hold the same items as links, as the diagram's text alternative.

#### Scenario: Box link
- **WHEN** the reader clicks the `release` box on `writer`'s page, or focuses it and presses Enter
- **THEN** the browser opens `release`'s page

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

### Requirement: Rules index
`/rules/` SHALL list every rule of the set in one table with its ID, text, group and the skill or playbook that defines it (a link to its page), sorted by ID, then that item's name, by code point; a rule ID used by two skills SHALL give two rows. A search box SHALL hide rows that do not contain the typed text, ignoring case, in their shown cells; without JavaScript the whole table is shown.

#### Scenario: Shared rule ID
- **WHEN** the skills `developer` and `documentation` both define `DOC-1`
- **THEN** the index has two `DOC-1` rows, `developer`'s first

#### Scenario: Rule of a playbook
- **WHEN** the playbook `release` has a `rules.md` defining `REL-1`
- **THEN** the `REL-1` row links `/playbooks/release/`

#### Scenario: Search rules
- **WHEN** the reader types `doc-1`
- **THEN** only rows with `doc-1` in a shown cell, in any case, remain

#### Scenario: No rules
- **WHEN** no skill has a rule
- **THEN** the page says there are no rules

### Requirement: Text from skill files
Text from skill files and map files SHALL be shown only as text, escaped by the template engine or the SVG renderer. Descriptions SHALL be made one line, lose control and format characters (Unicode `Cc` and `Cf`) and be cut at 1,024 code points as `stackledger skills map` does. Names, rule IDs, texts, whys, checks and groups, and line titles SHALL lose those characters where shown; identities, file names and references are unchanged.

#### Scenario: Description with HTML
- **WHEN** a description holds `<img src=x onerror=alert(1)>`
- **THEN** the pages show it as text and no page has an `img` element other than the site's own images ("Family mark")

#### Scenario: Hostile script text
- **WHEN** a description and a rule text hold `</script><script>alert(1)</script>`
- **THEN** no page has a script element other than the site's script files

#### Scenario: Bidirectional override
- **WHEN** a skill name, a description, a rule text, a rule group and a skill line title hold U+202E
- **THEN** no file of the site holds U+202E, and the skill's page is still named after its page file name

### Requirement: Source paths
A source file SHALL be shown as its path below its given folder, separated by `/`, without a link. No path stackledger computes for a page SHALL be absolute or include a skills folder argument, a skills folder's real path or the catalogue folder's path; text taken from a file is shown as written.

#### Scenario: Tool folder in the home folder
- **WHEN** the skills folder is `/home/northwind/.claude/skills`, holds `writer/SKILL.md`, and no skill file mentions `/home/northwind`
- **THEN** `writer`'s page shows `writer/SKILL.md`, and no file of the site holds `/home/northwind`

#### Scenario: Relative skills folder
- **WHEN** the command has `--skills ../northwind-kit`, that folder holds `skills/writer/SKILL.md`, and no skill file mentions `northwind-kit`
- **THEN** `writer`'s page shows `skills/writer/SKILL.md`, and no file of the site holds `northwind-kit`

### Requirement: Skills pages under the site policy
The Skills pages SHALL follow the site-security requirements of the other pages: the same Content Security Policy, no inline code, relative URLs, `noindex`, no external request.

#### Scenario: Pages work under the policy
- **WHEN** the Skills pages are opened in a headless browser
- **THEN** no CSP violation is reported and search, kind filter, zoom, line highlight and links work

### Requirement: Relation box text room
On a relation diagram, skills SHALL be `nodeBlock` boxes with radius 6, playbooks `pillNode` pills and agents `hexNode` hexagons. Each box SHALL be wide enough that its shown name, measured as the layout measures bold text, ends at least the piece's text inset before its right edge (12 for a box, half the height for a pill or a hexagon). A shown name empty after cleaning SHALL be replaced by the item's station reference.

#### Scenario: Long playbook name fits
- **WHEN** a playbook whose name has 64 code points is on a diagram
- **THEN** its name's estimated width ends at least half the box height before the box's right edge

#### Scenario: Name with only control characters
- **WHEN** a skill's name is made only of control characters and it is loaded by `release`
- **THEN** `release`'s diagram is drawn and that box shows the skill's station reference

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

### Requirement: Skill journeys of a project
With a skill set, the page of a component that declares the annotation `stackledger/journeys` SHALL have a section "Skill journeys", computed from the journeys and not from any list of skills in the catalogue. A component that declares nothing, and a build without a skill set, SHALL have no such section.

#### Scenario: No declaration
- **WHEN** a component has no `stackledger/journeys` annotation
- **THEN** its page has no "Skill journeys" section

#### Scenario: No skill set
- **WHEN** the build reads no skills and a component declares journeys
- **THEN** its page has no "Skill journeys" section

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

### Requirement: Skill line links
On a skill, playbook or agent page, each skill line that stops at the item SHALL link to its journey on `/skill-map/` (`#journey-<name>`), as a component's followed journeys do. A line the skills map does not draw SHALL be named as text.

#### Scenario: Line link with its anchor
- **WHEN** the skill lines `publish` and `review` stop at `writer`
- **THEN** `writer`'s page links `/skill-map/#journey-publish` and `/skill-map/#journey-review`

#### Scenario: Line not drawn
- **WHEN** a line that stops at `writer` has no drawn stop on the skills map
- **THEN** `writer`'s page names it without a link

### Requirement: Product that ships a skill
The page of a skill, playbook or agent of a marketplace that one or more valid systems name in `stackledger/marketplace`, ignoring ASCII case, SHALL show `Shipped by` and each such product's title, linking `products/<system>/`, ordered by title. An item of another marketplace or of a loose folder SHALL show no such line.

#### Scenario: Skill of a product marketplace
- **WHEN** the system `loomwork-skills`, titled `Loomwork skills`, has `stackledger/marketplace: loomwork-skills` and the skill `loom:build-connector` comes from that marketplace
- **THEN** its page shows `Shipped by` and `Loomwork skills`, linking `/products/loomwork-skills/`

#### Scenario: Loose skill
- **WHEN** a skill comes from a loose folder and a system names a marketplace
- **THEN** its page shows no `Shipped by`

### Requirement: Steps that use a skill
The page of a skill, playbook or agent that a step of a valid process uses SHALL show `Used in` and, for each such step, the step's name and the process's shown name, linking `processes/<name>/`, ordered by process then step order. An item no step uses SHALL show no `Used in`.

#### Scenario: Agent at a gate
- **WHEN** the step `Review` of the process `Deliver a change` uses `agent:reviewer`
- **THEN** the agent's page shows `Used in` with `Review` of `Deliver a change`, linking `/processes/deliver-change/`

#### Scenario: Unused skill
- **WHEN** no step uses the skill `writer`
- **THEN** its page shows no `Used in`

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
