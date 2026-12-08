## ADDED Requirements

### Requirement: Software that skills declare
When `validate` reads a skill set, each name a skill or playbook declares in `stackledger-software` that matches no component of the catalogue, ignoring ASCII case, SHALL be one warning on the skill's file at the value, naming it. It never changes the exit code. Without a skill set there is no such warning.

#### Scenario: Missing component
- **WHEN** a skill of the set declares `wiki ghost` and the catalogue has the component `wiki` and no `ghost`
- **THEN** there is one warning naming `ghost`, on that `SKILL.md`, none for `wiki`, and the exit code is 0

#### Scenario: A licence is not a component
- **WHEN** a skill declares `editor-licence`, which is only a licence resource
- **THEN** there is one warning naming `editor-licence`

#### Scenario: No skill set
- **WHEN** `validate` reads no skill folders
- **THEN** no warning is about declared software
