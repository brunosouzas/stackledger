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

## ADDED Requirements

### Requirement: Domain and System fields
A `Domain` and a `System` SHALL have `spec.owner` as a non-empty string, and MAY have `metadata.title`, `metadata.description`, `metadata.labels`, `metadata.annotations` and `metadata.tags` with the types of "Metadata types". A `System` MAY have `spec.domain`, a reference to a `Domain` written `<name>` or `domain:<name>`, which SHALL match a domain, ignoring case.

#### Scenario: Minimal system
- **WHEN** a document has only `apiVersion: backstage.io/v1alpha1`, `kind: System`, `metadata.name: loomwork-cli` and `spec.owner: group:loomwork`
- **THEN** it has no problem

#### Scenario: Domain without owner
- **WHEN** a `Domain` has no `spec.owner`
- **THEN** it gets an error on `spec.owner`

#### Scenario: Family that does not exist
- **WHEN** a system has `spec.domain: ghost` and no domain is named `ghost`
- **THEN** it gets an error on `spec.domain`

#### Scenario: Family in another kind
- **WHEN** a system has `spec.domain: component:editor`
- **THEN** it gets an error on `spec.domain` saying it must name a domain

### Requirement: Product of a component
A `Component` MAY have `spec.system`, a reference written `<name>` or `system:<name>`. When it matches a system, ignoring case, the component is a part of that product. When it matches none, or names another kind, the component SHALL get a warning on `spec.system` and is a part of no product.

#### Scenario: Part of a product
- **WHEN** a component has `spec.system: Loomwork-CLI` and the system `loomwork-cli` exists
- **THEN** it has no problem and is a part of `loomwork-cli`

#### Scenario: Product that does not exist
- **WHEN** a component has `spec.system: ghost` and no system is named `ghost`
- **THEN** it gets a warning on `spec.system`, no error, and is a part of no product

### Requirement: Product annotations
On a `System`, `stackledger/channel` SHALL be a comma list of one to 10 identifiers of lowercase letters, digits and hyphens; `stackledger/spdx` SHALL be an SPDX licence expression of IDs, `AND`, `OR`, `WITH` and parentheses, at most 100 characters; `stackledger/marketplace` SHALL be one marketplace name of the skill-name form. A malformed value SHALL be an error on the annotation. On a `Domain`, `stackledger/map` SHALL name a named map, ignoring case.

#### Scenario: Valid product annotations
- **WHEN** a system has `stackledger/channel: npm, maven-central`, `stackledger/spdx: Apache-2.0 OR MIT` and `stackledger/marketplace: loomwork-skills`
- **THEN** it has no problem

#### Scenario: Channel with a space inside
- **WHEN** a system has `stackledger/channel: maven central`
- **THEN** it gets an error on `metadata.annotations["stackledger/channel"]`

#### Scenario: Eleven channels
- **WHEN** a system's `stackledger/channel` lists 11 identifiers
- **THEN** it gets an error on that annotation

#### Scenario: Not an SPDX expression
- **WHEN** a system has `stackledger/spdx: <b>MIT</b>`
- **THEN** it gets an error on `metadata.annotations["stackledger/spdx"]`

#### Scenario: Family map that does not exist
- **WHEN** a domain has `stackledger/map: ghost` and no named map is named `ghost`
- **THEN** it gets an error on `metadata.annotations["stackledger/map"]`

#### Scenario: Family map that is the software map
- **WHEN** a domain's `stackledger/map` names the `MapLayout` without `spec.lines`
- **THEN** it gets an error on that annotation saying it must name a named map

### Requirement: Entity links
A `Component`, a licence, a `System` and a `Domain` MAY have `metadata.links`, a list of at most 20 links, each with `url` as for home links (`http://` or `https://`, a host, no user name or password, no whitespace or `<>"'` and backtick), optional `title` (1 to 60 characters) and optional `icon`. An entry that breaks this SHALL get a warning and SHALL NOT be shown; other Backstage link fields are ignored.

#### Scenario: Valid links
- **WHEN** a component has `metadata.links` with `{url: https://github.example.com/northwind/editor, title: Source, icon: github}`
- **THEN** it has no problem and the link is read

#### Scenario: Relative URL
- **WHEN** a link's `url` is `/docs/editor`
- **THEN** it gets a warning on `metadata.links[0].url` and the link is not read

#### Scenario: Script URL
- **WHEN** a link's `url` is `javascript:alert(1)`
- **THEN** it gets a warning on that field and the link is not read

#### Scenario: Twenty-one links
- **WHEN** a system has 21 links
- **THEN** it gets a warning on `metadata.links` and only the first 20 valid ones are read

#### Scenario: Long title
- **WHEN** a link's `title` has 61 characters
- **THEN** it gets a warning on that title and the link is not read
