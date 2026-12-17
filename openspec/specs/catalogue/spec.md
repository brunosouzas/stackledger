# catalogue Specification

## Purpose
Defines the catalogue stackledger reads: the YAML documents in one folder that describe software items, licences, journeys and the map layout, and the rules that make a catalogue valid.

## Requirements

### Requirement: Problem severity
Every rule in this spec that a catalogue breaks SHALL produce one problem with severity `error`, unless the rule says `warning`. A problem SHALL name the file, the position and the field it is about, as the `validate-command` spec defines.

#### Scenario: Unmarked rule is an error
- **WHEN** a line's `spec.code` is `ABCD`, four characters, and no rule calls that a warning
- **THEN** the problem has severity `error`

### Requirement: Document order
Documents SHALL be ordered by file path, relative to the folder and compared by Unicode code point, then by their place in the file. "Earlier", "later" and "first" in this spec refer to this order; entries of one mapping or list keep their order in the file.

#### Scenario: Case in paths
- **WHEN** `B.yaml` and `a.yaml` both define a `Component` named `x`
- **THEN** the one in `a.yaml` is the later one and gets the duplicate error, because `B` sorts before `a`

#### Scenario: Two documents in one file
- **WHEN** `a.yaml` holds two `MapLayout` documents
- **THEN** the second document in the file is the later one

### Requirement: Catalogue files
The catalogue SHALL be every regular file ending in `.yaml` or `.yml` under the given folder, searched recursively, skipping the folders "Skipped folders" names and files named exactly `stackledger-skills.yaml` (skills map files, read by `skill-source`). A file MAY hold several YAML documents separated by `---`; each document is read on its own. A document that is empty or holds only comments SHALL be skipped without a problem.

#### Scenario: Nested and multi-document files
- **WHEN** the folder holds `a.yaml` with two documents and a trailing `---`, and `team/b.yml` with one document
- **THEN** three documents are read and there is no problem about the trailing `---`

#### Scenario: Skipped folders and other files
- **WHEN** the folder holds `.git/x.yaml`, `node_modules/y.yaml` and `notes.md`
- **THEN** none of them is read

#### Scenario: Skills map file in the catalogue folder
- **WHEN** the catalogue folder holds `skills/stackledger-skills.yaml` with a `MapLayout` and a `Line` whose stops are `skill:writer` and `skill:editor`, and `map-layout.yaml` with the software `MapLayout`
- **THEN** the catalogue has no problem about those documents and the software map uses the positions of `map-layout.yaml`

### Requirement: Links are not followed
A symbolic link, to a file or a folder, inside or outside the catalogue folder, broken or not, SHALL NOT be followed and SHALL get a warning.

#### Scenario: Link that leaves the folder
- **WHEN** `outside.yaml` is a symbolic link to a file outside the folder
- **THEN** the file is not read and gets a warning

#### Scenario: Link to a folder inside
- **WHEN** `again` is a symbolic link to the catalogue folder itself
- **THEN** it gets one warning, nothing is read twice and the command finishes

### Requirement: Unreadable and oversized files
A file larger than 1 MiB SHALL get an error and not be read. A file or subfolder that cannot be read SHALL get an error. In both cases the other files SHALL still be read and checked.

#### Scenario: Oversized file
- **WHEN** a `.yaml` file is 1 MiB plus one byte
- **THEN** the file gets an error saying it exceeds 1 MiB and its contents are not read

#### Scenario: Unreadable file
- **WHEN** `locked.yaml` has no read permission and `ok.yaml` is valid
- **THEN** `locked.yaml` gets an error and `ok.yaml` is checked

### Requirement: Malformed YAML
A file with a YAML syntax error or a duplicate key SHALL get an error at the position the parser reports, and none of its documents SHALL be checked. A document that is not a mapping SHALL get an error. Other files SHALL still be checked.

#### Scenario: Broken file among good ones
- **WHEN** `bad.yaml` has an unclosed quote on line 4 and `good.yaml` is valid
- **THEN** `bad.yaml` gets an error at line 4 and the documents of `good.yaml` are checked

#### Scenario: Duplicate key
- **WHEN** a document has the key `metadata` twice
- **THEN** the file gets an error and none of its documents is checked

#### Scenario: Document that is a list
- **WHEN** a document is a YAML list
- **THEN** that document gets an error

### Requirement: Order of document checks
Each document SHALL be checked in this order, and SHALL stop at the first step that reports an error or says stop: `kind` present; ignored kind (stop); `apiVersion` and `kind` pair; name; non-licence `Resource` (stop); fields of its kind; secret scan. Cross-document rules run last and use only documents that passed the name step and are not later duplicates.

#### Scenario: Ignored kind without a name
- **WHEN** an `API` document has no `metadata.name`
- **THEN** it is counted as ignored and there is no problem

#### Scenario: System without a name
- **WHEN** a `System` document has no `metadata.name`
- **THEN** it gets an error on `metadata.name` and is not counted as ignored

#### Scenario: Unsupported pair without a name
- **WHEN** a document has `apiVersion: example.com/v1`, `kind: Component` and no `metadata.name`
- **THEN** it gets one error, about the pair, and none about the name

#### Scenario: Nothing but a name
- **WHEN** a document has `metadata.name` and neither `apiVersion` nor `kind`
- **THEN** it gets exactly one error, on `kind`

#### Scenario: Invalid name stops the checks
- **WHEN** a component has the name `café` and no `spec.owner`
- **THEN** it gets one error, on `metadata.name`, and none on `spec.owner`

