## ADDED Requirements

### Requirement: Marketplace root
A given folder that is not a skill folder and holds a regular file (or a link to one) at `.claude-plugin/marketplace.json` SHALL be a marketplace root. A marketplace root SHALL be read only through the plugins its manifest lists: its other folders SHALL NOT be walked, and no `agents` folder at its top SHALL be read. `.stackledgerignore` and the skills map file at its top SHALL apply as in any given folder. A folder without that file SHALL be a loose folder, read as before.

#### Scenario: Marketplace read as one set
- **WHEN** the given folder holds `.claude-plugin/marketplace.json` listing `writing` at `./plugins/writing` and `review` at `./plugins/review`, and each holds `skills/<name>/SKILL.md` and `agents/<name>.md`
- **THEN** the skills and agents of both plugins are in one set

#### Scenario: Loose folder
- **WHEN** a given folder holds `skills/writer/SKILL.md` and no `.claude-plugin/marketplace.json`
- **THEN** it is read as before and `writer` has no plugin

#### Scenario: Other folders of the root are not read
- **WHEN** a marketplace root holds `templates/skill/SKILL.md` that no plugin includes
- **THEN** it is not read and there is no problem

#### Scenario: Ignore file
- **WHEN** the root holds `.stackledgerignore` with `plugins/legacy/`
- **THEN** the plugin at `./plugins/legacy` is not read and is counted as ignored

### Requirement: Marketplace manifest
`marketplace.json` SHALL be a JSON object with a non-empty string `name` and an array `plugins`; each plugin SHALL be an object with `name` and `source`. A file that is too large, unreadable, not valid JSON, holding a secret, or without `name` or `plugins` SHALL be an error on that file, and the marketplace SHALL give no plugins.

#### Scenario: Invalid manifest
- **WHEN** `marketplace.json` is not valid JSON
- **THEN** there is one error on the file, and nothing else is read from that folder

### Requirement: Plugin entries
A plugin name SHALL be lowercase letters and digits with single hyphens between them; a name used earlier in the manifest SHALL be an error on the later entry, which is not read. An entry without a string `name`, or with no `source`, SHALL be an error on it and be skipped. At most 500 entries SHALL be read, and each later one SHALL give one error.

#### Scenario: Too many plugins
- **WHEN** the manifest lists 501 plugins
- **THEN** the first 500 are read and the last gives one error

#### Scenario: Duplicate plugin name
- **WHEN** two entries are named `writing`
- **THEN** there is one error on the second and its folder is not read

#### Scenario: Plugin name not a name
- **WHEN** an entry is named `Writing Tools`
- **THEN** there is one error on it and it is skipped

#### Scenario: Entry without a source
- **WHEN** an entry has `name` and no `source`
- **THEN** there is an error on it and the other entries are read

### Requirement: Plugin sources
A plugin whose `source` is a string SHALL name a folder of the marketplace: it SHALL start with `./`, stay inside the marketplace root once `..` segments are resolved and links followed, and name an existing folder. A string source that does not meet this, or a missing folder, SHALL be an error on the entry. 
#### Scenario: Source outside the marketplace
- **WHEN** an entry has `source` `./../elsewhere`, or a link inside `plugins/` leads outside the root
- **THEN** there is one error on the entry and nothing outside the root is read

#### Scenario: Source without the leading ./
- **WHEN** an entry has `source` `plugins/writing`
- **THEN** there is one error on the entry

#### Scenario: Missing plugin folder
- **WHEN** `source` is `./plugins/gone` and there is no such folder
- **THEN** there is one error on the entry

#### Scenario: Root as the plugin
- **WHEN** an entry has `source` `./` and the root holds `skills/writer/SKILL.md`
- **THEN** `writer` is read as a skill of that plugin

### Requirement: Remote plugins
A plugin whose `source` is an object (a GitHub repository, a Git URL, an npm package) SHALL be skipped with one warning naming the plugin and saying it was not read; it SHALL never be fetched. A plugin folder listed by two entries SHALL be read once, for the first entry.

#### Scenario: Remote plugin
- **WHEN** an entry has `source` `{ "source": "github", "repo": "northwind/helper" }`
- **THEN** there is one warning naming the plugin, no error, and no network call

### Requirement: Plugin contents
A plugin SHALL give the skills found below its `skills` folder, walked like a given folder (five levels, hidden entries and `node_modules` skipped, the walk not entering a skill folder), and the `.md` files directly in its `agents` folder, checked as agent files. A missing `skills` or `agents` folder SHALL give no problem. Each item SHALL record its plugin and its marketplace's name.

#### Scenario: Agents of a plugin
- **WHEN** `plugins/review` holds `agents/reviewer.md` with a valid agent
- **THEN** agent `review:reviewer` is in the set, with plugin `review` and the marketplace's name

### Requirement: Plugin manifest
When a plugin holds `.claude-plugin/plugin.json` with a string `name` different from the entry's, there SHALL be one warning on `plugin.json` and the entry's name SHALL be used. A `plugin.json` that cannot be read or parsed SHALL be one warning. A plugin that gives no skill and no agent SHALL give one warning.

