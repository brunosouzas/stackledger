## ADDED Requirements

### Requirement: Named map pages
With one or more named maps, the site SHALL have `/maps/`, listing them by title with the number of lines and stations, and `/maps/<name>/`, a page per map with the map in both themes, zoom, pan, line highlight, the zone filter in list mode, the line chips, the legend symbols, and under them each line with its stops as links. A stop opens `software/<name>/` or the skill page.

#### Scenario: List
- **WHEN** the catalogue has the named maps `family` and `partners`
- **THEN** `/maps/` lists both, each linking to `/maps/<name>/`

#### Scenario: Station links
- **WHEN** the reader opens a component station and a skill station of a named map
- **THEN** the first opens `software/<name>/` and the second `skills/<file>/`

#### Scenario: Empty map
- **WHEN** a named map draws no line
- **THEN** its page says so and shows no map tools

#### Scenario: Hostile name
- **WHEN** a skill name holds a control character
- **THEN** no page text or attribute holds it

#### Scenario: No backdrop
- **WHEN** `spec.map.backdrop` is `london`
- **THEN** the named maps are drawn without a backdrop and show no credit

#### Scenario: Behind the same sign-in
- **WHEN** the site is built
- **THEN** the maps are files of the one site at the root, under the same policy headers, with no external request

### Requirement: Maps navigation
The Software sub-navigation SHALL have Maps after Map only when there is a named map. Without one, no `/maps/` page exists and the pages are as before.

#### Scenario: No named map
- **WHEN** the catalogue has none
- **THEN** there is no `/maps/` page, no Maps entry in the sub-navigation, and the pages are as before