### Requirement: Document identity
Every checked document SHALL have `apiVersion`, `kind` and `metadata.name`. A name SHALL be 1 to 63 ASCII letters, digits, `-`, `_` and `.`, starting and ending with a letter or digit. `kind` is matched exactly, with its case.

#### Scenario: Missing kind
- **WHEN** a document has `apiVersion` and `metadata.name` but no `kind`
- **THEN** it gets an error naming the missing field `kind`

### Requirement: Duplicate names
Two documents of the same kind SHALL NOT share a name, ignoring case. The later one SHALL get an error naming the earlier one's file, and SHALL NOT be used by any cross-document rule; the earlier one stays in use.

#### Scenario: Duplicate name across files
- **WHEN** `a.yaml` and `b.yaml` both define a `Component` named `slack`, one written `Slack`
- **THEN** the one in `b.yaml` gets an error naming `a.yaml`

#### Scenario: References use the earlier duplicate
- **WHEN** two components are named `slack` and a line stops at `component:slack`
- **THEN** the stop matches the earlier component and gets no error

#### Scenario: Name too long
- **WHEN** a name has 64 characters
- **THEN** it gets an error on `metadata.name`

#### Scenario: Name with an accent
- **WHEN** a name is `café`
- **THEN** it gets an error on `metadata.name`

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

### Requirement: Ignored Backstage kinds
A document whose `kind` is `API`, `Group`, `User`, `Location` or `Template` SHALL be counted as ignored, whatever its `apiVersion`, and SHALL NOT be checked further, secret scan included.

#### Scenario: Backstage catalogue with extra kinds
- **WHEN** the folder holds one `Component`, one `API`, and one `User` whose `spec.profile.email` is an e-mail address
- **THEN** one component is checked, two documents are counted as ignored, and there is no problem

#### Scenario: System is no longer ignored
- **WHEN** the folder holds a `System` with no `spec.owner`
- **THEN** it is not counted as ignored and gets an error on `spec.owner`

### Requirement: Resources that are not licences
A `Resource` SHALL have `spec.type`. A `Resource` whose `spec.type` is not exactly `licence` SHALL be counted as ignored after the identity check, and it can still be the target of a reference. When `spec.type` is `license` or `Licence` in any case, it SHALL also get a warning that it is not read as a licence.

#### Scenario: Database resource
- **WHEN** a `Resource` has `spec.type: database`
- **THEN** it is counted as ignored and there is no problem

#### Scenario: US spelling
- **WHEN** a `Resource` has `spec.type: license`
- **THEN** it is counted as ignored and gets a warning on `spec.type`

#### Scenario: Resource without type
- **WHEN** a `Resource` has no `spec.type`
- **THEN** it gets an error on `spec.type`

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

### Requirement: Namespaces
A document whose `metadata.namespace` is set and is not `default` SHALL get a warning that namespaces are not supported, and SHALL be treated as if it were in `default`.

#### Scenario: Team namespace
- **WHEN** a component has `metadata.namespace: payments`
- **THEN** it gets a warning and is checked as any other component

### Requirement: Component fields
A `Component` SHALL have `spec.type`, `spec.lifecycle` and `spec.owner` as non-empty strings. It MAY have `metadata.title`, `metadata.description`, `metadata.labels`, `metadata.annotations`, `metadata.tags` and `spec.dependsOn` (a list of references). Values of `spec.type` and `spec.lifecycle` are free text, as in Backstage.

#### Scenario: Component without owner
- **WHEN** a `Component` has no `spec.owner`
- **THEN** it gets an error on `spec.owner`

#### Scenario: Minimal valid component
- **WHEN** a document has only `apiVersion: backstage.io/v1alpha1`, `kind: Component`, `metadata.name`, `spec.type: tool`, `spec.lifecycle: active` and `spec.owner: user:alex`
- **THEN** it has no problem

### Requirement: Metadata types
When present, `metadata.title` and `metadata.description` SHALL be non-empty strings, `metadata.labels` and `metadata.annotations` mappings from string keys to string values, and `metadata.tags` a list of strings. A licence's `spec.owner` SHALL be a non-empty string.

#### Scenario: Labels that are a number
- **WHEN** a component has `metadata.labels: 42`
- **THEN** it gets an error on `metadata.labels`

#### Scenario: Owner that is a list
- **WHEN** a licence has `spec.owner: []`
- **THEN** it gets an error on `spec.owner`

### Requirement: Entity reference syntax
An entity reference SHALL be written `<kind>:<name>` or `<kind>:<namespace>/<name>`, with the kind in any case. It matches a document of that kind whose name is equal, ignoring case. A reference without a kind SHALL be an error in `spec.dependsOn`, `spec.stops` and the keys of `spec.stations`. In stops and station keys, a namespace other than `default` SHALL be an error.

#### Scenario: Reference without kind
- **WHEN** a component lists `caddy` in `spec.dependsOn`
- **THEN** it gets an error saying the reference needs a kind

#### Scenario: Case and default namespace
- **WHEN** a component lists `Component:default/Caddy` and a component named `caddy` exists
- **THEN** there is no problem

#### Scenario: Stop in another namespace
- **WHEN** a line stop is `component:payments/caddy`
- **THEN** it gets an error on that stop

#### Scenario: Dependency in another namespace
- **WHEN** a component lists `component:payments/caddy` in `spec.dependsOn`
- **THEN** it gets a warning that the reference is not checked, and no error

