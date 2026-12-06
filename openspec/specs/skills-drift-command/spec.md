# skills-drift-command Specification

## Purpose
Defines `stackledger skills drift`, the command that compares the Claude Code plugins installed on this machine with the marketplace clones Claude Code keeps beside them, and prints each plugin's installed version, the declared version and a status. It only reads files: no program, no network, no write.

## Requirements

### Requirement: Command and options
`stackledger skills drift [--claude-dir <folder>] [--format text|json]` SHALL compare the Claude Code plugins installed on this machine with their marketplaces. The folder is `--claude-dir`, else `CLAUDE_CONFIG_DIR`, else `~/.claude`; the format is `text` by default. A usage problem, a missing Claude folder or a missing `installed_plugins.json` SHALL exit 2 with a fixed message and the usage, stdout empty.

#### Scenario: Default folder
- **WHEN** `CLAUDE_CONFIG_DIR` names a folder with installed plugins and `--claude-dir` is absent
- **THEN** the plugins of that folder are compared

#### Scenario: Option wins
- **WHEN** both `--claude-dir` and `CLAUDE_CONFIG_DIR` are given
- **THEN** `--claude-dir` is used

#### Scenario: Folder not found
- **WHEN** the Claude folder does not exist
- **THEN** the exit code is 2, stderr says no Claude Code folder was found and shows the usage, and stdout is empty

#### Scenario: No plugins file
- **WHEN** the folder exists but has no `plugins/installed_plugins.json`
- **THEN** the exit code is 2 with a fixed message that no installed plugins were found

#### Scenario: Unknown format
- **WHEN** `--format yaml` is given
- **THEN** the exit code is 2 and the message lists the allowed formats

#### Scenario: Extra argument
- **WHEN** a positional argument follows `skills drift`
- **THEN** the exit code is 2

### Requirement: Reading installed plugins
The command SHALL read `plugins/installed_plugins.json` of the Claude folder: `plugins` maps `plugin@marketplace` to one install or a list, each with a string `version` and an optional `scope` (default `user`). A key that is not `plugin@marketplace` with lowercase names, or an install without a version, SHALL be skipped with a warning naming it. An unusable file (not JSON, over 1 MiB, not a regular file) SHALL exit 2 with a fixed message. At most 1000 installs are read.

#### Scenario: List of installs
- **WHEN** a key holds two installs, scopes `user` and `project`
- **THEN** each is a row with its scope

#### Scenario: Single object
- **WHEN** a key holds one object with a `version`
- **THEN** it is one row whose scope is `user`

#### Scenario: Bad key
- **WHEN** a key is `smithy` with no `@`, or `Bad Name@market`
- **THEN** that entry is skipped with a warning and the rest are compared

#### Scenario: Install without a version
- **WHEN** an install has no string `version`
- **THEN** it is skipped with a warning

#### Scenario: Not JSON
- **WHEN** `installed_plugins.json` is not valid JSON
- **THEN** the exit code is 2 and the message does not show the file's content

### Requirement: Reading the marketplace clones
For each marketplace of an installed plugin the command SHALL read its clone: the `installLocation` of `known_marketplaces.json`, else `plugins/marketplaces/<name>`. Every path read (clone, manifests, plugin folders) SHALL have a real path inside the real path of `plugins/`, else it is not read. A plugin's version is its `plugin.json` `version`, else its marketplace entry's `version`. Nothing is fetched.

#### Scenario: Version from the plugin manifest
- **WHEN** a plugin's `plugin.json` says `1.4.0` and the marketplace entry says `1.3.0`
- **THEN** the declared version is `1.4.0`

#### Scenario: Version from the entry
- **WHEN** the plugin has no `plugin.json` version and the entry says `1.3.0`
- **THEN** the declared version is `1.3.0`

#### Scenario: Remote plugin
- **WHEN** the entry's `source` is an object and it has a `version`
- **THEN** that version is declared and nothing is contacted

#### Scenario: Clone outside the plugins folder
- **WHEN** `installLocation` is a folder outside `<claude-dir>/plugins`, or a link that leads out of it
- **THEN** the marketplace is `marketplace-unreadable` and nothing in that folder is read