#### Scenario: Name differs in plugin.json
- **WHEN** the entry is `review` and `plugins/review/.claude-plugin/plugin.json` has `name` `code-review`
- **THEN** one warning on `plugin.json`, and the items are `review:<name>`

#### Scenario: Empty plugin
- **WHEN** a plugin folder holds neither `skills` nor `agents`
- **THEN** there is one warning naming the plugin

### Requirement: Qualified names
An item of a plugin SHALL be named `<plugin>:<name>`, where `<name>` is its frontmatter `name`; an item of a loose folder SHALL keep its frontmatter `name`. Wherever this specification says "name" of an item (messages, relations, references, pages), the qualified name is meant. The frontmatter checks SHALL apply to the plain name.

#### Scenario: Qualified name in problems
- **WHEN** a plugin's skill `writer` lists a skill that is not in the set
- **THEN** the error is on the plugin skill's `SKILL.md` and names the missing target as written

### Requirement: Name resolution
A name written in `stackledger-skills`, `stackledger-agents`, an agent's `skills`, a skills map file reference or a zone SHALL be resolved in this order: (1) when the writer is an item of a plugin, that plugin's item with that plain name; (2) the item whose qualified name equals the text exactly, which also finds a loose item; (3) the only plugin item with that plain name. When nothing matches, the existing missing-item problem SHALL be given.

#### Scenario: Own plugin first
- **WHEN** skills `writing:draft` and `review:draft` exist and `writing:publish` lists `draft`
- **THEN** it resolves to `writing:draft` with no problem

#### Scenario: Plain name from outside
- **WHEN** only `writing:draft` has that plain name and a loose playbook lists `draft`
- **THEN** it resolves to `writing:draft` with no problem

#### Scenario: Qualified name
- **WHEN** a loose playbook lists `review:draft`
- **THEN** it resolves to `review:draft`, whatever other items are named `draft`

#### Scenario: Loose item wins over plugin items
- **WHEN** a loose skill `draft` and `writing:draft` exist and a loose playbook lists `draft`
- **THEN** it resolves to the loose skill

### Requirement: Resolved relations
A resolved relation SHALL be stored under the qualified name, so `draft` and `writing:draft` written in one list are one relation and the repeat warning applies.

#### Scenario: Qualified and plain name of one item
- **WHEN** a loose playbook lists `draft writing:draft` and `writing:draft` is the only `draft`
- **THEN** there is one repeat warning

### Requirement: Ambiguous names
When step 3 of "Name resolution" finds two or more items, the name SHALL be ambiguous: one error naming every match in code-point order and asking for the qualified name, or a warning for an agent's `skills`, as a missing preload is. An ambiguous name SHALL resolve to nothing.

#### Scenario: Ambiguous name
- **WHEN** `writing:draft` and `review:draft` exist and a loose playbook lists `draft`
- **THEN** there is one error on `metadata.stackledger-skills` naming `review:draft` and `writing:draft` and asking for the qualified name

#### Scenario: Agent preload ambiguity
- **WHEN** an agent of no plugin has `skills: [draft]` and two plugins have `draft`
- **THEN** there is one warning with field `skills[0]` and no error

### Requirement: Same name in two plugins
Names SHALL be unique per plugin: two skills (or two agents) of one plugin with the same name are the existing duplicate error. Items with the same plain name in different plugins SHALL all be kept, each under its qualified name.

#### Scenario: Agents with one name in two plugins
- **WHEN** `plugins/writing/agents/reviewer.md` and `plugins/review/agents/reviewer.md` both have `name: reviewer`
- **THEN** both `writing:reviewer` and `review:reviewer` are in the set, and the summary counts two agents

#### Scenario: Duplicate inside one plugin
- **WHEN** one plugin holds `agents/a.md` and `agents/b.md`, both `name: reviewer`
- **THEN** there is one error on the later file and one agent

## MODIFIED Requirements

### Requirement: Declared relations
Skills and playbooks MAY declare `stackledger-skills` and `stackledger-agents`, read as names separated by whitespace (spaces, tabs, line breaks); a blank string declares none. Each name SHALL be resolved as in "Name resolution". Each distinct name that matches no skill or playbook (for `stackledger-skills`) or no agent (for `stackledger-agents`) SHALL be one error with the field, naming it as written.

#### Scenario: Missing skill
- **WHEN** a playbook has `stackledger-skills: writer editr` and the set has no `editr`
- **THEN** there is one error with field `metadata.stackledger-skills` naming `editr`

#### Scenario: Missing agent
- **WHEN** a playbook has `stackledger-agents: reviewer` and the set has no agent `reviewer`
- **THEN** there is one error with field `metadata.stackledger-agents` naming `reviewer`

#### Scenario: Names on several lines
- **WHEN** `stackledger-skills` is a YAML block holding `writer` and `editor` on two lines, both in the set
- **THEN** both relations are read and there is no problem

### Requirement: Preloaded skills of an agent
An agent's `skills`, when present, SHALL be a YAML list of strings; otherwise it SHALL be one warning with field `skills` and no preload is read. Each listed name SHALL be resolved as in "Name resolution", the agent's own plugin first; one matching no skill or playbook SHALL be a warning with field `skills[n]`, because the tool loading the agent only skips it.