### Requirement: Dependency targets
In `spec.dependsOn`, a reference to kind `component` or `resource` SHALL match a document that passed the name step, ignored non-licence resources included. A reference to any other kind, or to a namespace other than `default`, SHALL get a warning that it is not checked.

#### Scenario: Dangling dependency
- **WHEN** a component lists `component:caddy` in `spec.dependsOn` and no component `caddy` exists
- **THEN** it gets an error on `spec.dependsOn[0]`

#### Scenario: Dependency on a database
- **WHEN** a component lists `resource:orders-db` and `orders-db` is a `Resource` with `spec.type: database`
- **THEN** there is no problem

#### Scenario: Reference to an unchecked kind
- **WHEN** a component lists `system:payments` in `spec.dependsOn`
- **THEN** it gets a warning and no error

### Requirement: Licence fields
A licence SHALL have `spec.owner` and a `spec.licence` object with `vendor` (non-empty string), `status`, `cycle`, `cost`, `currency` and `renewsOn`. It MAY have `seats` (an integer of 1 or more), `paidBy`, `vaultItem` and `note` (non-empty strings). A component uses a licence by listing `resource:<name>` in `spec.dependsOn`.

#### Scenario: Licence without vendor
- **WHEN** a licence has no `spec.licence.vendor`
- **THEN** it gets an error on `spec.licence.vendor`

#### Scenario: Zero seats
- **WHEN** a licence has `seats: 0`
- **THEN** it gets an error on `spec.licence.seats`

#### Scenario: Fractional seats
- **WHEN** a licence has `seats: 2.5`
- **THEN** it gets an error on `spec.licence.seats`

### Requirement: Licence status and cycle
`status` SHALL be `active`, `to-confirm`, `to-buy`, `cancelled` or `expired`. `cycle` SHALL be `monthly`, `yearly`, `one-off`, `none` or `unknown`. Both are matched exactly, with their case.

#### Scenario: Unknown status
- **WHEN** `status` is `retired`
- **THEN** it gets an error on `spec.licence.status` listing the allowed values

### Requirement: Licence cost, currency and date
`cost` SHALL be a number of zero or more, or `unknown`. `currency` SHALL be three capital ASCII letters, or `unknown`. `renewsOn` SHALL be a real calendar date written `YYYY-MM-DD`, or `not-applicable`, or `unknown`.

#### Scenario: Impossible date
- **WHEN** `renewsOn` is `2027-02-30`
- **THEN** it gets an error on `spec.licence.renewsOn`

#### Scenario: Negative cost
- **WHEN** `cost` is `-5`
- **THEN** it gets an error on `spec.licence.cost`

#### Scenario: Lower-case currency
- **WHEN** `currency` is `gbp`
- **THEN** it gets an error on `spec.licence.currency`

#### Scenario: Unknown values are valid
- **WHEN** `cost`, `currency` and `renewsOn` are all `unknown`
- **THEN** the licence has no problem

### Requirement: Line fields
A `Line` SHALL have `spec.color` as `#` and six hexadecimal digits in any case, and `spec.stops`, a list of at least two references. It MAY have `metadata.title` and `spec.code`, one to three ASCII letters or digits, unique among lines ignoring case.

#### Scenario: Line with one stop
- **WHEN** a line has one stop
- **THEN** it gets an error on `spec.stops`

#### Scenario: Short colour
- **WHEN** `spec.color` is `#f00`
- **THEN** it gets an error on `spec.color`

#### Scenario: Shared code
- **WHEN** two lines have `spec.code` `1`
- **THEN** the later one gets an error naming the earlier one

### Requirement: Line stops
Each stop SHALL be a reference of kind `component` that matches a component, or `skill:<name>`, `playbook:<name>` or `agent:<name>` naming an item of the skill set, and SHALL appear at most once in its line. Two lines with the same colour, ignoring case, SHALL get a warning on the later one.

#### Scenario: Stop visited twice
- **WHEN** a line's stops are `component:a`, `component:b`, `component:a`
- **THEN** it gets an error on `spec.stops[2]`

#### Scenario: Stop that is a licence
- **WHEN** a stop is `resource:licence-slack`
- **THEN** it gets an error saying stops must be components or skill items

#### Scenario: Missing stop
- **WHEN** a stop is `component:ghost` and no such component exists
- **THEN** it gets an error on that stop

#### Scenario: Shared colour
- **WHEN** two lines have the colours `#FF0000` and `#ff0000`
- **THEN** the later one gets a warning on `spec.color`

#### Scenario: Skill stop
- **WHEN** a line's stops are `component:editor` and `skill:writer`
- **THEN** the stop `skill:writer` is not read as a component and has no error of kind

#### Scenario: Unknown kind of stop
- **WHEN** a stop is `team:core`
- **THEN** it gets an error saying stops must be components or skill items

### Requirement: Map layout
A catalogue SHALL have at most one `MapLayout` without `spec.lines`, the software map; only the earliest is used. Its `spec.stations` maps references to a position `[column, row]` of two integers of zero or more. Each reference SHALL match a component, and two references SHALL NOT share a position.

#### Scenario: Second layout
- **WHEN** two `MapLayout` documents without `spec.lines` exist
- **THEN** the later one gets an error and its stations are not used

#### Scenario: Named layouts are not counted
- **WHEN** one `MapLayout` without `spec.lines` and two with `spec.lines` exist
- **THEN** no layout gets this error

#### Scenario: Two stations in one cell
- **WHEN** `component:a` and then `component:b` are both at `[3, 2]`
- **THEN** `component:b` gets an error naming `component:a`

