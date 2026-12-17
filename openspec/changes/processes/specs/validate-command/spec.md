## MODIFIED Requirements

### Requirement: Skills for named maps
`stackledger validate [folder] [--skills <folder>]...` SHALL, when skill folders are given or `spec.skills.folders` of a Settings without error lists some, read the skill set as `stackledger build` does and check each `skill:`, `playbook:` and `agent:` stop, station, process source and step use against it. An item that does not exist or is ambiguous SHALL be an error naming the file, line and field. Without a skill set, each such reference SHALL be a warning saying it was not checked.

#### Scenario: Skill found
- **WHEN** a line stops at `skill:writer`, `--skills` names a folder with the skill `writer`, and nothing else is wrong
- **THEN** the command exits 0

#### Scenario: Qualified name
- **WHEN** a stop is `skill:studio:writer` and the set has the plugin item `studio:writer`
- **THEN** there is no problem

#### Scenario: Plain name of a plugin item
- **WHEN** a stop is `skill:writer` and the only plugin item with that plain name is `studio:writer`
- **THEN** there is no problem

#### Scenario: Skill missing
- **WHEN** a stop is `skill:ghost` and the set has no such item
- **THEN** the command prints an error on that stop and exits 1

#### Scenario: Ambiguous name
- **WHEN** a stop is `skill:review` and two plugins have a skill `review`
- **THEN** the error names both and says to use the qualified name

#### Scenario: Wrong kind
- **WHEN** a stop is `agent:writer` and `writer` is a skill
- **THEN** it gets an error saying the item is a skill

#### Scenario: No skill set
- **WHEN** a stop is `skill:writer` and no skill folder is given or configured
- **THEN** the command prints a warning on that stop saying it was not checked, and the exit code is 0 if nothing else is wrong

#### Scenario: Process use not found
- **WHEN** a step uses `agent:ghost`, `--skills` names a folder, and the set has no such agent
- **THEN** it gets an error naming the file, line and field

### Requirement: Counts
`files` SHALL count the YAML files found, read or not. `ignored` SHALL count the ignored documents (ignored kinds and non-licence resources). `documents` SHALL count every other document that was read, systems, domains and processes included. Skipped empty documents SHALL count in none of them.

#### Scenario: Mixed folder
- **WHEN** the folder holds a valid component file, a file with an `API` and an empty document, and an oversized file
- **THEN** the counts are 3 files, 1 document, 1 ignored and 1 error

#### Scenario: System counted as a document
- **WHEN** the folder holds one valid component and one valid system
- **THEN** the counts are 2 documents and 0 ignored

#### Scenario: Process counted as a document
- **WHEN** the catalogue has one valid component and one valid process
- **THEN** the counts are 2 documents and 0 ignored
