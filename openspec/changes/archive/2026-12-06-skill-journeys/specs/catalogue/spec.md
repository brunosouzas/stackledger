## MODIFIED Requirements

### Requirement: Skills settings
`spec.skills` MAY have `folders`: a list of 1 to 20 paths without repeats, where `stackledger build` reads a skill set, each a non-empty string relative to the catalogue folder: not starting with `/`, `\` or `~`, and not starting with a letter and `:`. `..` is allowed. It MAY also have `map`: one path, relative in the same way, whose last part is exactly `stackledger-skills.yaml`. Any other field under `spec.skills` SHALL be an error.

#### Scenario: Two skills folders
- **WHEN** a `Settings` document has `spec.skills.folders: [../kit, ../openspec]`
- **THEN** it has no problem

#### Scenario: Absolute path
- **WHEN** `spec.skills.folders` is `[/home/northwind/kit]`
- **THEN** it gets an error on `spec.skills.folders[0]` saying the path must be relative to the catalogue folder

#### Scenario: Home folder shortcut
- **WHEN** `spec.skills.folders` is `[~/kit]`
- **THEN** it gets an error on `spec.skills.folders[0]`

#### Scenario: Drive letter
- **WHEN** `spec.skills.folders` is `["C:kit"]`
- **THEN** it gets an error on `spec.skills.folders[0]`

#### Scenario: Empty list
- **WHEN** `spec.skills.folders` is `[]`
- **THEN** it gets an error on `spec.skills.folders`

#### Scenario: Too many folders
- **WHEN** `spec.skills.folders` lists 21 different paths
- **THEN** it gets an error on `spec.skills.folders`

#### Scenario: Repeated folder
- **WHEN** `spec.skills.folders` is `[../kit, ../kit]`
- **THEN** the second entry gets an error

#### Scenario: Unknown skills field
- **WHEN** `spec.skills` has `folder`
- **THEN** it gets an error on `spec.skills.folder`

#### Scenario: Map file path
- **WHEN** `spec.skills.map` is `journeys/stackledger-skills.yaml`
- **THEN** it has no problem

#### Scenario: Map file with another name
- **WHEN** `spec.skills.map` is `journeys/lines.yaml`, or `/home/northwind/stackledger-skills.yaml`
- **THEN** it gets an error on `spec.skills.map`