#### Scenario: Fractional position
- **WHEN** a position is `[2.5, 1]`
- **THEN** it gets an error on that station

#### Scenario: Station for a missing component
- **WHEN** `spec.stations` has `component:ghost` and no such component exists
- **THEN** it gets an error on that station

#### Scenario: Skill station on the software map
- **WHEN** the software layout has the station `skill:writer`
- **THEN** it gets an error saying a skill station belongs on a named map

### Requirement: Positions and lines agree
A component that is a stop of a line and has no position SHALL get one warning, at its first stop in document order, saying the map will place it. A component with a position that is a stop of no line SHALL get one warning, at its station entry, saying the map will not show it.

#### Scenario: Stop without position
- **WHEN** `component:a` is a stop of two lines and the layout has no position for it
- **THEN** there is one warning, on the first of those stops, and no error

#### Scenario: No layout at all
- **WHEN** the catalogue has lines and no `MapLayout`
- **THEN** each component that is a stop gets one warning, and there is no error

### Requirement: Zones
A `MapLayout` MAY declare `spec.zones`, a list of zones each with `name` (unique, ignoring case), `title` (non-empty) and `color` (as for lines). A component of the software map joins a zone with the label `stackledger/zone: <zone name>`, which SHALL name a declared zone of the software layout, compared ignoring case. A zone of a named map MAY list `members`, references of its stations, instead.

#### Scenario: Zone name in another case
- **WHEN** a component has the label `stackledger/zone: Finance` and the zone `finance` is declared
- **THEN** there is no problem

#### Scenario: Undeclared zone
- **WHEN** a component has the label `stackledger/zone: finance` and no zone `finance` is declared
- **THEN** it gets an error on that label

#### Scenario: Zone declared only on a named map
- **WHEN** a component has the label `stackledger/zone: tools` and only a named map declares the zone `tools`
- **THEN** it gets an error on that label

#### Scenario: Duplicate zone
- **WHEN** two zones are named `finance` and `Finance`
- **THEN** the later one gets an error

#### Scenario: Members on the software map
- **WHEN** the software layout declares a zone with `members`
- **THEN** it gets an error on `members` saying only a named map lists members

### Requirement: No secret keys
In checked documents, a key at any depth whose name, or the part after its last `/`, is `password`, `secret`, `token`, `apikey` or `privatekey`, ignoring case, `-` and `_`, SHALL be an error. The message SHALL NOT repeat the value.

#### Scenario: Token key in an annotation
- **WHEN** a component has the annotation `deploy/Token: abc`
- **THEN** it gets an error on that annotation and the message does not contain `abc`

### Requirement: No secret values
In checked documents, a value whose text holds `-----BEGIN`, then `PRIVATE KEY-----` on the same line, SHALL be an error. So SHALL 13 to 19 digits, single spaces or hyphens allowed between them and no digit right before or after, that pass the Luhn check, whether quoted or not. The message SHALL NOT repeat the value.

#### Scenario: Card number in a note
- **WHEN** a licence note contains `4111 1111 1111 1111`
- **THEN** it gets an error on `spec.licence.note` and the message does not contain the number

#### Scenario: Unquoted card number
- **WHEN** a licence note is the unquoted number `4111111111111111`
- **THEN** it gets an error on `spec.licence.note`

#### Scenario: Private key
- **WHEN** a description contains `-----BEGIN OPENSSH PRIVATE KEY-----`
- **THEN** it gets an error on `metadata.description`

#### Scenario: Ordinary long number
- **WHEN** a note contains `1234567890123`, which fails the Luhn check
- **THEN** there is no problem

### Requirement: E-mail addresses
In checked documents, a value that contains an e-mail address SHALL get a warning. The message SHALL NOT repeat the address. An address needs a domain whose last label is two or more letters, so a versioned Homebrew name such as `python@3.12` is not one.

#### Scenario: E-mail address
- **WHEN** a description contains `alex@example.com`
- **THEN** it gets a warning and no error

#### Scenario: Versioned formula is not an address
- **WHEN** a component has `stackledger/brew: python@3.12, node@22, openssl@3`
- **THEN** it has no problem

### Requirement: Settings
A `Settings` document SHALL have `metadata.name` and MAY have `metadata.namespace` and `metadata.title`. It SHALL have `spec`, a mapping, possibly empty. `spec.views.staff.hide` MAY be a list of licence field names without repeats, each one of `vendor`, `status`, `cycle`, `cost`, `currency`, `renewsOn`, `seats`, `paidBy`, `vaultItem` and `note`. It MAY have `spec.site`, `spec.skills` and `spec.map`, each with its own requirement. By convention it is in `stackledger.yaml`; any file name works.

#### Scenario: Staff hide list
- **WHEN** a `Settings` document has `spec.views.staff.hide: [cost, renewsOn]`
- **THEN** it has no error and one warning on `spec.views.staff.hide`, and the build reports the warning

#### Scenario: Unknown field name in the hide list
- **WHEN** `spec.views.staff.hide` lists `price`
- **THEN** it gets an error on `spec.views.staff.hide[0]` listing the allowed names

#### Scenario: Repeated field name
- **WHEN** `spec.views.staff.hide` is `[cost, cost]`
- **THEN** the second `cost` gets an error

### Requirement: One settings document
A catalogue SHALL have at most one `Settings` document; only the earliest in document order is used. A later one with a different name SHALL get an error naming the earlier one's file; a later one with the same name gets only the duplicate-name error.

