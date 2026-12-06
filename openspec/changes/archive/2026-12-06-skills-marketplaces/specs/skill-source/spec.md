## ADDED Requirements

### Requirement: Marketplace root
A given folder that is not a skill folder and holds a regular file (or a link to one) at `.claude-plugin/marketplace.json` SHALL be a marketplace root. A marketplace root SHALL be read only through the plugins its manifest lists: its other folders SHALL NOT be walked, and no `agents` folder at its top SHALL be read, except as the `agents` folder of a plugin whose source is the root. A folder without that file SHALL be a loose folder, read as before.

#### Scenario: Marketplace read as one set
- **WHEN** the given folder holds `.claude-plugin/marketplace.json` listing `writing` at `./plugins/writing` and `review` at `./plugins/review`, and each holds `skills/<name>/SKILL.md` and `agents/<name>.md`
- **THEN** the skills and agents of both plugins are in one set

#### Scenario: Loose folder
- **WHEN** a given folder holds `skills/writer/SKILL.md` and no `.claude-plugin/marketplace.json`
- **THEN** it is read as before and `writer` has no plugin

#### Scenario: Other folders of the root are not read
- **WHEN** a marketplace root holds `templates/skill/SKILL.md` that no plugin includes
- **THEN** it is not read and there is no problem

### Requirement: Marketplace root files
`.stackledgerignore` and the skills map file at the top of a marketplace root SHALL apply as in any given folder. A marketplace root that gave no item and an error (an invalid manifest, say) SHALL NOT also be reported as a folder with nothing found.

#### Scenario: Ignore file
- **WHEN** the root holds `.stackledgerignore` with `plugins/legacy/`
- **THEN** the plugin at `./plugins/legacy` is not read and is counted as ignored

### Requirement: Marketplace manifest
`marketplace.json` SHALL be a JSON object with a non-empty string `name` and an array `plugins`; each plugin SHALL be an object with `name` and `source`. The file SHALL be at most 1 MiB. A file that is too large, unreadable, not valid JSON, holding a secret, or without `name` or `plugins` SHALL be an error on that file, and the marketplace SHALL give no plugins.

#### Scenario: Invalid manifest
- **WHEN** `marketplace.json` is not valid JSON
- **THEN** there is exactly one problem, an error on the file, and no item is read

#### Scenario: Manifest over the limit
- **WHEN** `marketplace.json` is 1 MiB and 1 byte
- **THEN** there is one error on the file saying it is larger than 1 MiB

#### Scenario: Manifest with a secret
- **WHEN** the manifest holds a payment-card number
- **THEN** there is one error on the file and the number is in no message

### Requirement: Manifest names and positions
The marketplace `name` SHALL be lowercase letters and digits with single hyphens between them, or the manifest SHALL be an error as an unusable one. Each problem of the manifest SHALL be at its path, `1:1`, with no field, and name the plugin where one is concerned.

#### Scenario: Marketplace name that is not a name
- **WHEN** the manifest's name is `North wind <b>`
- **THEN** there is one error on the file and no plugin is read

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
A plugin whose `source` is a string SHALL name a folder of the marketplace: it SHALL start with `./`, stay inside the marketplace root once `..` segments are resolved and links followed, and name an existing folder. A string source that does not meet this, a source of another type than string or object (an array or a number, say), or a missing folder, SHALL be an error on the entry. A plugin folder listed by two entries SHALL be read once, for the first entry, with no problem. 
#### Scenario: Source outside the marketplace
- **WHEN** an entry has `source` `./../elsewhere`, or a link inside `plugins/` leads outside the root
- **THEN** there is one error on the entry and nothing outside the root is read

#### Scenario: Source without the leading ./
- **WHEN** an entry has `source` `plugins/writing`
- **THEN** there is one error on the entry

#### Scenario: Missing plugin folder
- **WHEN** `source` is `./plugins/gone` and there is no such folder
- **THEN** there is one error on the entry

#### Scenario: Same folder twice
- **WHEN** two entries have the source `./plugins/writing`
- **THEN** its items are read once, under the first entry's name, and there is no problem

