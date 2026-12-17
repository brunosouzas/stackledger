## MODIFIED Requirements

### Requirement: Counts
`files` SHALL count the YAML files found, read or not. `ignored` SHALL count the ignored documents (ignored kinds and non-licence resources). `documents` SHALL count every other document that was read, systems and domains included. Skipped empty documents SHALL count in none of them.

#### Scenario: Mixed folder
- **WHEN** the folder holds a valid component file, a file with an `API` and an empty document, and an oversized file
- **THEN** the counts are 3 files, 1 document, 1 ignored and 1 error

#### Scenario: System counted as a document
- **WHEN** the folder holds one valid component and one valid system
- **THEN** the counts are 2 documents and 0 ignored

## ADDED Requirements

### Requirement: Marketplace that a product ships
When `validate` reads a skill set, a system's `stackledger/marketplace` that names no marketplace of the set, ignoring ASCII case, SHALL be one warning on the annotation, naming it. It never changes the exit code. `stackledger build` with a skill set SHALL count it among the catalogue warnings. Without a skill set the name is not checked.

#### Scenario: Marketplace in the set
- **WHEN** a system has `stackledger/marketplace: Loomwork-Skills` and the skill set has the marketplace `loomwork-skills`
- **THEN** there is no warning about it

#### Scenario: Marketplace not in the set
- **WHEN** a system has `stackledger/marketplace: ghost` and the skill set has no marketplace `ghost`
- **THEN** there is one warning on `metadata.annotations["stackledger/marketplace"]` naming `ghost`, and the exit code is 0

#### Scenario: No skill set
- **WHEN** `validate` reads no skill folders and a system has `stackledger/marketplace: ghost`
- **THEN** there is no warning about it

#### Scenario: Build counts the warning
- **WHEN** `stackledger build` runs with a skill set that lacks the marketplace a system names
- **THEN** the build succeeds and its catalogue warning count includes that warning
