## MODIFIED Requirements

### Requirement: Discovery annotations
A component annotation whose key starts with `stackledger/` SHALL be one of `stackledger/brew`, `stackledger/cask`, `stackledger/mas`, `stackledger/app`, `stackledger/launchd`, `stackledger/mise`, `stackledger/npm`, `stackledger/pipx` and `stackledger/journeys`; any other such key gets a warning on the key, naming the allowed keys. Its value is a list of identifiers separated by commas, with spaces around each identifier ignored. An empty identifier gets a warning on the annotation. The key `stackledger/journeys` is not a discovery source: its identifiers are journey names, they are compared ignoring ASCII case, a name written twice in one list gets a warning on the annotation, and no other component's list is consulted.

#### Scenario: Valid discovery annotations
- **WHEN** a component has `stackledger/brew: git, gh` and `stackledger/app: com.northwind.editor`
- **THEN** it has no problem

#### Scenario: Unknown discovery source
- **WHEN** a component has the annotation `stackledger/brews: git`
- **THEN** it gets a warning on `metadata.annotations["stackledger/brews"]` naming the allowed keys, `stackledger/journeys` among them

#### Scenario: Empty identifier
- **WHEN** a component has `stackledger/brew: git,,gh`
- **THEN** it gets a warning on `metadata.annotations["stackledger/brew"]` and both `git` and `gh` are still read

#### Scenario: Other annotations untouched
- **WHEN** a component has the annotation `backstage.io/source-location: url:https://example.com/editor`
- **THEN** it has no problem

#### Scenario: Journeys annotation
- **WHEN** a component has `stackledger/journeys: change, publish`
- **THEN** it has no problem

#### Scenario: Empty journey name
- **WHEN** a component has `stackledger/journeys: change,,publish`
- **THEN** it gets a warning on `metadata.annotations["stackledger/journeys"]` and both `change` and `publish` are still read

#### Scenario: Journey written twice
- **WHEN** a component has `stackledger/journeys: change, Change`
- **THEN** it gets a warning on `metadata.annotations["stackledger/journeys"]` saying the name is written twice

#### Scenario: Several components follow one journey
- **WHEN** components `editor` and `forge` both have `stackledger/journeys: change`
- **THEN** neither gets a warning

#### Scenario: Journeys on a licence
- **WHEN** a licence resource has `stackledger/journeys: change`
- **THEN** the annotation is not read and gets no warning
