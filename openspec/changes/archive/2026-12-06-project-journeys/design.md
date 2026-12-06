## Context

The site is built from two sources: the catalogue (components) and the skill set (journeys, skills, marketplaces). `buildSiteData` sees only the catalogue and `buildSkillsData` only the set; `prepareBuild` in `src/site/build.ts` is the one place that has both.

## Decisions

- **Key: `stackledger/journeys`.** An annotation, because a component annotation is where a catalogue already names things outside it (`stackledger/brew`). The value follows the discovery annotations (comma-separated, spaces ignored), so `identifiers()` is reused. A label was rejected: label values cannot hold a list in Backstage's format. A field in `spec` was rejected: it would change the shared component schema, and `stackledger/` annotations are the place for stackledger's own keys.
- **Names are line names, not titles or codes.** `metadata.name` of the skills map `Line`, compared ignoring ASCII case, like the lines of the software map. A name is stable; a title is prose.
- **The view is computed in `src/site/project-journeys.ts`** from `SkillsData` (already cleaned and linked) and the annotation names. It is a pure function. `prepareBuild` adds the result to each `ComponentPage` as `skillJourneys` and to each skills map line as `followedBy`. The pages never import skills code, as for the Skills section.
- **What the view holds for a component:** `journeys` (the declared journeys that are drawn: badge, title), `skills` (the stops of those journeys, each once, in order of first appearance, skills and agents with their kind), `marketplaces` (the marketplaces of those stops, each once, in order of first appearance; the items of a loose folder give one entry named Loose skills), `unknown` (names that match no drawn journey). A component that declares nothing has no `skillJourneys`.
- **When the section shows:** the component page has "Skill journeys" only when the build has a skill set and the component declares at least one journey. Without a skill set nothing is drawn; the report says how many components declare journeys.
- **Unknown names are report lines, not problems of `validate`:** `validate` has no skill set, so it cannot know. `skills validate` has no catalogue. The build is the only place that sees both, and it already prints notes.
- **A journey is "not drawn" when the skills map does not draw it** (it has fewer than two resolved stops); the page cannot link what the map does not show, so the name is listed as unknown.

## Risks

A component that follows many journeys lists many skills; the page shows each once, and the per-journey grouping is kept in the journey list so a reader can follow which journey brings which skill.
