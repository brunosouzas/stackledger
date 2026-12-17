## MODIFIED Requirements

### Requirement: Counts
`files` SHALL count the YAML files found, read or not. `ignored` SHALL count the ignored documents (ignored kinds and non-licence resources). `documents` SHALL count every other document that was read, systems, domains and processes included. Skipped empty documents SHALL count in none of them.

#### Scenario: Mixed folder
- **WHEN** the folder holds a valid component file, a file with an `API` and an empty document, and an oversized file
- **THEN** the counts are 3 files, 1 document, 1 ignored and 1 error

#### Scenario: System counted as a document
- **WHEN** the folder holds one valid component and one valid system
- **THEN** the counts are 2 documents and 0 ignored

