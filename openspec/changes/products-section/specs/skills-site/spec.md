## ADDED Requirements

### Requirement: Product that ships a skill
The page of a skill, playbook or agent of a marketplace that one or more valid systems name in `stackledger/marketplace`, ignoring ASCII case, SHALL show `Shipped by` and each such product's title, linking `products/<system>/`, ordered by title. An item of another marketplace or of a loose folder SHALL show no such line.

#### Scenario: Skill of a product marketplace
- **WHEN** the system `loomwork-skills`, titled `Loomwork skills`, has `stackledger/marketplace: loomwork-skills` and the skill `loom:build-connector` comes from that marketplace
- **THEN** its page shows `Shipped by` and `Loomwork skills`, linking `/products/loomwork-skills/`

#### Scenario: Loose skill
- **WHEN** a skill comes from a loose folder and a system names a marketplace
- **THEN** its page shows no `Shipped by`
