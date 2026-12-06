## ADDED Requirements

### Requirement: Plugin on item pages
The page of an item of a plugin SHALL show, after the kind, a line `Plugin: <plugin>` and a line `Marketplace: <marketplace>`; the `h1`, the diagram labels, the lists and the index SHALL use its qualified name. An item of a loose folder SHALL have neither line. Two items with one plain name in different plugins SHALL have two pages.

#### Scenario: Agents with one name
- **WHEN** the plugins `writing` and `review` of the marketplace `northwind-skills` each hold the agent `reviewer`
- **THEN** `agents/writing--reviewer.md` and `agents/review--reviewer.md` exist, each with its own plugin line, and the index lists both

#### Scenario: Loose skill page
- **WHEN** a skill comes from a loose folder
- **THEN** its page has no plugin or marketplace line

### Requirement: Qualified page file names
A qualified name `<plugin>:<name>` whose two parts both match the pattern of a page file name SHALL be written `<plugin>--<name>` when that has at most 64 characters; a valid loose name never holds `--`, so the two forms cannot clash. Any other qualified name SHALL be written in the hexadecimal form of the whole name.

#### Scenario: Qualified name
- **WHEN** the plugin `writing` holds the skill `draft`
- **THEN** its page is `skills/writing--draft.md`

#### Scenario: Qualified name with an invalid part
- **WHEN** the plugin `writing` holds a skill named `Draft`
- **THEN** its page is the hexadecimal form of `writing:Draft`

## MODIFIED Requirements

### Requirement: Page file names
A name SHALL be the page's file name when it matches `^[a-z0-9]+(-[a-z0-9]+)*$`, has at most 64 characters and is not a Windows device name (`con`, `prn`, `aux`, `nul`, `com0`–`com9`, `lpt0`–`lpt9`). A qualified name SHALL be written as "Qualified page file names" says. Any other name SHALL be written as `_` and the lowercase hexadecimal of its UTF-8 bytes; when that has more than 64 characters, its first 52 characters, `-`, and the first 11 hexadecimal digits of the SHA-256 of those bytes.

#### Scenario: Name with a path
- **WHEN** a skill is named `../writer`
- **THEN** its page is `skills/_2e2e2f777269746572.md` and nothing is written outside the map folder

#### Scenario: Names that differ only in case
- **WHEN** a skill is named `Writer` and another `writer`
- **THEN** the pages are `skills/_577269746572.md` and `skills/writer.md`

#### Scenario: Windows device name
- **WHEN** a skill is named `con`
- **THEN** its page is `skills/_636f6e.md`

#### Scenario: Long name
- **WHEN** a skill is named with 65 `a` characters
- **THEN** its page is `skills/_616161616161616161616161616161616161616161616161616-635361c48bb.md`

### Requirement: Inputs the map folder must not touch
After resolving links, the output folder SHALL be refused, with exit 2 and nothing written, when it is or contains a given folder, or the real path of any skill folder, agent file or file read (rejected ones included, the skills map file and a marketplace manifest too); is inside such a skill folder; is or is inside the folder an agent file was read from (a given folder's top-level `agents/`, or a plugin's); or has a segment below the current folder or a given folder that starts with `.` or is `openspec`. Names SHALL be compared ignoring case.

#### Scenario: Output is the given folder
- **WHEN** the command runs as `stackledger skills map repo --out repo`
- **THEN** the exit code is 2 and nothing is written

#### Scenario: Output holds a linked source
- **WHEN** a given folder `tool` holds `skills/writer`, a link to `repo/map/skills/writer`, and `--out` is `repo/map`
- **THEN** the exit code is 2 and nothing is removed

#### Scenario: Output inside a skill folder
- **WHEN** `--out` is `repo/skills/writer/map` and `repo/skills/writer/SKILL.md` exists
- **THEN** the exit code is 2

#### Scenario: Output in the agents folder
- **WHEN** `--out` is `repo/agents` for the given folder `repo`
- **THEN** the exit code is 2

#### Scenario: Output in a plugin's agents folder
- **WHEN** the given folder is a marketplace root and `--out` is `plugins/review/agents/map`, where `plugins/review/agents/reviewer.md` was read
- **THEN** the exit code is 2

#### Scenario: Output in a tool folder
- **WHEN** `--out` is `.claude/commands/map`, `OpenSpec/specs/map`, or `../home/.claude/commands/map` with `../home/.claude` given
- **THEN** the exit code is 2

#### Scenario: Output holds a linked source file
- **WHEN** `repo/skills/writer/SKILL.md` is a link to `map/skills/input.md` and `--out` is `map`
- **THEN** the exit code is 2 and `map/skills/input.md` is untouched

#### Scenario: Output holds the linked skills map file
- **WHEN** `repo/stackledger-skills.yaml` is a link to `map/skills/lines.yaml` and `--out` is `map`
- **THEN** the exit code is 2 and `map/skills/lines.yaml` is untouched

#### Scenario: Output inside the given folder
- **WHEN** the command runs in `repo` as `stackledger skills map . --out docs/skills-map` and that folder does not exist
- **THEN** the folder is created with the marker, `.gitattributes`, the index and the pages, and the exit code is 0
