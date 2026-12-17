## ADDED Requirements

### Requirement: Skill standard rule on a skill-software warning
The warning of "Software that skills declare" SHALL name the rule of the skill standard it breaks, `REL-6`: its text line SHALL end with ` [REL-6]` and its JSON problem SHALL have `rule` `REL-6`. No other problem of `validate` has a rule.

#### Scenario: Missing component
- **WHEN** a skill declares `ghost`, which the catalogue lacks, and `validate --skills` runs
- **THEN** the warning line ends with ` [REL-6]` and the JSON problem has `rule` `REL-6`