#### Scenario: Source of another type
- **WHEN** an entry has `source` `7` or `["./plugins/writing"]`
- **THEN** there is one error on the entry

#### Scenario: Root as the plugin
- **WHEN** an entry has `source` `./` and the root holds `skills/writer/SKILL.md`
- **THEN** `writer` is read as a skill of that plugin

### Requirement: Remote plugins
A plugin whose `source` is an object (a GitHub repository, a Git URL, an npm package) SHALL be skipped with one warning naming the plugin and saying it was not read; it SHALL never be fetched. 

#### Scenario: Remote plugin
- **WHEN** an entry has `source` `{ "source": "github", "repo": "northwind/helper" }`
- **THEN** there is one warning naming the plugin, no error, and no network call

### Requirement: Plugin contents
A plugin SHALL give the skills found below its `skills` folder, walked like a given folder (five levels below the `skills` folder, hidden entries and `node_modules` skipped, the walk not entering a skill folder). A `.stackledgerignore` or skills map file inside a plugin SHALL have no effect, and the `.md` files directly in its `agents` folder, checked as agent files. A missing `skills` or `agents` folder SHALL give no problem. Each item SHALL record its plugin and its marketplace's name.

#### Scenario: Agents of a plugin
- **WHEN** `plugins/review` holds `agents/reviewer.md` with a valid agent
- **THEN** agent `review:reviewer` is in the set, with plugin `review` and the marketplace's name

### Requirement: Plugin manifest
When a plugin holds `.claude-plugin/plugin.json` with a string `name` different from the entry's, there SHALL be one warning on `plugin.json` and the entry's name SHALL be used. A `plugin.json` over 1 MiB, unreadable or not valid JSON SHALL be one warning; one holding a secret SHALL be an error and the value SHALL be in no message. A plugin that gives no skill and no agent SHALL give one warning, on the plugin folder's path.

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

#### Scenario: Qualified name of an item in a message
- **WHEN** a plugin's `agents/a.md` and `agents/b.md` both have `name: reviewer`
- **THEN** the error on `agents/b.md` names `writing:reviewer`

### Requirement: Name resolution
A name written in `stackledger-skills`, `stackledger-agents`, an agent's `skills`, a skills map file reference or a zone SHALL be resolved only among the items of the kind it names (skills and playbooks, agents, or playbooks for a zone), in this order: (1) when the writer is an item of a plugin, that plugin's item with that plain name; (2) the item whose qualified name equals the text exactly, which also finds a loose item; (3) the only plugin item with that plain name.

#### Scenario: Own plugin first
- **WHEN** skills `writing:draft` and `review:draft` exist and `writing:publish` lists `draft`
- **THEN** it resolves to `writing:draft` with no problem

#### Scenario: Plain name from outside
- **WHEN** only `writing:draft` has that plain name and a loose playbook lists `draft`
- **THEN** it resolves to `writing:draft` with no problem

#### Scenario: Qualified name
- **WHEN** a loose playbook lists `review:draft`
- **THEN** it resolves to `review:draft`, whatever other items are named `draft`

#### Scenario: Only the kind named
- **WHEN** `review:reviewer` is an agent, `writing:reviewer` is the only skill of that name, and `review:x` lists `reviewer` in `stackledger-skills`
- **THEN** it resolves to `writing:reviewer` with no problem

#### Scenario: Loose item wins over plugin items
- **WHEN** a loose skill `draft` and `writing:draft` exist and a loose playbook lists `draft`
- **THEN** it resolves to the loose skill

### Requirement: Resolved relations
When nothing matches, the existing missing-item problem SHALL be given. A resolved relation SHALL be stored under the qualified name, so `draft` and `writing:draft` written in one list are one relation and the repeat warning applies.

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
Names SHALL be unique per plugin: two skills (or two agents) of one plugin with the same name are the existing duplicate error. Items with the same plain name in different plugins SHALL all be kept, each under its qualified name. A plugin name is not qualified by its marketplace: two marketplaces given together that hold a plugin with one name clash on its items' names.

