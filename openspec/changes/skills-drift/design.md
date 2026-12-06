## Context

`readMarketplace(root, prefix)` reads a marketplace folder's manifest and the plugin entries that are local folders; it does not return versions and skips remote entries. Mac discovery reads this machine through a `Host` and writes a snapshot; `drift` compares that snapshot with the catalogue. Here there is nothing to snapshot: two small JSON files and the marketplace clones already on disk.

## Decisions

- **No snapshot, no `Host`.** Alternatives: a `claude-plugins` source of `discover` writing into the snapshot (but that source would need the snapshot schema, its consistency rules and a secret guard for data that is already a file on disk, and a person would run two commands to see a version); a `Host` with `readdir`/`readFile` (but the bounded non-blocking reader `readBounded` already exists and tests use a temporary folder through `--claude-dir`). The command is therefore three small modules in `src/skills/` and reads with `readBounded`.
- **A new reader for versions instead of widening `readMarketplace`.** `readMarketplace` stays as it is (its tests and the site depend on its shape). `src/skills/plugins-drift.ts` reads the clone's `marketplace.json` itself for `name`, `version` and whether the source is a folder, then the plugin's `plugin.json` `version`, with the same `insideRoot` and `realpath` checks.
- **Version order.** Both sides are compared as `major.minor.patch` (a pre-release sorts below its release, build metadata is ignored); any other pair that differs is `different`, never guessed. Claude Code versions by `plugin.json` `version` first, then the marketplace entry, then the commit; the command does the first two and reports `unversioned` for the rest.
- **Rows, not a catalogue.** The result is a list of rows (`plugin`, `marketplace`, `scope`, `installed`, `declared`, `status`) and counts; JSON adds `available` (listed, not installed) and the warnings.

## Risks

Claude Code may change the layout of its files. The reader accepts the two layouts it knows, skips what it cannot use with a warning, and the spec's fixtures document the shape; the layout is a proposal Bruno confirms against his Claude Code version.