#### Scenario: Second settings document
- **WHEN** `a.yaml` holds a `Settings` named `settings` and `b.yaml` one named `company`
- **THEN** the one in `b.yaml` gets one error naming `a.yaml`, and the one in `a.yaml` is used

#### Scenario: Two settings with the same name
- **WHEN** `a.yaml` and `b.yaml` both hold a `Settings` named `settings`
- **THEN** the one in `b.yaml` gets exactly one error, the duplicate-name error

### Requirement: Site settings
`spec.site` MAY have `title`, a non-empty string of at most 60 characters; `colors`, a mapping whose keys are among `primary`, `accent`, `body` and `text`, each `#` followed by six hexadecimal digits in either case; and `home` ("Home settings"). Any other field under `spec.site` SHALL be an error.

#### Scenario: Title and accent
- **WHEN** a `Settings` document has `spec.site.title: Northwind software` and `spec.site.colors.accent: "#e4002b"`
- **THEN** it has no problem

#### Scenario: Title too long
- **WHEN** `spec.site.title` has 61 characters
- **THEN** it gets an error on `spec.site.title`

#### Scenario: Colour name
- **WHEN** `spec.site.colors.primary` is `red`
- **THEN** it gets an error on `spec.site.colors.primary`

#### Scenario: Logo not supported
- **WHEN** `spec.site` has `logo`
- **THEN** it gets an error on `spec.site.logo`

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

### Requirement: Journeys annotation
The annotation `stackledger/journeys` is not a discovery source: its identifiers are journey names, compared ignoring ASCII case. A name written twice in one list SHALL get a warning on the annotation, and no other component's list is consulted. Only components are read.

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

### Requirement: Annotation keys in problems
A field path that holds an annotation key SHALL write characters U+0000 to U+001F and U+007F to U+009F as `\u` escapes, in text and JSON output, so a hostile key cannot inject lines or terminal escapes.

#### Scenario: Hostile annotation key
- **WHEN** a component has an annotation whose key is `stackledger/brew` followed by U+009B and `2J`
- **THEN** its warning's field path holds `\u009b` in text output and in JSON output, and neither output holds the raw character

### Requirement: One component per identifier
An identifier that an earlier component (in document order) already lists for the same source SHALL get a warning on the later component's annotation naming the earlier component. Identifiers are compared as `stackledger drift` compares them. Annotations on documents other than components are not read for discovery.

#### Scenario: Identifier claimed twice
- **WHEN** components `editor` and `editor-beta` both have `stackledger/cask: northwind-editor`
- **THEN** `editor-beta` gets a warning naming `component:editor`

#### Scenario: Same identifier for two sources
- **WHEN** one component has `stackledger/brew: forge` and another has `stackledger/npm: forge`
- **THEN** neither gets a warning

