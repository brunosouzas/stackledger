## MODIFIED Requirements

### Requirement: Supported kinds
A checked document SHALL be one of: `backstage.io/v1alpha1` `Component`; `backstage.io/v1alpha1` `Resource`; `backstage.io/v1alpha1` `System`; `backstage.io/v1alpha1` `Domain`; `stackledger/v1alpha1` `Line`; `stackledger/v1alpha1` `MapLayout`; `stackledger/v1alpha1` `Settings`; `stackledger/v1alpha1` `Process`. Any other `apiVersion` and `kind` pair SHALL be an error.

#### Scenario: Unsupported pair
- **WHEN** a document has `apiVersion: stackledger/v1alpha1` and `kind: Component`
- **THEN** it gets an error naming the supported pair for `Component`

#### Scenario: Kind in the wrong case
- **WHEN** a document has `kind: component`
- **THEN** it gets an error naming the supported kinds, `Settings`, `System`, `Domain` and `Process` included

#### Scenario: Settings is a supported kind
- **WHEN** a document has `apiVersion: stackledger/v1alpha1`, `kind: Settings`, `metadata.name: settings` and `spec: {}`
- **THEN** it has no problem

#### Scenario: System in the wrong apiVersion
- **WHEN** a document has `apiVersion: stackledger/v1alpha1` and `kind: System`
- **THEN** it gets an error naming the supported pair for `System`

#### Scenario: Process in the wrong apiVersion
- **WHEN** a document has `apiVersion: backstage.io/v1alpha1` and `kind: Process`
- **THEN** it gets an error naming the supported pair for `Process`

### Requirement: Discovery annotations
A component annotation whose key starts with `stackledger/` SHALL be one of `stackledger/brew`, `stackledger/cask`, `stackledger/mas`, `stackledger/app`, `stackledger/launchd`, `stackledger/mise`, `stackledger/npm`, `stackledger/pipx`, `stackledger/journeys` and `stackledger/processes`; any other such key gets a warning on the key, naming the allowed keys. Its value is a list of identifiers separated by commas, spaces around each ignored. An empty identifier gets a warning on the annotation.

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

### Requirement: Annotations of products
A `System` annotation whose key starts with `stackledger/` SHALL be `stackledger/channel`, `stackledger/spdx`, `stackledger/marketplace` or `stackledger/processes`; a `Domain` one SHALL be `stackledger/map`. Any other such key gets a warning on the key, naming the keys its kind allows.

#### Scenario: Typo on a system
- **WHEN** a system has `stackledger/channels: npm`
- **THEN** it gets a warning on `metadata.annotations["stackledger/channels"]` naming the four keys of a system

#### Scenario: Family key on a system
- **WHEN** a system has `stackledger/map: family`
- **THEN** it gets a warning on that key

### Requirement: Fields outside the format
In a `Component`, a `System`, a `Domain` and a `Resource` outside `spec.licence`, fields this spec does not list SHALL be accepted and ignored, so Backstage files read as they are. In `spec.licence`, a `Line`, a `MapLayout`, a `Settings` and a `Process` document, an unlisted field SHALL be an error.

#### Scenario: Backstage fields on a component
- **WHEN** a component has `metadata.namespace: default`, `spec.providesApis` and `spec.subcomponentOf`
- **THEN** there is no problem

#### Scenario: Backstage fields on a system
- **WHEN** a system has `spec.type: product` and `spec.providesApis`
- **THEN** there is no problem

#### Scenario: Typo in a licence
- **WHEN** a licence has `spec.licence.renews_on`
- **THEN** it gets an error on `spec.licence.renews_on`

#### Scenario: Typo in a line
- **WHEN** a line has `spec.stop` instead of `spec.stops`
- **THEN** it gets an error on `spec.stop` and one saying `spec.stops` is missing

#### Scenario: Typo in settings
- **WHEN** a `Settings` document has `spec.view.staff.hide`
- **THEN** it gets an error on `spec.view`

#### Scenario: Typo in a process
- **WHEN** a process has `spec.step` instead of `spec.steps`
- **THEN** it gets an error on `spec.step` and one saying `spec.steps` is missing

## ADDED Requirements

### Requirement: Process fields
A `Process` SHALL have `metadata.name`, `spec.owner` (a non-empty string), `spec.lifecycle` (`active` or `deprecated`), `spec.summary` (1 to 300 characters), `spec.source` and `spec.steps`, and MAY have `metadata.title` (1 to 60 characters). Its `metadata` SHALL hold only `name`, `title` and `namespace`, and its `spec` only those five fields; any other field SHALL be an error on its path.

#### Scenario: Minimal process
- **WHEN** a process has a name, `spec.owner: group:loomwork`, `spec.lifecycle: active`, a summary, `spec.source: https://wiki.example.com/handbook/change` and two steps with a name each
- **THEN** it has no problem

#### Scenario: Unknown lifecycle
- **WHEN** a process has `spec.lifecycle: retired`
- **THEN** it gets an error on `spec.lifecycle`