#### Scenario: Agents with one name in two plugins
- **WHEN** `plugins/writing/agents/reviewer.md` and `plugins/review/agents/reviewer.md` both have `name: reviewer`
- **THEN** both `writing:reviewer` and `review:reviewer` are in the set, and the summary counts two agents

#### Scenario: Duplicate inside one plugin
- **WHEN** one plugin holds `agents/a.md` and `agents/b.md`, both `name: reviewer`
- **THEN** there is one error on the later file and one agent

### Requirement: Qualified references
The name in a skills map file reference (everything after the kind and its `:`) SHALL be resolved as in "Name resolution", so a qualified name is written `skill:plugin:name`. A stop and a station key that resolve to one item SHALL be the same station, and a name that is ambiguous SHALL be an error at it that names every match.

#### Scenario: Qualified stop
- **WHEN** a stop is `agent:review:reviewer` and the set has `review:reviewer` and `writing:reviewer`
- **THEN** there is no problem and the stop is `review:reviewer`

#### Scenario: Ambiguous plain stop
- **WHEN** a stop is `agent:reviewer` and the set has `review:reviewer` and `writing:reviewer`
- **THEN** there is one error on that stop naming both

#### Scenario: Plain and qualified stops of one item
- **WHEN** a line stops at `skill:draft` and then at `skill:writing:draft`, and `writing:draft` is the only `draft`
- **THEN** there is an error on the second stop saying the item is visited more than once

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

### Requirement: Finding skill folders
A folder holding a file named exactly `SKILL.md` SHALL be a skill folder. Each given folder SHALL be walked depth first, entries in code-point order of their names, at most five levels below it. An entry below the given folder named `node_modules` or starting with `.` SHALL be skipped before any other check, link or not, with no problem. The walk SHALL NOT enter a skill folder. When the given folder is itself a skill folder, it SHALL give that one skill. A given folder that is a marketplace root SHALL instead be read as "Marketplace root" says.

#### Scenario: Grouped skills
- **WHEN** a given folder holds `skills/developer/java/SKILL.md` and `skills/developer/developer/SKILL.md`
- **THEN** both skills are read

#### Scenario: Resources are not skills
- **WHEN** a skill folder `writer` holds `examples/draft/SKILL.md`
- **THEN** only `writer` is read

#### Scenario: Depth limit
- **WHEN** a `SKILL.md` lies in a folder six levels below the given folder (`a/b/c/d/e/f/SKILL.md`)
- **THEN** it is not read and there is no problem, and one in a folder five levels below (`a/b/c/d/e/SKILL.md`) is read

#### Scenario: Hidden and dependency folders
- **WHEN** a given folder holds `.git/x/SKILL.md` and `node_modules/x/SKILL.md`
- **THEN** neither is read and there is no problem

#### Scenario: Hidden link to a skill
- **WHEN** `.cache` and `node_modules` are links to skill folders
- **THEN** neither is read and there is no problem

#### Scenario: Given folder is a hidden tool folder
- **WHEN** the given folder is `.claude` and it holds `skills/writer/SKILL.md`
- **THEN** `writer` is read

#### Scenario: A single skill
- **WHEN** the given folder itself holds `SKILL.md` and an `agents` folder with `helper.md`
- **THEN** that folder gives one skill and no agent

### Requirement: Agent files
Each file ending in `.md` directly in an `agents` folder at the top of a given folder that is not a skill folder SHALL be checked as an agent, with the frontmatter rules of `SKILL.md`, except that a file with no frontmatter block SHALL get one warning and not be an agent. `name` and `description` SHALL be non-empty strings, or the file SHALL get an error. Other fields SHALL give no problem. The `agents` folder of each plugin of a marketplace root SHALL be read the same way, in place of a top-level one.

#### Scenario: Claude Code subagent
- **WHEN** `agents/reviewer.md` has `name`, `description`, `tools` and `model`
- **THEN** agent `reviewer` is in the set with no problem

