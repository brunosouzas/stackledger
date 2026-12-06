## ADDED Requirements

### Requirement: Staff view deprecated
The `staff` view SHALL stay in the code and be offered only by `stackledger mcp --view staff` and `stackledger map --view staff`; no site SHALL be built from it. Each of those commands, when given `--view staff`, SHALL write one stderr line saying the staff view is deprecated and unused by the site, and the `full` view SHALL stay the default. The `full` view SHALL write no such line.

#### Scenario: Map in the staff view
- **WHEN** `stackledger map ./catalogue --view staff` runs
- **THEN** the SVG is as before on stdout, the exit code is 0 and stderr has one line saying the staff view is deprecated

#### Scenario: Map in the full view
- **WHEN** `stackledger map ./catalogue` runs on a catalogue with no problem
- **THEN** stderr is empty

#### Scenario: Staff view still hides its fields
- **WHEN** a licence has `cost: 120` and the view is `staff`
- **THEN** the view has no `cost`, as before