### Requirement: Skills settings
`spec.skills` MAY have `folders`: a list of 1 to 20 paths without repeats, where `stackledger build` reads a skill set, each a non-empty string relative to the catalogue folder: not starting with `/`, `\` or `~`, and not starting with a letter and `:`. `..` is allowed. It MAY also have `map`: one path, relative in the same way, whose last part is exactly `stackledger-skills.yaml`. Any other field under `spec.skills` SHALL be an error.

#### Scenario: Two skills folders
- **WHEN** a `Settings` document has `spec.skills.folders: [../kit, ../openspec]`
- **THEN** it has no problem

#### Scenario: Absolute path
- **WHEN** `spec.skills.folders` is `[/home/northwind/kit]`
- **THEN** it gets an error on `spec.skills.folders[0]` saying the path must be relative to the catalogue folder

#### Scenario: Home folder shortcut
- **WHEN** `spec.skills.folders` is `[~/kit]`
- **THEN** it gets an error on `spec.skills.folders[0]`

#### Scenario: Drive letter
- **WHEN** `spec.skills.folders` is `["C:kit"]`
- **THEN** it gets an error on `spec.skills.folders[0]`

#### Scenario: Empty list
- **WHEN** `spec.skills.folders` is `[]`
- **THEN** it gets an error on `spec.skills.folders`

#### Scenario: Too many folders
- **WHEN** `spec.skills.folders` lists 21 different paths
- **THEN** it gets an error on `spec.skills.folders`

#### Scenario: Repeated folder
- **WHEN** `spec.skills.folders` is `[../kit, ../kit]`
- **THEN** the second entry gets an error

#### Scenario: Unknown skills field
- **WHEN** `spec.skills` has `folder`
- **THEN** it gets an error on `spec.skills.folder`

#### Scenario: Map file path
- **WHEN** `spec.skills.map` is `journeys/stackledger-skills.yaml`
- **THEN** it has no problem

#### Scenario: Map file with another name
- **WHEN** `spec.skills.map` is `journeys/lines.yaml`, or `/home/northwind/stackledger-skills.yaml`
- **THEN** it gets an error on `spec.skills.map`

### Requirement: Skipped folders
The catalogue walk SHALL skip, without a problem and before checking that it can be read, every folder below the given folder whose name starts with `.` or is `node_modules`; this comes before "Unreadable and oversized files". The given folder is read whatever its name. Files whose name starts with `.` are read as any other file. A symbolic link is checked before its name: a link named with a leading `.` still gets the warning of "Links are not followed".

#### Scenario: Pipeline folder in a catalogue repository
- **WHEN** the folder holds `.github/workflows/stackledger.yml` (a workflow, with no `kind`), `team/.config/z.yaml` and a valid `a.yaml`
- **THEN** only `a.yaml` is read, the file count is 1 and there is no problem

#### Scenario: Hidden file and hidden given folder
- **WHEN** the given folder is named `.catalogue` and holds `.extra.yaml` with a valid `Component`
- **THEN** that component is read

#### Scenario: Unreadable hidden folder
- **WHEN** the folder holds `.private/` that cannot be read
- **THEN** there is no "Folder cannot be read" problem for it

#### Scenario: Hidden link
- **WHEN** the folder holds a symbolic link named `.shared` to a folder of catalogue files
- **THEN** the link is not followed and gets the link warning, as any other link

### Requirement: Home settings
`spec.site.home` MAY have `text`, a non-empty string of at most 200 characters, and `links`, a list of 1 to 20 mappings, each with `title` (non-empty, at most 60 characters), `url` (at most 2,048 characters; an `https:` or `http:` WHATWG URL with a host, no user name or password, and no space, control character, `<`, `>`, quote or backtick), optionally `description` (non-empty, at most 200 characters) and `icon`. Any other field under `spec.site.home` or in a link SHALL be an error on its path.

#### Scenario: Home text and links
- **WHEN** `spec.site.home` has `text: Northwind tools` and `links` with `{ title: Articles, url: "https://example.org/articles/", description: What we write }`
- **THEN** it has no problem

#### Scenario: Script URL
- **WHEN** a link's `url` is `javascript:alert(1)`, and in a second document `data:text/html,x`
- **THEN** each gets an error on `spec.site.home.links[0].url`

#### Scenario: Bad link
- **WHEN** `links[0]` has no `url`, `links[1]` has `url: "https://user:secret@example.org/"`, `links[2]` has `url: "https://"`, and `links[3]` has `target: _blank`
- **THEN** there are errors on `spec.site.home.links[0].url`, `spec.site.home.links[1].url`, `spec.site.home.links[2].url` and `spec.site.home.links[3].target`

#### Scenario: Too many links
- **WHEN** `spec.site.home.links` lists 21 links
- **THEN** it gets an error on `spec.site.home.links`

#### Scenario: Unknown home field
- **WHEN** `spec.site.home` has `image`
- **THEN** it gets an error on `spec.site.home.image`

### Requirement: Home link icon setting
A home link's `icon` SHALL be one of `github`, `website`, `linkedin`, `email`, `stackledger` and `brunosouzas`, the link icon names of `@brunosouzas/signwright`; any other value SHALL be an error on its path. A link MAY have both `icon` and `description`, with no problem: the description is not shown (catalogue-site, Home link icons).

#### Scenario: Link icon
- **WHEN** `links[0]` has `icon: github`, `links[1]` has `icon: website`, `links[2]` has `icon: stackledger` and `links[3]` has `icon: brunosouzas`
- **THEN** it has no problem

#### Scenario: Description beside an icon
- **WHEN** `links[0]` has `icon: github` and `description: Our code`
- **THEN** it has no problem, neither error nor warning

#### Scenario: Unknown link icon
- **WHEN** `links[0]` has `icon: twitter`, in a second document `icon: GitHub`, in a third `icon: "../favicon"`, in a fourth `icon: Stackledger`, and in a fifth `icon: BrunoSouzas`
- **THEN** each gets an error on `spec.site.home.links[0].icon`

#### Scenario: Icon names match the design system
- **WHEN** the allowed `icon` values are compared with the design system's link icon names
- **THEN** they are the same six names

### Requirement: Map settings
`spec.map` MAY have `backdrop`, one of `neutral` and `london`; without it the backdrop is `neutral`. Any other value, and any other field under `spec.map`, SHALL be an error. When the `Settings` in use has an error, `stackledger map` without `--backdrop` draws with `neutral`, and so does `stackledger build` whenever it goes on building (build-command "Skills settings with problems" still stops it first); a `--backdrop` option still wins ("Command" of map-command).

#### Scenario: Invalid backdrop falls back to neutral
- **WHEN** the catalogue's `Settings` has `spec.map.backdrop: paris` and no `spec.skills`, and `stackledger map` runs without `--backdrop`, and `stackledger build` runs on the same catalogue
- **THEN** the map SVG and the site's map SVGs have no backdrop group

#### Scenario: Option wins over invalid settings
- **WHEN** the catalogue's `Settings` has `spec.map.backdrop: paris` and `stackledger map` runs with `--backdrop london`
- **THEN** the SVG has the `london` backdrop layer

#### Scenario: London backdrop
- **WHEN** a `Settings` document has `spec.map.backdrop: london`
- **THEN** it has no problem

#### Scenario: Unknown backdrop
- **WHEN** a `Settings` document has `spec.map.backdrop: paris`
- **THEN** it gets an error on `spec.map.backdrop` listing `neutral` and `london`

#### Scenario: Typo under map
- **WHEN** a `Settings` document has `spec.map.background: london`
- **THEN** it gets an error on `spec.map.background`

### Requirement: Deprecated site settings
`spec.sites` is deprecated and has no effect: `stackledger build` writes one site whatever it holds. A valid `spec.sites` (a list of `full` and `staff` without repeats that includes `full`) SHALL get a warning on `spec.sites` saying it is ignored because the build writes one site at the root. An invalid one (a value other than `full` or `staff`, a repeated value, a list without `full`, or a value that is not a list) SHALL be an error with the file, line and field, as before.

#### Scenario: Personal list
- **WHEN** a `Settings` document has `spec.sites: [full]`
- **THEN** it has no error and one warning on `spec.sites`, and the build writes the one site

#### Scenario: Corporate list
- **WHEN** a `Settings` document has `spec.sites: [full, staff]` or `[staff, full]`
- **THEN** it has no error and one warning on `spec.sites`, and the build writes the one site, with no `staff` folder

#### Scenario: No sites setting
- **WHEN** the catalogue has no `Settings` document, or one without `spec.sites`
- **THEN** there is no warning about sites

#### Scenario: Staff site alone
- **WHEN** `stackledger.yaml` has `spec.sites: [staff]` on line 6, or an empty list
- **THEN** it gets an error at `stackledger.yaml` line 6 on `spec.sites` saying `full` is required

#### Scenario: Unknown site
- **WHEN** `spec.sites` lists `full` and, on line 8, `finance`
- **THEN** it gets an error at line 8 on `spec.sites[1]` listing `full` and `staff`

#### Scenario: Repeated site
- **WHEN** `spec.sites` is `[full, full]`
- **THEN** the second `full` gets exactly one error

### Requirement: Deprecated staff hide list
A valid `spec.views.staff.hide` SHALL get a warning on it saying the site shows every licence field, so a catalogue that hid fields from a staff site learns they are no longer hidden. The list is still read by the deprecated staff view of `stackledger mcp` and `stackledger map`.

#### Scenario: Hide list warning
- **WHEN** a `Settings` document has `spec.views.staff.hide: [cost]`
- **THEN** it has one warning on `spec.views.staff.hide` and the built site shows the cost

#### Scenario: Invalid hide list
- **WHEN** `spec.views.staff.hide` lists `price`
- **THEN** it gets the error on `spec.views.staff.hide[0]`, not the warning

### Requirement: Named maps
A `MapLayout` with `spec.lines`, a list of one to 50 distinct names of `Line` documents, SHALL be a named map: `metadata.name` its name, `metadata.title` its optional title, `spec.stations` and `spec.zones` its own. A station SHALL be a component or a skill item. A zone member SHALL name a station of the map. A line listed by a named map SHALL be drawn on named maps only.

#### Scenario: Named map
- **WHEN** a `MapLayout` named `family` has `spec.lines: [tools]` and the line `tools` exists
- **THEN** it has no problem and the line `tools` is not a line of the software map

#### Scenario: Line that does not exist
- **WHEN** `spec.lines` has `ghost` and no `Line` has that name
- **THEN** it gets an error on that entry

#### Scenario: Line listed twice
- **WHEN** `spec.lines` has `tools` and `Tools`
- **THEN** the later entry gets an error

#### Scenario: Empty list
- **WHEN** `spec.lines` is empty
- **THEN** it gets an error on `spec.lines`

#### Scenario: Same line on two maps
- **WHEN** two named maps list the line `tools`
- **THEN** there is no problem and both draw it

#### Scenario: Stop without position
- **WHEN** a line of a named map has a stop that is not a station of that map
- **THEN** it gets one warning at that stop, saying the map will place it

#### Scenario: Position without stop
- **WHEN** a station of a named map is a stop of none of its lines
- **THEN** it gets one warning at the station entry

#### Scenario: Member that is not a station
- **WHEN** a zone lists `component:ghost` and the map has no such station
- **THEN** it gets an error on that member

#### Scenario: Skill stop on a line no named map lists
- **WHEN** a line has the stop `skill:writer` and no named map lists the line
- **THEN** it gets a warning on that stop saying no map draws it

#### Scenario: Map name in a page path
- **WHEN** a named map is named `family map`
- **THEN** it gets an error on `metadata.name` (the catalogue name rule)

### Requirement: Domain and System fields
A `Domain` and a `System` SHALL have `spec.owner` as a non-empty string, and MAY have `metadata.title`, `metadata.description`, `metadata.labels`, `metadata.annotations` and `metadata.tags` with the types of "Metadata types". A domain or system that breaks this gets an error, as a component does; it is not valid.

#### Scenario: Minimal system
- **WHEN** a document has only `apiVersion: backstage.io/v1alpha1`, `kind: System`, `metadata.name: loomwork-cli` and `spec.owner: group:loomwork`
- **THEN** it has no problem

#### Scenario: Domain without owner
- **WHEN** a `Domain` has no `spec.owner`
- **THEN** it gets an error on `spec.owner`

### Requirement: Product and family references
`spec.domain` of a system and `spec.system` of a component SHALL be references written `<name>`, `<kind>:<name>` or `<kind>:default/<name>`, the kind `domain` or `system` respectively, in any case. Each SHALL match only a valid domain or system, ignoring case. One that matches none, names another kind or another namespace SHALL get a warning on the field, and the item belongs to no family or product.

#### Scenario: Part of a product
- **WHEN** a component has `spec.system: System:default/Loomwork-CLI` and the valid system `loomwork-cli` exists
- **THEN** it has no problem and is a part of `loomwork-cli`

#### Scenario: Product that does not exist
- **WHEN** a component has `spec.system: ghost` and no system is named `ghost`
- **THEN** it gets a warning on `spec.system`, no error, and is a part of no product

#### Scenario: Product with an error
- **WHEN** a component has `spec.system: loomwork-cli` and the system `loomwork-cli` has no `spec.owner`
- **THEN** the component gets a warning on `spec.system` and is a part of no product

#### Scenario: Family that does not exist
- **WHEN** a system has `spec.domain: ghost` and no domain is named `ghost`
- **THEN** it gets a warning on `spec.domain`, no error, and belongs to no family

#### Scenario: Family in another kind or namespace
- **WHEN** a system has `spec.domain: component:editor`, and another has `spec.domain: domain:payments/loomwork`
- **THEN** each gets a warning on `spec.domain`

### Requirement: Channel and published licence
On a `System`, `stackledger/channel` SHALL be a comma list of one to 10 distinct identifiers of lowercase letters, digits and hyphens, a repeated one read once. `stackledger/spdx` SHALL be at most 100 characters of IDs (letters, digits, `.`, `-`, `+` and `:`, so `LicenseRef-` and `DocumentRef-` fit) joined by `AND`, `OR` or `WITH` in upper case, with balanced parentheses, an ID first and last. A malformed value SHALL be an error on the annotation.

#### Scenario: Valid product annotations
- **WHEN** a system has `stackledger/channel: npm, maven-central, npm` and `stackledger/spdx: (Apache-2.0 OR MIT) AND LicenseRef-Loom`
- **THEN** it has no problem and its channels are `npm` and `maven-central`

#### Scenario: Channel with a space inside
- **WHEN** a system has `stackledger/channel: maven central`
- **THEN** it gets an error on `metadata.annotations["stackledger/channel"]`

#### Scenario: Eleven channels
- **WHEN** a system's `stackledger/channel` lists 11 distinct identifiers
- **THEN** it gets an error on that annotation

#### Scenario: Not an SPDX expression
- **WHEN** a system has `stackledger/spdx: <b>MIT</b>`, and others `MIT AND`, `(MIT` and `MIT or Apache-2.0`
- **THEN** each gets an error on `metadata.annotations["stackledger/spdx"]`

### Requirement: Marketplace and family map
On a `System`, `stackledger/marketplace` SHALL be one marketplace name in the form of "Manifest names and positions" of skill-source, upper case accepted, compared ignoring ASCII case. On a `Domain`, `stackledger/map` SHALL name a named map, ignoring case. A malformed value, or a map that is not a named map, SHALL be an error on the annotation.

#### Scenario: Valid marketplace and map
- **WHEN** a system has `stackledger/marketplace: Loomwork-Skills` and a domain has `stackledger/map: family`, a named map
- **THEN** neither has a problem

#### Scenario: Marketplace with an underscore
- **WHEN** a system has `stackledger/marketplace: loom_skills`
- **THEN** it gets an error on `metadata.annotations["stackledger/marketplace"]`

#### Scenario: Family map that does not exist
- **WHEN** a domain has `stackledger/map: ghost` and no named map is named `ghost`
- **THEN** it gets an error on `metadata.annotations["stackledger/map"]`

#### Scenario: Family map that is the software map
- **WHEN** a domain's `stackledger/map` names the `MapLayout` without `spec.lines`
- **THEN** it gets an error on that annotation saying it must name a named map

### Requirement: Annotations of products
A `System` annotation whose key starts with `stackledger/` SHALL be `stackledger/channel`, `stackledger/spdx`, `stackledger/marketplace` or `stackledger/processes`; a `Domain` one SHALL be `stackledger/map`. Any other such key gets a warning on the key, naming the keys its kind allows.

#### Scenario: Typo on a system
- **WHEN** a system has `stackledger/channels: npm`
- **THEN** it gets a warning on `metadata.annotations["stackledger/channels"]` naming the four keys of a system

#### Scenario: Family key on a system
- **WHEN** a system has `stackledger/map: family`
- **THEN** it gets a warning on that key

### Requirement: Products are scanned
Systems and domains SHALL be checked documents for "No secret keys", "No secret values" and "E-mail addresses", as components are.

#### Scenario: Token key on a system
- **WHEN** a system has the annotation `deploy/token: abc123`
- **THEN** it gets an error on that key whose message does not repeat `abc123`

#### Scenario: E-mail on a domain
- **WHEN** a domain's description contains `alex@example.com`
- **THEN** it gets a warning and no error

### Requirement: Entity links
A `Component`, a licence, a `System` and a `Domain` MAY have `metadata.links`, a list of mappings with `url`, which SHALL pass the URL rule of "Home settings", optional `title` (1 to 60 characters) and optional `icon` (a string). An entry that breaks this, or a `metadata.links` that is not a list, SHALL get a warning and SHALL NOT be shown. The first 20 valid entries are shown; more SHALL get one warning on `metadata.links`.

#### Scenario: Valid links
- **WHEN** a component has `metadata.links` with `{url: https://github.example.com/northwind/editor, title: Source, icon: github, type: repository}`
- **THEN** it has no problem and the link is shown

#### Scenario: Relative URL
- **WHEN** a link's `url` is `/docs/editor`
- **THEN** it gets a warning on `metadata.links[0].url` and the link is not shown

#### Scenario: Script URL
- **WHEN** a link's `url` is `javascript:alert(1)`
- **THEN** it gets a warning on that field and the link is not shown

#### Scenario: URL past the home link rule
- **WHEN** one link's `url` has 2,049 characters and another's holds a tab character
- **THEN** each gets a warning on its `url` and neither is shown

#### Scenario: Not a list
- **WHEN** a system has `metadata.links: https://example.org/`
- **THEN** it gets a warning on `metadata.links` and no link is shown

#### Scenario: Twenty-one links
- **WHEN** a system has 21 valid links
- **THEN** it gets one warning on `metadata.links` and only the first 20 are shown

#### Scenario: Long title
- **WHEN** a link's `title` has 61 characters
- **THEN** it gets a warning on that title and the link is not shown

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
