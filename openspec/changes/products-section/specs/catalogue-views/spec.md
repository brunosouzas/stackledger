## MODIFIED Requirements

### Requirement: Staff component fields
In the `staff` view a component SHALL contain only `apiVersion`, `kind`, the `metadata` fields the catalogue spec lists except `metadata.links`, `spec.type`, `spec.lifecycle`, `spec.owner` and `spec.dependsOn`.

#### Scenario: Licence block on a component
- **WHEN** a component has `spec.licence.cost: 98765` and the view is `staff`
- **THEN** the component in the view has no `spec.licence`

#### Scenario: Links and product on a component
- **WHEN** a component has `metadata.links` and `spec.system: loomwork-cli`, and the view is `staff`
- **THEN** the component in the view has neither `metadata.links` nor `spec.system`

## ADDED Requirements

### Requirement: Products in the views
The `full` view SHALL hold every valid system and domain with all their fields. The `staff` view SHALL hold no system and no domain.

#### Scenario: Full view
- **WHEN** the catalogue has the system `loomwork-cli` with `stackledger/spdx: Apache-2.0` and the view is `full`
- **THEN** the view holds that system with its annotation

#### Scenario: Staff view
- **WHEN** the catalogue has a system and a domain and the view is `staff`
- **THEN** the view holds neither
