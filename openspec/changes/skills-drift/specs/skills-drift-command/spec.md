## ADDED Requirements

### Requirement: Command and options
`stackledger skills drift [--claude-dir <folder>] [--format text|json]` SHALL compare the Claude Code plugins installed on this machine with the marketplaces they come from. The Claude folder is `--claude-dir`, else `CLAUDE_CONFIG_DIR`, else `~/.claude`. The format is `text` by default. A usage problem (an unknown option or format, a positional argument, an empty `--claude-dir`), a Claude folder that is not found and an `installed_plugins.json` that is not found SHALL exit 2 with a fixed message and the usage, with stdout empty. `--help` prints the usage.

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
The command SHALL read `<claude-dir>/plugins/installed_plugins.json`: an object whose `plugins` member maps `plugin@marketplace` to one install or a list of installs, each with a string `version` and optionally a string `scope`. Both layouts of Claude Code (a single object per key and a list per key) SHALL be accepted. The key splits at its last `@`; a plugin name or marketplace name that is not lowercase letters and digits with single hyphens, a key without `@` and an install without a string version SHALL be skipped with a warning naming the key, and the other entries SHALL still be compared. A file that is not JSON, not an object, over 1 MiB or not a regular file SHALL exit 2 with a fixed message. At most 1000 installs are read; the excess SHALL be counted in a warning.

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
For each marketplace of an installed plugin the command SHALL find its clone from `<claude-dir>/plugins/known_marketplaces.json` (the entry's `installLocation`, else `<claude-dir>/plugins/marketplaces/<name>`) and read `.claude-plugin/marketplace.json` there. The clone's real path SHALL be inside the real path of `<claude-dir>/plugins`, else the marketplace is not read. For each listed plugin whose `source` is a folder of the marketplace, the version SHALL be the `version` of that plugin's `.claude-plugin/plugin.json`, else the `version` of the marketplace entry; a plugin with a remote source has the entry's `version` only. Nothing is fetched and no program runs.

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
Each installed plugin SHALL get exactly one status. `current`: the installed and the declared version are equal. `behind` and `ahead`: both are `major.minor.patch` versions (an optional `-pre-release` sorts below its release and `+build` is ignored) and the installed one is lower or higher. `different`: they differ and are not both so. `unversioned`: the marketplace lists the plugin and declares no version. `unlisted`: the marketplace is read and does not list the plugin. `marketplace-missing`: the marketplace has no entry in `known_marketplaces.json` or no `marketplace.json` in its clone. `marketplace-unreadable`: the clone or its manifest cannot be read, or is outside the plugins folder. Plugins a read marketplace lists that have no install SHALL be counted as `available`.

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
Text output SHALL be one line per install, sorted by marketplace, plugin and scope: `<plugin>@<marketplace> <scope> <installed> -> <declared|-> <status>`, then a counts line `plugins: N, current: N, behind: N, ahead: N, different: N, unversioned: N, unlisted: N, marketplace-missing: N, marketplace-unreadable: N, available: N`. JSON output SHALL be one object with `plugins` (the rows with `plugin`, `marketplace`, `scope`, `installed`, `declared`, `status`), `available` (`plugin`, `marketplace`, `declared`), `warnings` and `summary`, with U+007F to U+009F written as `\u` escapes. Names, versions and scopes SHALL lose control characters in text. The exit code SHALL be 0 whenever the comparison was made, whatever the statuses. Warnings go on stderr, one line each.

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
