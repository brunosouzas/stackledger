## ADDED Requirements

### Requirement: Plugin on skills pages
The page of a skill, playbook or agent of a plugin SHALL show the plugin and the marketplace after the kind, and the lists and the Skills list SHALL name it by its qualified name; its URL SHALL be `<kind folder>/<plugin>--<name>/`, as the map's page file name says. Two agents with one plain name in different plugins SHALL have two pages. An item of a loose folder SHALL show neither.

#### Scenario: Agents with one name
- **WHEN** the plugins `writing` and `review` each hold the agent `reviewer`
- **THEN** `/agents/writing--reviewer/` and `/agents/review--reviewer/` exist and each shows its plugin

#### Scenario: Loose skill
- **WHEN** a skill comes from a loose folder
- **THEN** its page shows no plugin or marketplace
