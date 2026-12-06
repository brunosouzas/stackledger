## ADDED Requirements

### Requirement: Journeys
A `Line` of a skills map file SHALL be a journey: a kind of work written by hand, with stops that are skills, playbooks and agents of the set in the order the work visits them. A line SHALL need no playbook and no zone. An item that is a stop of two or more drawn lines SHALL be a shared item (an interchange on the map), and an item that is a stop of no line SHALL stay in the set and its lists but not be drawn.

#### Scenario: Journeys without playbooks
- **WHEN** the set has no playbook and the map file has the lines `ship` (`draft`, `checklist`) and `publish` (`draft`, `publish`)
- **THEN** there is no problem and both lines are served

#### Scenario: Shared item
- **WHEN** `draft` is a stop of `ship` and of `publish`
- **THEN** `draft` is a stop of both served lines

#### Scenario: Item on no line
- **WHEN** the skill `linter` is a stop of no line
- **THEN** it is in the set and has no station

### Requirement: Qualified stops
A stop or station key of a skills map file MAY name an item of a plugin by its qualified name (`skill:review:checklist`, `agent:writing:reviewer`), and MAY use its plain name when exactly one item of that kind has it. A plain name that two plugins' items of that kind share SHALL be an error at the stop or key, naming the matches and asking for the qualified name; that stop is not drawn.

#### Scenario: Qualified agent
- **WHEN** `writing` and `review` each hold the agent `reviewer` and a stop is `agent:review:reviewer`
- **THEN** there is no problem and the stop is `review`'s agent

#### Scenario: Ambiguous plain name
- **WHEN** the same two plugins hold `reviewer` and a stop is `agent:reviewer`
- **THEN** there is one error on that stop naming `review:reviewer` and `writing:reviewer`, and that stop is not drawn

#### Scenario: Unique plain name
- **WHEN** only the plugin `writing` holds a skill `publish` and a stop is `skill:publish`
- **THEN** the stop is `writing:publish` and there is no problem

### Requirement: Extra skills map file
`readSkillSet` MAY be given one more skills map file, not tied to a given folder. It SHALL be read with the same checks as any skills map file, before the files found in the given folders, so its `MapLayout` is the one used; a file already read by real path SHALL be read once. One that cannot be read SHALL be an error on its path and give no line and no layout.

#### Scenario: Map file outside the folders
- **WHEN** the extra file holds the line `ship` and the given folders hold no map file
- **THEN** the set has the line `ship`

#### Scenario: Same file twice
- **WHEN** the extra file is also the map file at the top of a given folder
- **THEN** its documents are read once and there is no duplicate-name problem

#### Scenario: Extra file wins the layout
- **WHEN** the extra file and a given folder's map file both hold a `MapLayout`
- **THEN** the extra file's layout is used and the folder's gets the "only one" error

#### Scenario: Missing extra file
- **WHEN** the extra file does not exist
- **THEN** there is one error on its path and every item is still in the set

## RENAMED Requirements

- FROM: `### Requirement: Playbook zones`
- TO: `### Requirement: Zones`

## MODIFIED Requirements

### Requirement: Zones
In a skills `MapLayout`, each zone of `spec.zones` SHALL name a marketplace or a playbook of the set, or be `loose`. `marketplace:<name>` and `playbook:<name>` are explicit; a plain name is a playbook when one matches, else a marketplace; one that is both, or a name that is neither, SHALL be an error on that zone's `name` (the layout is still used and the zone has no member). `loose` is the zone of the items from no marketplace. Zone names SHALL be resolved as in "Name resolution".

#### Scenario: Marketplace as a zone
- **WHEN** the layout declares the zone `northwind-skills` and the marketplace `northwind-skills` has two plugins
- **THEN** there is no problem and the zone's members are the skills and agents of both plugins

#### Scenario: Prefixed marketplace
- **WHEN** the layout declares the zone `marketplace:northwind-skills`
- **THEN** it is the same zone as `northwind-skills`

#### Scenario: Loose zone
- **WHEN** the layout declares `loose` and the set has skills from a loose folder and from a marketplace
- **THEN** its members are the loose items only

#### Scenario: Zone that is not a playbook
- **WHEN** the layout declares the zone `writer` and `writer` is a skill
- **THEN** there is an error on that zone's `name` saying it must name a marketplace, a playbook or `loose`, and the zone is not drawn

#### Scenario: Playbook and marketplace with one name
- **WHEN** a playbook and a marketplace are both named `release` and the zone is `release`
- **THEN** there is an error on its `name` asking for `playbook:release` or `marketplace:release`

#### Scenario: Playbook as a zone
- **WHEN** the layout declares the zone `release` and the playbook `release` loads `writer` and `editor` and uses `reviewer`
- **THEN** the zone's members are `release`, `writer`, `editor` and `reviewer`, not what those load

#### Scenario: Only direct members
- **WHEN** the zone `ship` is the playbook `ship`, which loads the playbook `release`, which loads `writer`
- **THEN** the members of `ship` are `ship` and `release`, not `writer`

#### Scenario: One skill in two zones
- **WHEN** the playbooks `release` and `review` both load `writer` and both are zones
- **THEN** `writer` is a member of both zones and there is no problem

### Requirement: Several skills map files
The skills map files of the extra file (if any) and of the given folders SHALL be read, extra file first and then in folder order, as the documents of one catalogue: a line name or code already used by an earlier line is an error on the later one, and only the earliest `MapLayout` is used, a later one being an error naming the earlier file.

#### Scenario: Second layout
- **WHEN** folders `repo` and `tool` are given and both map files hold a `MapLayout`
- **THEN** there is an error on `tool`'s naming `repo`'s file, and only `repo`'s positions are used

#### Scenario: One line name in two files
- **WHEN** both map files hold a line named `publish`
- **THEN** there is an error on the line in `tool`'s file