#### Scenario: Plugin folder that leaves the clone
- **WHEN** a plugin's `source` is `./` followed by a path whose real path leaves the clone
- **THEN** its `plugin.json` is not read and the entry's version, if any, is used

### Requirement: Statuses
Each installed plugin SHALL get one status: `current` (equal versions), `behind` or `ahead` (both `major.minor.patch`, pre-release below its release, build ignored), `different` (unequal, not both so), `unversioned` (listed, no version), `unlisted` (marketplace read, plugin not listed), `marketplace-missing` (not added or no clone) or `marketplace-unreadable`. Listed plugins with no install SHALL be counted as `available`.

#### Scenario: Current
- **WHEN** both versions are `1.2.0`
- **THEN** the status is `current`

#### Scenario: Behind
- **WHEN** the installed version is `1.2.0` and the clone declares `1.10.0`
- **THEN** the status is `behind`

#### Scenario: Ahead
- **WHEN** the installed version is `2.0.0` and the clone declares `1.9.0`
- **THEN** the status is `ahead`

#### Scenario: Pre-release
- **WHEN** the installed version is `1.3.0-rc.1` and the clone declares `1.3.0`
- **THEN** the status is `behind`

#### Scenario: Not semantic versions
- **WHEN** the installed version is `a1b2c3d` and the clone declares `e4f5a6b`
- **THEN** the status is `different`

#### Scenario: Unversioned
- **WHEN** the marketplace lists the plugin with no version anywhere
- **THEN** the status is `unversioned`

#### Scenario: Unlisted
- **WHEN** the clone's manifest does not list an installed plugin
- **THEN** the status is `unlisted`

#### Scenario: Marketplace not added
- **WHEN** an installed plugin names a marketplace that is not in `known_marketplaces.json`
- **THEN** the status is `marketplace-missing`

#### Scenario: Clone missing
- **WHEN** the marketplace is known but its clone folder does not exist
- **THEN** the status is `marketplace-missing`

#### Scenario: Marketplace manifest unusable
- **WHEN** the clone's `marketplace.json` is not valid JSON
- **THEN** the status is `marketplace-unreadable`, with a warning

#### Scenario: Available
- **WHEN** a read marketplace lists a plugin that no install names
- **THEN** it is counted as available and listed in the JSON output, and is not a row of the comparison

### Requirement: Output
Text output SHALL be one line per install, sorted by marketplace, plugin and scope, `<plugin>@<marketplace> <scope> <installed> -> <declared|-> <status>`, then a counts line. JSON SHALL be one object with `plugins`, `available`, `warnings` and `summary`, U+007F to U+009F escaped. Control and format characters SHALL be removed from text. The exit code SHALL be 0 whenever the comparison was made. Warnings go on stderr, one line each, at most 50.

#### Scenario: Text lines
- **WHEN** two plugins are installed
- **THEN** stdout has two lines in order of marketplace, plugin and scope and the counts line

#### Scenario: JSON
- **WHEN** `--format json` is given
- **THEN** stdout is one JSON object with `plugins`, `available`, `warnings` and `summary`

#### Scenario: Hostile names
- **WHEN** a version contains ESC or U+009B
- **THEN** neither appears raw in the text output and the JSON has them escaped

#### Scenario: Same input, same output
- **WHEN** the command runs twice on the same folder
- **THEN** the outputs are identical

### Requirement: Read only and offline
The command SHALL write nothing (not in the Claude folder, not anywhere), SHALL run no program and SHALL make no network call. Files SHALL be opened for reading without blocking and must be regular files; one that is not, cannot be read or is over 1 MiB SHALL be reported, never thrown.

#### Scenario: Nothing changes
- **WHEN** the command runs on a folder
- **THEN** no file or folder under it, or anywhere else, is created, changed or removed

#### Scenario: No network
- **WHEN** the command runs with every network call trapped
- **THEN** it completes and none was attempted

#### Scenario: Not a regular file
- **WHEN** `known_marketplaces.json` is a folder or a FIFO
- **THEN** every marketplace is `marketplace-missing` and the command does not hang
