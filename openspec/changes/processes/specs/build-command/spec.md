## ADDED Requirements

### Requirement: Processes build report
For each valid process whose flow signwright refuses, the report SHALL write `Process <name>: drawn as a list: <signwright's first problem>`, after the lines of "Named maps build report" and before the line of the site built, with control characters removed. The build goes on.

#### Scenario: Step name too long for its node
- **WHEN** a step name is a single word of 40 characters, which does not fit the standing drawing
- **THEN** stderr has one line starting `Process deliver-change: drawn as a list: ` and the exit code is 0

#### Scenario: Every process drawn
- **WHEN** every process fits
- **THEN** stderr has no line starting `Process `