#### Scenario: Linked agent file
- **WHEN** `agents/reviewer.md` is a link to a regular file with a valid agent
- **THEN** agent `reviewer` is read at the path `agents/reviewer.md`

#### Scenario: Agent without a name
- **WHEN** `agents/helper.md` has a frontmatter with only `description`
- **THEN** there is an error with field `name` and no agent from that file

#### Scenario: Notes in the agents folder
- **WHEN** `agents/README.md` has no frontmatter
- **THEN** there is one warning and no agent from that file

#### Scenario: Nested agents folder
- **WHEN** a skill folder holds `agents/helper.md`
- **THEN** it is not read as an agent

### Requirement: Matching paths
The walk SHALL test, right after the hidden and `node_modules` skip, each folder, symbolic link (except one to a regular file that is not an agent file), skill folder's `SKILL.md` and `.md` file directly in the top-level `agents/` folder that it meets below a given folder. A skill folder SHALL be skipped when its own path or its `SKILL.md` path matches. Other files SHALL NOT be tested or counted. A pattern for a hidden entry (such as `!.claude/`) has no effect. In a marketplace root the walk SHALL also test each plugin folder (with `/`, except a plugin whose source is the root), and, below it, the entries of its `skills` and `agents` folders as above; paths are relative to the given folder.

#### Scenario: SKILL.md pattern
- **WHEN** the ignore file holds `fixtures/*/SKILL.md` and the folder holds `fixtures/broken/SKILL.md`
- **THEN** `broken` is not read and the ignored count is 1

#### Scenario: Files the walk does not use
- **WHEN** the ignore file holds `*.txt` and `README.md`, and the folder holds `README.md`, `notes.txt` and `skills/writer/SKILL.md`
- **THEN** `writer` is read and the ignored count is 0

#### Scenario: Linked file the walk does not use
- **WHEN** the ignore file holds `README.md` and `*.txt`, and `README.md` and `link.txt` are links to regular files
- **THEN** the ignored count is 0 and the `ignored` list is empty

### Requirement: One read per item
A skill folder or agent file reached more than once (through a link and directly, or from two given folders) SHALL be read once, at the first path in walk order, with no problem. Walk order SHALL be the folders in argument order, each walked as in "Finding skill folders". In a marketplace root, plugins SHALL be walked in manifest order, each its `skills` folder and then its `agents` folder, entries in code-point order. An entry skipped by a pattern is not reached, so it can still be read through another given folder. Copies (separate files with the same content) are different items.

#### Scenario: Linked copy of a repository skill
- **WHEN** folders `repo` and `tool` are given and `tool/skills/writer` links to `repo/skills/writer`
- **THEN** `writer` is read once, with the path under `repo`, and there is no duplicate-name error

#### Scenario: Plugins in manifest order
- **WHEN** the manifest lists `review` before `writing`
- **THEN** the set lists the items of `review` first

### Requirement: Folders with nothing found
A given folder in which no skill folder and no agent file is found, counting those already read through an earlier folder, SHALL be an error, so a wrong path fails a pipeline. Entries skipped by the ignore file SHALL NOT count as found; when any were skipped, the message SHALL say how many. Its path SHALL be the folder argument as given, or `.` when no folder is given. A marketplace root in which nothing is found SHALL be this error too, unless the marketplace itself gave an error, which then explains it.

#### Scenario: Wrong folder
- **WHEN** the given folder holds only `README.md`
- **THEN** there is one error naming that folder

#### Scenario: Everything already read
- **WHEN** folders `repo` and `tool` are given and `tool` holds only links to skills of `repo`
- **THEN** there is no problem about `tool`

#### Scenario: Everything ignored
- **WHEN** the ignore file holds `*` and the folder holds `skills/writer/SKILL.md`
- **THEN** there is one error naming that folder whose message says 1 entry was skipped by `.stackledgerignore`, and the ignored count is 1

#### Scenario: Marketplace with only remote plugins
- **WHEN** the manifest lists only plugins with remote sources
- **THEN** there is one warning per plugin and one error naming the folder
