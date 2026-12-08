## ADDED Requirements

### Requirement: Declared software in the build report
For each name a skill or playbook declares in `stackledger-software` that matches no component page, the report SHALL hold one line naming the item and the name, control characters removed. These lines are notes: they never change the exit code or stop the build.

#### Scenario: Missing component
- **WHEN** the skill `writer` declares `ghost` and the catalogue has no such component
- **THEN** stderr holds a line naming `writer` and `ghost`, and the exit code is 0

#### Scenario: Everything matches
- **WHEN** every declared name is a component
- **THEN** stderr holds none of these lines
