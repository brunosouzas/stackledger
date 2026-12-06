## Why

[ADR 12](../../../docs/adr/0012-several-named-maps-and-stations-of-any-kind.md) decided that a catalogue holds several named maps and that a station may be software or a skill. Today a catalogue has one `MapLayout`, the software map, and a `Line` may only stop at components. There is no way to draw the products of a family (tools, connectors and the skills that go with them) as one picture for the people who can open the site.

## What Changes

These are proposals for the owner to confirm; each is marked **Proposal** and listed again in the pull request.

- **Proposal: a named map is a `MapLayout` with `spec.lines`**, a list of `Line` names. Its `metadata.name` is the map's name and an optional `metadata.title` its title. A `MapLayout` without `spec.lines` stays the software map at `/map/` (at most one, as today). No new kind and no new file: the existing layout already holds stored positions and zones.
- **Proposal: a station refers to a skill as `skill:<name>`** (also `playbook:<name>` and `agent:<name>`), the exact form of the skills map file; a component stays `component:<name>`. A `Line` may then stop at either kind, in `spec.stops` and in the layout's `spec.stations`. A skill name may be qualified (`plugin:skill`) or plain, resolved as in the skills map file.
- **Proposal: a zone of a named map lists its members** (`members`, references), because a skill has no `stackledger/zone` label and a map may group software and skills. A software map's zones are unchanged.
- A line listed by a named map is drawn on that map only: the software map and `/journeys/` leave it out.
- `stackledger validate` learns about skills: with `--skills <folder>` (repeatable) or `spec.skills.folders` it checks that each skill stop and station names an item of the set; without a skill set it warns that they were not checked.
- `stackledger build` draws each named map at `/maps/<name>/`, lists them at `/maps/`, links them from the Software sub-navigation, and reports skill stops that are not drawn.
- **Proposal: the skills map stays as it is** (`/skill-map/`, its own file, ADR 11). It does not become a named map in this change; a named map in the catalogue and the skills map file do not interact.
- A fictitious example, `examples/northwind-family/`: a map of a product family with tools, connectors and skills.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `catalogue`: line stops of any kind, the named `MapLayout`, zone members.
- `validate-command`: `--skills` and the skill checks.
- `metro-map`: stations of any kind on one map, the named map's drawing.
- `catalogue-site`: the `/maps/` pages and the navigation.
- `build-command`: the report lines about named maps.

## Out of scope

- The tenavu website (SW-301, SW-302), Bruno's real family map (it belongs in the private `stackledger-catalog`, SW-350), the labels of the map (SW-353).
- Turning the skills map into a named map, or reading a map from a skills folder.
- Skills that declare the software they need, and links between software and skill pages (`skills-software-links`, SW-167); drift of installed skills (SW-166).
- A backdrop for named maps (`spec.map.backdrop` applies to the software map only), and `stackledger map` for a named map (the command still draws the software map).
- The MCP server and the `staff` view: they know the software map only.

## Implicit requirements

- **Errors and invalid input:** requirement. A skill stop or station that names no item, or is ambiguous, is an error of `validate`; the build skips it and reports it. A `spec.lines` entry that names no line, or is repeated, is an error. A named map with fewer than two drawable stops on any line is empty and says so.
- **Limits:** requirement. A map lists at most 50 lines; `members` and stations follow the 1 MiB file limit.
- **Repetition and idempotency:** requirement. Output depends only on the files; a line on two named maps is drawn on both.
- **Concurrency:** n/a: one read-only process.
- **Security:** requirement. Names come from files and are cleaned of control and format characters before a page or report line shows them; the map's name is a page path and keeps the catalogue name rule (ASCII letters, digits, `.`, `_`, `-`); the secret scan covers the layout as before; the maps are behind the same sign-in as the site (ADR 13).
- **Logs and observability:** requirement. Each stop that is not drawn is named in the build report with its map.

## Documentation

- `docs/catalogue-format.md`, `docs/site.md`, `docs/skills.md`, `docs/map.md`, `docs/architecture.md` (module map), `docs/roadmap.md` (row delivered), `AGENTS.md` (implemented list), `README.md`; ADR 12 gets a short note closing its open points (the skills map stays apart; a map is a `MapLayout` with `spec.lines`).
- `examples/northwind-family/`.
- Brain vault: the stackledger roadmap and changelog, after the merge.
