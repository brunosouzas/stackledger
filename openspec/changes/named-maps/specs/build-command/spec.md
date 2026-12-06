## ADDED Requirements

### Requirement: Named maps build report
For each named map, the report SHALL name the stops that are not drawn (`Map <name>: <reference> is not drawn: <reason>`, the reason being that the skill is not in the set or that no skill set is read), and the suggested positions of its stations under a line naming the map. Control characters SHALL be removed from every name. A named map is built whatever the problems.

#### Scenario: Skill not in the set
- **WHEN** map `family` has the stop `skill:ghost` and the set has no such item
- **THEN** stderr has `Map family: skill:ghost is not drawn: not in the skill set`

#### Scenario: No skill set
- **WHEN** map `family` has a skill stop and the build has no skill folders
- **THEN** stderr has one line for that stop saying no skill set is read

#### Scenario: Suggested position
- **WHEN** a stop of map `family` has no position
- **THEN** stderr gives its suggested position under a line naming the `MapLayout` `family`

#### Scenario: Control character
- **WHEN** a skill name holds U+001B
- **THEN** no stderr line holds U+001B

#### Scenario: No named map
- **WHEN** the catalogue has none
- **THEN** the report has no line about maps
