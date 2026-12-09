## Context

The diagnostics of a skill set are built at about forty sites in `src/skills/`. The standard's IDs are a fixed list; each site knows which rule it enforces.

## Decisions

- **The ID is set where the problem is made**, through `ruled(rule, problem)` and an optional `rule` argument of `at()`, with `StandardRule`, a union of the IDs the code reports, so a misspelt ID does not compile. Alternative: map messages to IDs afterwards by pattern: smaller diff, but a reworded message would lose its ID without a failing build.
- **`Problem.rule` is optional and shared** with the catalogue's problems, which never set it; JSON omits it when absent, so existing consumers see the same objects for the problems that break no rule.
- **Pin: a constant and a fixture copy.** `STANDARD_VERSION` plus `test/fixtures/skill-standard/SPEC.md`, compared by `test/unit/skills-standard.test.ts`. The alternative, a generated rule index checked in, adds a script to keep in step with the standard; the copy needs none and its diff is the review of a new version.
- **Checked means: marked `checked by stackledger`, or marked `not checked yet` with legacy keys checked** (the REL rules, until a release reads `skill-standard-*`). The test accepts exactly those, so a mark that is added, dropped or changed in a new copy fails the test until the code follows.
- **One output surface for the version:** the `standard` key of `--json` and a line of `--help`. The text output keeps its counts line, which pipelines parse.
- **The rule at the end of a text line**, in brackets, so the position, severity, field and message keep their places.
- **STR-4 is set by the caller** through `ReadLimit.rule`, because `readBounded` also reads files the standard does not bound (the ignore file, map files, installed plugin lists).

## Risks

An agent file's missing field or unclosed frontmatter is reported with the FM rule of the same check (`FM-3`, `FM-1`), as the standard's AGT-1 text itself says ("FM-2, FM-3"); the AGT-1 ID is on the warning for an agent file with no frontmatter. The standard's mark is made explicit in its own repository.

The standard's STR-4 mark says "a manifest over 1 MiB is a warning"; the code makes it a warning for a plugin manifest and an error for the marketplace manifest. The standard's mark is corrected in its own repository (a separate pull request), not here.
