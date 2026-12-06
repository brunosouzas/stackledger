## ADDED Requirements

### Requirement: Named map drawing
A named map SHALL be drawn by the same engine as the software map, from the stored positions of its layout, with stations of two kinds: a component is drawn as on the software map, with its licence marker and renewal ring; a skill item as on the skills map, with its rule count. Its title is the map's title, else its name. Its legend lists the symbols its stations use. Zones are drawn from their members and may share a station.

#### Scenario: Software and skill station on one line
- **WHEN** a named map has a line with `component:forge` and `skill:writer` at stored positions
- **THEN** both stations are drawn at those positions, the line joins them, and the skill station shows its rule count

#### Scenario: Title
- **WHEN** the map is named `family` and has `metadata.title` `Family`
- **THEN** the drawing's title is `Family`; without `metadata.title` it is `family`

#### Scenario: Legend of software only
- **WHEN** no station of the map is a skill
- **THEN** the legend has no rule count symbol

#### Scenario: Station without position
- **WHEN** a stop has no stored position
- **THEN** it is placed and listed as a suggested position, as on the software map

#### Scenario: Skill not in the set
- **WHEN** a stop names a skill that is not in the set, or no skill set is read
- **THEN** the stop is not drawn, and a line left with fewer than two stops is not drawn

#### Scenario: Zone shared by a station
- **WHEN** two zones list the same station
- **THEN** the station is in both and both areas are drawn

#### Scenario: Software map unchanged
- **WHEN** a catalogue has named maps
- **THEN** the software map is drawn without their lines and is otherwise identical to the one drawn without them
