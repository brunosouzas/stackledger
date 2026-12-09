## MODIFIED Requirements

### Requirement: Relation keys
Keys in `metadata` starting with `stackledger-` in any letter case SHALL be only `stackledger-kind`, `stackledger-skills`, `stackledger-agents` and `stackledger-software` (exact case), each with a string value. Any other such key SHALL be one error at the key; a non-string value, one error at the value. `stackledger-kind` SHALL be `skill` or `playbook` (exact case); absent means `skill`.

#### Scenario: Playbook
- **WHEN** a skill has `metadata.stackledger-kind: playbook`
- **THEN** it is read as a playbook

#### Scenario: Typo in a key
- **WHEN** a skill has `metadata.stackledger-skill: writer`
- **THEN** there is one error with field `metadata.stackledger-skill` at the key

#### Scenario: Unknown key with a list value
- **WHEN** a skill has `metadata.Stackledger-Uses` set to a YAML list
- **THEN** there is exactly one error, at the key

#### Scenario: Unknown kind
- **WHEN** a skill has `metadata.stackledger-kind: process`
- **THEN** there is an error with field `metadata.stackledger-kind`

#### Scenario: List instead of a string
- **WHEN** a skill has `metadata.stackledger-skills` set to a YAML list
- **THEN** there is an error with field `metadata.stackledger-skills` saying it must be names separated by spaces

## ADDED Requirements

### Requirement: Declared software
A skill or playbook MAY declare `stackledger-software`: component names separated by whitespace; a blank string declares none. Names lose control and format characters and are compared ignoring ASCII case; a name written again SHALL be one warning and read once. Reading a skill set alone SHALL NOT check the names against any catalogue.

#### Scenario: Software declared
- **WHEN** a skill has `metadata.stackledger-software: build-runner wiki`
- **THEN** `skills validate` reports no problem

#### Scenario: Software written twice
- **WHEN** a skill has `metadata.stackledger-software: wiki Wiki`
- **THEN** there is one warning with field `metadata.stackledger-software`

#### Scenario: Software as a list
- **WHEN** `metadata.stackledger-software` is a YAML list
- **THEN** there is one error with field `metadata.stackledger-software` saying it must be names separated by spaces

#### Scenario: Name no catalogue holds
- **WHEN** `skills validate` reads a skill that declares `ghost`
- **THEN** it reports no problem

#### Scenario: Hidden characters in a name
- **WHEN** a skill declares `wiki` and `wi\u200Bki`
- **THEN** one name `wiki` is read, with the warning, and no output holds U+200B
