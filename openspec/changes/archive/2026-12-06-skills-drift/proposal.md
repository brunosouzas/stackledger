## Why

[ADR 11](../../../docs/adr/0011-skills-are-read-from-plugin-marketplaces.md) says a marketplace is read from its repository and that "what a tool has installed on a machine is the business of `skills-drift`, which runs only on that machine". SW-166 was first planned as a comparison of the skills several agent tools have installed with the skills ledger. Bruno rescoped it on 2026-12-05: compare, on the Mac only and read-only, the Claude Code plugins installed (and their versions) with the marketplaces they come from. Hermes is dropped; Codex, Copilot and Cursor are not decided here.

Today nothing tells a person that a plugin on this Mac is behind the marketplace it came from, was removed from it, or comes from a marketplace that is no longer added.

## What Changes

These points are proposals for the owner to confirm; each is marked **Proposal** and listed again in the pull request.

- New command `stackledger skills drift [--claude-dir <folder>] [--format text|json]`. It reads the Claude Code folder of this machine and prints, for each installed plugin, its installed version, the version the marketplace clone on this machine declares, and a status. It writes nothing, runs no program and makes no network call.
- **Proposal: how installed plugins are read.** From `<claude-dir>/plugins/installed_plugins.json` (keys `plugin@marketplace`; each value one install or a list of installs with `version`, `scope`, `installPath`, `gitCommitSha`; the two layouts of Claude Code's file, version 1 and 2, are accepted) and `<claude-dir>/plugins/known_marketplaces.json` (marketplace name to `installLocation`). The layout is checked against a fictitious fixture shaped after the current Claude Code documentation, never against the real `~/.claude`; a field that is missing or of another type skips that entry with a warning, so a change in Claude Code's files costs a warning, not a crash.
- **Proposal: the folder.** `--claude-dir`, else `CLAUDE_CONFIG_DIR`, else `~/.claude`. No operating-system check: nothing macOS-specific is read, so the command also works where that folder exists; the scope "the Mac only" is that it reads one machine and never a repository.
- **Proposal: the comparison is with the local clone.** The version a marketplace declares is read from its clone under `<claude-dir>/plugins` (as `readMarketplace` reads any marketplace folder): the plugin's own `.claude-plugin/plugin.json` `version`, else the marketplace entry's `version`. The clone is as fresh as the last time Claude Code updated it, and the command never fetches, so "behind" means behind the clone on this machine. A marketplace whose `installLocation` is outside `<claude-dir>/plugins` (a directory added by path) is reported as not read.
- **Proposal: the statuses** `current`, `behind`, `ahead`, `different` (versions that are not both semantic versions), `unversioned` (the marketplace declares no version), `unlisted` (the plugin is no longer in its marketplace), `marketplace-missing` (not added or no clone) and `marketplace-unreadable`; plugins the marketplace lists that are not installed are counted and listed in the JSON as `available`.
- **Proposal: exit codes as `drift`.** 0 whenever the comparison was made, drift or not; 2 for a usage problem or when the Claude folder or `installed_plugins.json` is not found; 1 for an internal failure.
- A fictitious example, `examples/northwind-claude/`, a Claude Code folder with installed plugins and two marketplace clones.

## Capabilities

### New Capabilities

- `skills-drift-command`: `stackledger skills drift`.

### Modified Capabilities

None. `drift-command` (software) and `skills-validate-command` are unchanged.

## Out of scope

- Hermes, Codex, Copilot, Cursor and any other tool; skills of other tools stay unread.
- Fetching or updating anything, including `git fetch` of a clone; the command only compares what is on disk.
- Reading the plugin cache (`<claude-dir>/plugins/cache`) or any installed plugin's content; only versions are compared.
- Matching installed plugins to a catalogue or to the skills map, and software links (SW-167).
- A snapshot file: the data is two small JSON files, read each time.

## Implicit requirements

- **Errors and invalid input:** requirement. Usage, missing folder and missing `installed_plugins.json` exit 2 with a fixed message; an entry that cannot be used is skipped with a warning, never a throw.
- **Limits:** requirement. Each JSON file is at most 1 MiB; at most 1000 installs and 500 marketplace entries per clone are read; the excess is counted.
- **Repetition and idempotency:** requirement. Output depends only on the files read; rows are sorted by marketplace, plugin and scope.
- **Concurrency:** n/a: one read-only process.
- **Security:** requirement. Read only: no program, no network, no write; files are opened non-blocking and must be regular files; a marketplace name is checked before it becomes part of a path; a clone or plugin folder whose real path leaves `<claude-dir>/plugins` is not read; no installed file's content is shown except names, versions and scopes, cleaned of control and format characters; at most 50 warnings are printed.
- **Logs and observability:** requirement. Warnings go on stderr, one line each, with a counts line.

## Documentation

- `docs/skills.md` (a Drift section), `docs/architecture.md` (module map), `docs/roadmap.md` (row 5 delivered), `AGENTS.md` (implemented list), `README.md`, `docs/adr/0011-...` gets a short note that the clone, not the plugin cache, is what drift reads.
- `examples/northwind-claude/`.
- Brain vault: the stackledger roadmap and changelog, after the merge.