#### Scenario: Body field
- **WHEN** a process has `spec.body` holding its prose
- **THEN** it gets an error on `spec.body`

#### Scenario: Long title
- **WHEN** `metadata.title` has 61 characters
- **THEN** it gets an error on `metadata.title`

#### Scenario: Description on a process
- **WHEN** a process has `metadata.description`
- **THEN** it gets an error on `metadata.description`

#### Scenario: Long summary
- **WHEN** `spec.summary` has 301 characters
- **THEN** it gets an error on `spec.summary`

### Requirement: Process source
`spec.source` SHALL be a skill reference (`skill:`, `playbook:` or `agent:` and a name), checked as a line stop of a skill item is, or a URL that passes the URL rule of "Home settings". Anything else SHALL be an error on `spec.source`.

#### Scenario: Link source
- **WHEN** `spec.source` is `https://wiki.example.com/handbook/change`
- **THEN** it has no problem

#### Scenario: Skill source without a skill set
- **WHEN** `spec.source` is `skill:change-flow` and no skill folders are read
- **THEN** it gets the warning `Skill item not checked: no skill folders are read`

#### Scenario: Neither
- **WHEN** `spec.source` is `the handbook`
- **THEN** it gets an error on `spec.source`

### Requirement: Process steps
`spec.steps` SHALL be a list of 2 to 12 steps, each with `name` (1 to 40 characters, not blank, no control character, unique in the process ignoring case), optional `gate` and optional `uses`. A `gate` SHALL have `role` (1 to 60 characters, not blank, no control character) and `decides`, one of `merge`, `release` or `production`. Any other field of a step or gate SHALL be an error on its path.

#### Scenario: Step with a gate
- **WHEN** a step has `gate: {role: group:loomwork, decides: merge}`
- **THEN** it has no problem

#### Scenario: One step
- **WHEN** `spec.steps` has one step
- **THEN** it gets an error on `spec.steps`

#### Scenario: Thirteen steps
- **WHEN** `spec.steps` has 13 steps
- **THEN** it gets an error on `spec.steps`

#### Scenario: Same step name twice
- **WHEN** two steps are named `Review` and `review`
- **THEN** the later one gets an error on its `name`

#### Scenario: Step name past the limits
- **WHEN** one step's name has 41 characters, another's is three spaces, and another's holds U+001B
- **THEN** each gets an error on its `name`

#### Scenario: Long role
- **WHEN** a gate's `role` has 61 characters
- **THEN** it gets an error on that `role`

#### Scenario: Gate that decides something else
- **WHEN** a gate has `decides: deploy`
- **THEN** it gets an error on that `decides`

#### Scenario: Branches
- **WHEN** a step has `next: [build, review]`
- **THEN** it gets an error on `next`

### Requirement: What a step uses
A step's `uses` SHALL be a list of at most 10 distinct references: `component:<name>`, which SHALL match a component, or a skill item, checked as a line stop of a skill item is. Another kind SHALL be an error on that entry.

#### Scenario: Component and skill
- **WHEN** a step uses `component:github` and `agent:reviewer`, both in the catalogue and the skill set
- **THEN** there is no problem

#### Scenario: Component that does not exist
- **WHEN** a step uses `component:ghost`
- **THEN** it gets an error on that entry

#### Scenario: Eleven uses and a repeat
- **WHEN** one step uses 11 distinct references and another uses `component:github` twice
- **THEN** the first gets an error on its `uses`, and the repeated entry an error on itself

#### Scenario: Licence in uses
- **WHEN** a step uses `resource:licence-editor`
- **THEN** it gets an error on that entry saying a step uses components and skill items

### Requirement: Processes annotation
A `Component` or a `System` MAY name the processes it follows in `stackledger/processes`, a comma list of process names, each kept once ignoring ASCII case. A name that matches no valid process, an empty name or a repeated one SHALL get a warning on the annotation, and is not followed twice. On a `Resource` it is not read and gets no warning.

#### Scenario: Product follows a process
- **WHEN** the system `loomwork-cli` has `stackledger/processes: Deliver-Change` and the valid process `deliver-change` exists
- **THEN** there is no problem and `loomwork-cli` follows `deliver-change`

#### Scenario: Component follows a process
- **WHEN** the component `forge` has `stackledger/processes: deliver-change, deliver-change` and that process is valid
- **THEN** it gets a warning on the repeated name and follows `deliver-change` once

#### Scenario: Process that does not exist
- **WHEN** a component has `stackledger/processes: ghost`
- **THEN** it gets a warning naming `ghost`, no error, and follows no process

### Requirement: Processes are scanned
A process SHALL pass the secret scan as every checked document does: a secret-looking value in any of its fields gets that scan's error.

#### Scenario: Card number in a step
- **WHEN** a step's name holds a card number that passes the Luhn check
- **THEN** it gets the secret scan's error on that `name`
