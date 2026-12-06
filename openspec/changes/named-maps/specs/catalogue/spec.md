## MODIFIED Requirements

### Requirement: Line stops
Each stop SHALL be a reference of kind `component` that matches a component, or `skill:<name>`, `playbook:<name>` or `agent:<name>` naming an item of the skill set, and SHALL appear at most once in its line. Two lines with the same colour, ignoring case, SHALL get a warning on the later one.

#### Scenario: Stop visited twice
- **WHEN** a line's stops are `component:a`, `component:b`, `component:a`
- **THEN** it gets an error on `spec.stops[2]`

#### Scenario: Stop that is a licence
- **WHEN** a stop is `resource:licence-slack`
- **THEN** it gets an error saying stops must be components or skill items

#### Scenario: Missing stop
- **WHEN** a stop is `component:ghost` and no such component exists
- **THEN** it gets an error on that stop

#### Scenario: Shared colour
- **WHEN** two lines have the colours `#FF0000` and `#ff0000`
- **THEN** the later one gets a warning on `spec.color`

#### Scenario: Skill stop
- **WHEN** a line's stops are `component:editor` and `skill:writer`
- **THEN** the stop `skill:writer` is not read as a component and has no error of kind

#### Scenario: Unknown kind of stop
- **WHEN** a stop is `team:core`
- **THEN** it gets an error saying stops must be components or skill items

### Requirement: Map layout
A catalogue SHALL have at most one `MapLayout` without `spec.lines`, the software map; only the earliest is used. Its `spec.stations` maps references to a position `[column, row]` of two integers of zero or more. Each reference SHALL match a component, and two references SHALL NOT share a position.

#### Scenario: Second layout
- **WHEN** two `MapLayout` documents without `spec.lines` exist
- **THEN** the later one gets an error and its stations are not used

#### Scenario: Named layouts are not counted
- **WHEN** one `MapLayout` without `spec.lines` and two with `spec.lines` exist
- **THEN** no layout gets this error

#### Scenario: Two stations in one cell
- **WHEN** `component:a` and then `component:b` are both at `[3, 2]`
- **THEN** `component:b` gets an error naming `component:a`

#### Scenario: Fractional position
- **WHEN** a position is `[2.5, 1]`
- **THEN** it gets an error on that station

#### Scenario: Station for a missing component
- **WHEN** `spec.stations` has `component:ghost` and no such component exists
- **THEN** it gets an error on that station

#### Scenario: Skill station on the software map
- **WHEN** the software layout has the station `skill:writer`
- **THEN** it gets an error saying a skill station belongs on a named map

### Requirement: Zones
A `MapLayout` MAY declare `spec.zones`, a list of zones each with `name` (unique, ignoring case), `title` (non-empty) and `color` (as for lines). A component of the software map joins a zone with the label `stackledger/zone: <zone name>`, which SHALL name a declared zone of the software layout, compared ignoring case. A zone of a named map MAY list `members`, references of its stations, instead.

#### Scenario: Zone name in another case
- **WHEN** a component has the label `stackledger/zone: Finance` and the zone `finance` is declared
- **THEN** there is no problem

#### Scenario: Undeclared zone
- **WHEN** a component has the label `stackledger/zone: finance` and no zone `finance` is declared
- **THEN** it gets an error on that label

#### Scenario: Zone declared only on a named map
- **WHEN** a component has the label `stackledger/zone: tools` and only a named map declares the zone `tools`
- **THEN** it gets an error on that label

#### Scenario: Duplicate zone
- **WHEN** two zones are named `finance` and `Finance`
- **THEN** the later one gets an error

#### Scenario: Members on the software map
- **WHEN** the software layout declares a zone with `members`
- **THEN** it gets an error on `members` saying only a named map lists members

## ADDED Requirements

### Requirement: Named maps
A `MapLayout` with `spec.lines`, a list of one to 50 distinct names of `Line` documents, SHALL be a named map: `metadata.name` its name, `metadata.title` its optional title, `spec.stations` and `spec.zones` its own. A station SHALL be a component or a skill item. A zone member SHALL name a station of the map. A line listed by a named map SHALL be drawn on named maps only.

#### Scenario: Named map
- **WHEN** a `MapLayout` named `family` has `spec.lines: [tools]` and the line `tools` exists
- **THEN** it has no problem and the line `tools` is not a line of the software map

#### Scenario: Line that does not exist
- **WHEN** `spec.lines` has `ghost` and no `Line` has that name
- **THEN** it gets an error on that entry

#### Scenario: Line listed twice
- **WHEN** `spec.lines` has `tools` and `Tools`
- **THEN** the later entry gets an error

#### Scenario: Empty list
- **WHEN** `spec.lines` is empty
- **THEN** it gets an error on `spec.lines`

#### Scenario: Same line on two maps
- **WHEN** two named maps list the line `tools`
- **THEN** there is no problem and both draw it

#### Scenario: Stop without position
- **WHEN** a line of a named map has a stop that is not a station of that map
- **THEN** it gets one warning at that stop, saying the map will place it

#### Scenario: Position without stop
- **WHEN** a station of a named map is a stop of none of its lines
- **THEN** it gets one warning at the station entry

#### Scenario: Member that is not a station
- **WHEN** a zone lists `component:ghost` and the map has no such station
- **THEN** it gets an error on that member

#### Scenario: Skill stop on a line no named map lists
- **WHEN** a line has the stop `skill:writer` and no named map lists the line
- **THEN** it gets a warning on that stop saying no map draws it

#### Scenario: Map name in a page path
- **WHEN** a named map is named `family map`
- **THEN** it gets an error on `metadata.name` (the catalogue name rule)
