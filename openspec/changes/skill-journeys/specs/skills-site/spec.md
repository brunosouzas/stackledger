## MODIFIED Requirements

### Requirement: Skills map page
`/skill-map/` SHALL show the skills map of the set in the page theme, with zoom, pan, reset, line highlight and, when a zone is drawn, the zone filter as on the software map page, reading `data-zone` as a space-separated list. The filter SHALL be labelled Marketplace when every zone is a marketplace or loose, Playbook when every zone is a playbook, and Zone otherwise. The lead SHALL say that a line is a journey, and the list of lines and their stops SHALL follow the map as its text alternative. Each station SHALL be a link to its item page.

#### Scenario: Station link
- **WHEN** the reader clicks station `skill:writer`, or focuses it and presses Enter
- **THEN** the browser opens `writer`'s page

#### Scenario: Highlight a skill line
- **WHEN** the reader chooses line `publish` in the line chips, then chooses it again
- **THEN** every other line is dimmed, then restored

#### Scenario: Filter by a marketplace zone
- **WHEN** `draft` is in the zones of the marketplaces `northwind-skills` and `northwind-extra`, `publish` only in the first, and the reader chooses the second
- **THEN** `publish` is dimmed and `draft` is not; choosing the first leaves both lit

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
- **THEN** the page says `No skill lines yet` and names `stackledger-skills.yaml` at the top of a skills folder and `spec.skills.map` of the Settings

#### Scenario: Map without JavaScript
- **WHEN** JavaScript is disabled
- **THEN** the whole map is shown, at the size "Skills map shown size" gives
