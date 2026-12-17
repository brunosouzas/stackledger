## ADDED Requirements

### Requirement: Processes in the views
The `full` view SHALL hold every valid process with all its fields. The `staff` view SHALL hold no process.

#### Scenario: Full view
- **WHEN** the catalogue has the process `deliver-change` and the view is `full`
- **THEN** the view holds it with its steps

#### Scenario: Staff view
- **WHEN** the catalogue has a process and the view is `staff`
- **THEN** the view holds no process
