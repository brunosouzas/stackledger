## ADDED Requirements

### Requirement: Declared journeys in the build report
For each journey name that a component declares in `stackledger/journeys` and that matches no journey the skills map draws, the report SHALL hold one line naming the component and the name, control characters removed. These lines come after the skills lines of the report.

#### Scenario: Unknown journey
- **WHEN** `editor` declares `change, ghost`, the set draws `change` and no `ghost`
- **THEN** stderr holds a line naming `editor` and `ghost`, and none for `change`

#### Scenario: Journey declared but not drawn
- **WHEN** `editor` declares `short`, and the journey `short` has one resolved stop in the set
- **THEN** stderr names `editor` and `short`

#### Scenario: Nothing declared
- **WHEN** no component declares journeys
- **THEN** stderr holds none of these lines

#### Scenario: Control character in a name
- **WHEN** a declared name holds U+001B
- **THEN** no stderr line holds U+001B

### Requirement: Declared journeys without a skill set
When the build has no skill set and at least one component declares journeys, the report SHALL hold one line giving how many components declare journeys that nothing reads. This line and the ones for unknown names are notes: they never change the exit code and never stop the build.

#### Scenario: No skill set
- **WHEN** the build has no skill set and two components declare journeys
- **THEN** stderr says that 2 components declare journeys and no skills are read
