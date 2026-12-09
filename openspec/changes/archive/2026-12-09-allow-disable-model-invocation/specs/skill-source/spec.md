## MODIFIED Requirements

### Requirement: Fields outside the specification
Top-level fields other than `name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools` and `disable-model-invocation` SHALL give one warning per skill, at `1:1` with no field, naming them in code-point order. A `metadata` that is not a mapping, a `metadata` key that is not a string (warned at the key, its field written from the key's text), or a value that is not a string under a key not starting with `stackledger-` in any letter case, SHALL be a warning with its field.

#### Scenario: Tool-specific fields
- **WHEN** a skill has top-level `version`, `author` and `aliases`
- **THEN** there is exactly one warning, naming `aliases`, `author` and `version`

#### Scenario: Allowed tool field
- **WHEN** a skill has top-level `disable-model-invocation`
- **THEN** there is no problem

#### Scenario: Allowed field beside another
- **WHEN** a skill has top-level `disable-model-invocation` and `argument-hint`
- **THEN** there is exactly one warning, naming only `argument-hint`

#### Scenario: Number as a metadata key
- **WHEN** a skill has `metadata` with the key `42` (a YAML integer) and the value `note`
- **THEN** there is a warning at the key with field `metadata.42`

#### Scenario: Nested metadata
- **WHEN** a skill has `metadata.hermes` set to a mapping
- **THEN** there is a warning with field `metadata.hermes`
