## Why

[ADR 11](../../../docs/adr/0011-skills-are-read-from-plugin-marketplaces.md) says a project declares the journeys it follows, never skill by skill, and that a per-project view is computed from them. `skill-journeys` (#69) drew the journeys as the lines of the skills map, but nothing connects a project of the catalogue to them: to know which skills and marketplaces a project depends on, someone would have to keep a list by hand, which goes stale.

## What Changes

- A component declares its journeys with the annotation `stackledger/journeys`: a list of journey names separated by commas, as the discovery annotations are. A journey name is the `metadata.name` of a `Line` in the skills map file, compared ignoring ASCII case.
- `stackledger validate` accepts the key (today any other `stackledger/` key is a warning) and warns about an empty name and a name written twice. It cannot check the names against the journeys: the skills map file is read only with a skill set.
- `stackledger build` with a skill set computes, for each component that declares journeys, the per-project view: the journeys it follows, the skills and agents on those journeys (each once, in journey order) and the marketplaces they come from. The component page shows it as "Skill journeys". Nothing per skill is stored in the catalogue.
- `/skill-map/` lists, under each journey, the components that follow it.
- The build report names every declared journey that matches no drawn journey (one line per component and name), and, when the build has no skill set, says how many components declare journeys that nothing reads.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `catalogue`: the key `stackledger/journeys` and its warnings.
- `skills-site`: the component page's "Skill journeys" and the "Followed by" lists of the skills map page.
- `build-command`: the report lines about declared journeys.

## Out of scope

- Named maps and stations of any kind (`named-maps`, SW-349), the labels of the map (SW-353), the `stackledger-catalog` repository's data (SW-350).
- Per-skill lists in the catalogue, or any inference of a project's journeys from its code or its skills: journeys are declared by hand (ADR 3, ADR 11).
- Journeys of a project in `stackledger drift`, the MCP server (its catalogue tools are unchanged) and the `staff` view (the site builds from the `full` view only; `staff` is deprecated).
- A command that prints the per-project view: it is a page.

## Implicit requirements

- **Errors and invalid input:** requirement. Empty, repeated and unknown names are warnings or report lines, never errors; the other names are still read. A journey that is declared but not drawn (fewer than two stops resolve) counts as unknown.
- **Limits:** requirement. Annotation values are bounded by the 1 MiB catalogue file limit; each journey and each skill appears once on a page.
- **Repetition and idempotency:** requirement. Two spellings of one name are one journey; output depends only on the files.
- **Concurrency:** n/a: one read-only process.
- **Security:** requirement. Names come from files and are cleaned of control and format characters before any page or report line shows them; the page escapes them; no absolute path is added. The annotation holds names of journeys, never a credential (the secret scan already covers annotations).
- **Logs and observability:** requirement. Every unmatched name is reported with its component.

## Documentation

- `docs/skills.md`, `docs/catalogue-format.md`, `docs/site.md`, `docs/architecture.md` (module map), `docs/roadmap.md` (row delivered), `AGENTS.md` (implemented list), `README.md`; ADR 11's open key is closed in `docs/skills.md` and the roadmap, ADR 11 itself is unchanged.
- `examples/northwind-journeys/`: components that follow journeys.
- Brain vault: the stackledger roadmap and changelog, after the merge.
