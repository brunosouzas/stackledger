## ADDED Requirements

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

## MODIFIED Requirements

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

## REMOVED Requirements

### Requirement: Site modes
**Reason**: ADR 13: one private site at the root: no personal and corporate modes
**Migration**: Deprecated site settings keeps the checks and adds the warning.

### Requirement: Broken settings choose the corporate mode
**Reason**: ADR 13: one private site at the root: there is no second site that broken settings could expose
**Migration**: None: broken settings no longer change which site is built.
