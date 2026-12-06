## MODIFIED Requirements

### Requirement: Skills map zones
On a skills map, a station SHALL join every zone whose members (skill-source, "Zones") include its item, so zones may overlap; each zone is drawn as the "Zones" requirement says. A station in a drawn zone SHALL carry `data-zone` with the keys of its zones, separated by spaces, in declaration order: a playbook zone's key is its page file name, a marketplace zone's is `marketplace--<name>`, and the loose zone's is `loose`.

#### Scenario: Overlapping zones
- **WHEN** the layout declares the zones `release` then `review`, both playbooks with `writer` among their members, with other drawn members each
- **THEN** both zone areas contain `writer`'s point, and its station has `data-zone="release review"`

#### Scenario: Marketplace zones
- **WHEN** the layout declares the marketplaces `northwind-skills` and `northwind-extra`, and `draft` belongs to the first and `audit` to the second
- **THEN** `draft`'s station has `data-zone="marketplace--northwind-skills"` and `audit`'s `data-zone="marketplace--northwind-extra"`

#### Scenario: Item in a marketplace and a playbook zone
- **WHEN** `draft` belongs to the marketplace `northwind-skills` and to the playbook `release`, and both are zones, in that order
- **THEN** its station has `data-zone="marketplace--northwind-skills release"`

#### Scenario: Multi-word software zone
- **WHEN** a software map's component is in the zone `Team tools`
- **THEN** its station has `data-zone="team tools"`, as before this change
