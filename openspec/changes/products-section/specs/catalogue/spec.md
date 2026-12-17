## MODIFIED Requirements

### Requirement: Supported kinds
A checked document SHALL be one of: `backstage.io/v1alpha1` `Component`; `backstage.io/v1alpha1` `Resource`; `backstage.io/v1alpha1` `System`; `backstage.io/v1alpha1` `Domain`; `stackledger/v1alpha1` `Line`; `stackledger/v1alpha1` `MapLayout`; `stackledger/v1alpha1` `Settings`. Any other `apiVersion` and `kind` pair SHALL be an error.

#### Scenario: Unsupported pair
- **WHEN** a document has `apiVersion: stackledger/v1alpha1` and `kind: Component`
- **THEN** it gets an error naming the supported pair for `Component`

#### Scenario: Kind in the wrong case
- **WHEN** a document has `kind: component`
- **THEN** it gets an error naming the supported kinds, `Settings`, `System` and `Domain` included

#### Scenario: Settings is a supported kind
- **WHEN** a document has `apiVersion: stackledger/v1alpha1`, `kind: Settings`, `metadata.name: settings` and `spec: {}`
- **THEN** it has no problem

#### Scenario: System in the wrong apiVersion
- **WHEN** a document has `apiVersion: stackledger/v1alpha1` and `kind: System`
- **THEN** it gets an error naming the supported pair for `System`

### Requirement: Ignored Backstage kinds
A document whose `kind` is `API`, `Group`, `User`, `Location` or `Template` SHALL be counted as ignored, whatever its `apiVersion`, and SHALL NOT be checked further, secret scan included.

#### Scenario: Backstage catalogue with extra kinds
- **WHEN** the folder holds one `Component`, one `API`, and one `User` whose `spec.profile.email` is an e-mail address
- **THEN** one component is checked, two documents are counted as ignored, and there is no problem

#### Scenario: System is no longer ignored
- **WHEN** the folder holds a `System` with no `spec.owner`
- **THEN** it is not counted as ignored and gets an error on `spec.owner`

### Requirement: Fields outside the format
In a `Component`, a `System`, a `Domain` and a `Resource` outside `spec.licence`, fields this spec does not list SHALL be accepted and ignored, so Backstage files read as they are. In `spec.licence`, a `Line`, a `MapLayout` and a `Settings` document, an unlisted field SHALL be an error.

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

## ADDED Requirements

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
A `System` annotation whose key starts with `stackledger/` SHALL be `stackledger/channel`, `stackledger/spdx` or `stackledger/marketplace`; a `Domain` one SHALL be `stackledger/map`. Any other such key gets a warning on the key, naming the keys its kind allows.

#### Scenario: Typo on a system
- **WHEN** a system has `stackledger/channels: npm`
- **THEN** it gets a warning on `metadata.annotations["stackledger/channels"]` naming the three keys of a system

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
