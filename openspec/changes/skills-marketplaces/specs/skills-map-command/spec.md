## ADDED Requirements

### Requirement: Plugin on item pages
The page of an item of a plugin SHALL show, after the kind, a line `Plugin: <plugin>` and a line `Marketplace: <marketplace>`; the `h1`, the diagram labels, the lists and the index SHALL use its qualified name. An item of a loose folder SHALL have neither line. Two items with one plain name in different plugins SHALL have two pages.

#### Scenario: Agents with one name
- **WHEN** the plugins `writing` and `review` of the marketplace `northwind-skills` each hold the agent `reviewer`
- **THEN** `agents/writing--reviewer.md` and `agents/review--reviewer.md` exist, each with its own plugin line, and the index lists both

#### Scenario: Loose skill page
- **WHEN** a skill comes from a loose folder
- **THEN** its page has no plugin or marketplace line

## MODIFIED Requirements

### Requirement: Page file names
A loose name SHALL be the page's file name when it matches `^[a-z0-9]+(-[a-z0-9]+)*$`, has at most 64 characters and is not a Windows device name (`con`, `prn`, `aux`, `nul`, `com0`–`com9`, `lpt0`–`lpt9`). A qualified name `<plugin>:<name>` whose two parts both match that pattern SHALL be `<plugin>--<name>` when that has at most 64 characters (a valid loose name never holds `--`, so the two forms cannot clash). Any other name SHALL be written as `_` and the lowercase hexadecimal of its UTF-8 bytes; when that has more than 64 characters, its first 52 characters, `-`, and the first 11 hexadecimal digits of the SHA-256 of those bytes.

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

#### Scenario: Qualified name
- **WHEN** the plugin `writing` holds the skill `draft`
- **THEN** its page is `skills/writing--draft.md`

#### Scenario: Qualified name with an invalid part
- **WHEN** the plugin `writing` holds a skill named `Draft`
- **THEN** its page is the hexadecimal form of `writing:Draft`
