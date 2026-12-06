## ADDED Requirements

### Requirement: Skills for named maps
`stackledger validate [folder] [--skills <folder>]...` SHALL, when skill folders are given or `spec.skills.folders` of a Settings without error lists some, read the skill set as `stackledger build` does and check each `skill:`, `playbook:` and `agent:` stop and station against it. An item that does not exist or is ambiguous SHALL be an error naming the file, line and field. Without a skill set, each such reference SHALL be a warning saying it was not checked.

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

### Requirement: Skill folders of validate
A skill folder that cannot be read SHALL be a usage error (exit 2) naming it. Reading the set SHALL change nothing.

#### Scenario: Folder that cannot be read
- **WHEN** `--skills` names a folder that does not exist
- **THEN** the exit code is 2 and stderr names the folder

#### Scenario: Read-only
- **WHEN** the command reads a skill set
- **THEN** no file in or outside the folders is created, changed or deleted
