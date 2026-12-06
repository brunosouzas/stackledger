## ADDED Requirements

### Requirement: Skills map file in the catalogue
When a skill set is read and the Settings in use has no error and has `spec.skills.map`, the command SHALL read that file, resolved from the catalogue folder, as an extra skills map file (skill-source, "Extra skills map file"), also when the folders come from `--skills`. Without a skill set the setting has no effect. The file SHALL never be read as catalogue documents, and the report SHALL count its problems with the skill set's.

#### Scenario: Journeys in the catalogue
- **WHEN** the catalogue holds `journeys/stackledger-skills.yaml` with the line `ship`, `spec.skills.map` names it, and `spec.skills.folders` names a marketplace
- **THEN** `/skill-map/` draws the line `ship` and the software map has no line `ship`

#### Scenario: Missing map file
- **WHEN** `spec.skills.map` names a file that does not exist
- **THEN** the build finishes with exit code 0, the report counts one skill set error, and the skills map has no line from that file

#### Scenario: Map setting without folders
- **WHEN** `spec.skills.map` is set, there is no `spec.skills.folders` and no `--skills`
- **THEN** there is no Skills section and the exit code is 0