#### Scenario: Unknown preloaded skill
- **WHEN** agent `reviewer` has `skills: [code-review, linting]` and the set has no `linting`
- **THEN** there is a warning with field `skills[1]` and no error

#### Scenario: Skills as a string
- **WHEN** an agent has `skills: code-review`
- **THEN** there is a warning with field `skills`

#### Scenario: Preload from the agent's plugin
- **WHEN** the agent `review:reviewer` has `skills: [checklist]` and both `review:checklist` and `writing:checklist` exist
- **THEN** it preloads `review:checklist` with no problem

### Requirement: Unique names
A skill or playbook whose name is already used by an earlier skill or playbook of the set SHALL be an error with field `name` on the later file, naming the earlier path, and SHALL NOT join the set. The same SHALL hold for two agents. A skill and an agent MAY share a name. Two items of different plugins have different names (see "Qualified names"), so they do not clash.

#### Scenario: Same skill name in two folders
- **WHEN** different folders `a/writer` and `b/writer` both have `name: writer`, given as `a b`
- **THEN** there is one error on `b/writer/SKILL.md` naming `a/writer/SKILL.md`, and relations use the skill under `a`

#### Scenario: Two agents with one name
- **WHEN** `agents/review.md` and `agents/reviewer.md` both have `name: reviewer`
- **THEN** there is one error on `agents/reviewer.md`

### Requirement: Skill references
In a skills map file, each stop and each `MapLayout` station key SHALL be `skill:<name>`, `playbook:<name>` or `agent:<name>`, the kind in lower case and the name being everything after the first `:`, which SHALL be resolved as in "Name resolution" (a qualified name is `skill:plugin:name`), and SHALL name an item of that kind in the set; otherwise it SHALL be an error at it, naming it and, when an item of another kind has that name, its kind. A stop with an error is not a stop of the drawn map. A stop and a station key that resolve to one item SHALL be the same station.

#### Scenario: Missing stop
- **WHEN** a line's second stop is `skill:editr` and the set has no `editr`
- **THEN** there is one error with field `spec.stops[1]` naming `editr`

#### Scenario: Wrong kind
- **WHEN** a stop is `skill:release` and `release` is a playbook
- **THEN** there is an error on that stop saying `release` is a playbook, and the skills map has no station for it on that line

#### Scenario: Kind in another case
- **WHEN** a stop is `Skill:writer` and the set has the skill `writer`
- **THEN** there is an error on that stop

#### Scenario: Software reference
- **WHEN** a stop is `component:editor`
- **THEN** there is an error on that stop

#### Scenario: Agent station
- **WHEN** a line stops at `agent:reviewer` and the layout places `agent:reviewer` at `[2, 0]`, and the set has the agent `reviewer`
- **THEN** there is no problem

#### Scenario: Stop excluded by an error
- **WHEN** a line stops at `skill:editor` and `editor`'s `SKILL.md` has no frontmatter
- **THEN** there is an error on that stop, besides the error on `editor`'s file

#### Scenario: Qualified stop
- **WHEN** a stop is `agent:review:reviewer` and the set has `review:reviewer` and `writing:reviewer`
- **THEN** there is no problem and the stop is `review:reviewer`

#### Scenario: Ambiguous plain stop
- **WHEN** a stop is `agent:reviewer` and the set has `review:reviewer` and `writing:reviewer`
- **THEN** there is one error on that stop naming both

#### Scenario: Plain and qualified stops of one item
- **WHEN** a line stops at `skill:draft` and then at `skill:writing:draft`, and `writing:draft` is the only `draft`
- **THEN** there is an error on the second stop saying the item is visited more than once

### Requirement: Playbook zones
In a skills `MapLayout`, each zone of `spec.zones` (`name`, `title`, `color`, as in the catalogue) SHALL name a playbook of the set, resolved as in "Name resolution"; a name that is no playbook of the set SHALL be an error on that zone's `name`, a reference error like a missing station: the layout is still used and that zone has no member. The zone's members are the playbook and the skills, playbooks and agents its `stackledger-skills` and `stackledger-agents` name in the set.

#### Scenario: Playbook as a zone
- **WHEN** the layout declares the zone `release` with a title and a colour, and the playbook `release` loads `writer` and `editor` and uses `reviewer`
- **THEN** there is no problem and the zone's members are `release`, `writer`, `editor` and `reviewer`

#### Scenario: Zone that is not a playbook
- **WHEN** the layout declares the zone `writer` and `writer` is a skill
- **THEN** there is an error on that zone's `name` saying it must name a playbook, the layout's positions are still used, and the zone is not drawn

#### Scenario: Only direct members
- **WHEN** the zone `ship` is the playbook `ship`, which loads the playbook `release`, which loads `writer`
- **THEN** the members of `ship` are `ship` and `release`, not `writer`

#### Scenario: One skill in two zones
- **WHEN** the playbooks `release` and `review` both load `writer` and both are zones
- **THEN** `writer` is a member of both zones and there is no problem
