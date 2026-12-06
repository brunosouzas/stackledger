## Why

[ADR 11](../../../docs/adr/0011-skills-are-read-from-plugin-marketplaces.md) says the skills map draws journeys (kinds of work) as lines and marketplaces as zones. `skills-marketplaces` (#65) made the set read marketplaces and name their items `plugin:skill`, but the map still asks every zone to be a playbook, and its text still says "playbook". The skills map file can also live only at the top of a skills folder, though journeys are about work, not about one marketplace.

## What Changes

- A line is a journey: a kind of work, written by hand in the skills map file with the existing `Line` kind. No playbook is needed for a line or a zone. Nothing is inferred: the tool draws only the journeys the file declares.
- A zone may name a marketplace of the set (`spec.zones[].name`: `northwind-skills`, or `marketplace:northwind-skills`); its members are the skills and agents of that marketplace's plugins. The reserved name `loose` is the zone of the items that come from no marketplace. A zone may still name a playbook (`playbook:<name>` or a plain name). A plain name that is both a playbook and a marketplace is an error that asks for the prefix.
- Stops may be plain (`skill:editor`) or qualified (`skill:review:checklist`, `agent:writing:reviewer`), as already resolved by `skills-marketplaces`; this change specifies it for the map file, with the ambiguous plain name as an error.
- Interchanges: an item that is a stop of two or more lines is drawn as an interchange (the map engine already does this); an item on no line stays in the lists and pages and is not drawn.
- The skills map file may also live in the catalogue repository: `spec.skills.map` of the `Settings` names it (a path relative to the catalogue folder, ending in `stackledger-skills.yaml`), and `stackledger skills validate --map <file>` checks such a file against the folders given. The old place (the top of a given folder) keeps working; the catalogue still never reads a file with that name as catalogue documents.
- `/skill-map/`: the zone filter says Marketplace (or Playbook, or Zone when both appear), the lead says a line is a journey, and the empty page names both places a map file can be.
- `stackledger skills validate` checks a map file's zones against marketplaces too.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `skill-source`: journeys, zones that are marketplaces or `loose`, qualified stops, an extra map file read first.
- `catalogue`: `spec.skills.map` in the Settings.
- `build-command`: the map file named by the Settings.
- `skills-validate-command`: `--map <file>` and the usage line.
- `metro-map`: zone keys of marketplace zones.
- `skills-site`: the skill map page's texts and zone filter.

## Out of scope

- Project journeys (`project-journeys`, SW-348), named maps (SW-349), the `stackledger-catalog` repository's own files (SW-350), the website of tenavu and the brand mark.
- Inferring a journey, or a position, from skill text or from plugins: journeys are written by hand (ADR 3, ADR 11). No new layout feature: stations without a position are placed by the engine, and the build report suggests positions as before.
- `stackledger skills map` (Markdown pages) does not draw journeys or zones; it is unchanged.
- A `--map` option on `build` (the Settings names the file), several map files in the Settings, and fetching a marketplace.

## Implicit requirements

- **Errors and invalid input:** requirement. A zone that names nothing, a name that is ambiguous, a map path that is absolute, not named `stackledger-skills.yaml` or missing are problems on their own path; the rest of the map is still read.
- **Limits:** requirement. The map file named by the Settings shares the 1 MiB limit and the secret rules of every map file.
- **Repetition and idempotency:** requirement. Two spellings of one zone are one zone; the same file given by the Settings and found at the top of a folder is read once. Output depends only on the files.
- **Concurrency:** n/a: one read-only process.
- **Security:** requirement. The Settings path is relative to the catalogue folder, as `spec.skills.folders`; the file goes through the secret rules and the output carries no absolute path.
- **Logs and observability:** requirement. Every problem names its file and field; nothing is skipped silently.

## Documentation

- `docs/skills.md` (journeys, marketplace zones, the map file's places, the page), `docs/map.md`, `docs/catalogue-format.md` (Settings), `README.md`, `AGENTS.md` (implemented list), `docs/architecture.md` (module map), `docs/roadmap.md` (row delivered).
- Brain vault: the stackledger roadmap and changelog, after the merge.
