## 1. Reading and comparing

- [x] 1.1 `src/skills/plugins-installed.ts`: read `installed_plugins.json` and `known_marketplaces.json` (layouts, keys, limits, warnings). Check: `npx vitest run test/unit/plugins-drift.test.ts` (scenarios Reading installed plugins).
- [x] 1.2 `src/skills/plugins-drift.ts`: read a clone's versions, version order, statuses, rows and counts. Check: `npx vitest run test/unit/plugins-drift.test.ts` (scenarios Reading the marketplace clones, Statuses).

## 2. Command

- [x] 2.1 `src/skills/drift-command.ts`, `src/skills/command.ts`, `src/cli.ts`: the options, the output, the exit codes, the usage line. Check: `npx vitest run test/integration/skills-drift.test.ts` (scenarios Command and options, Output, Read only and offline).

## 3. Example and documentation

- [x] 3.1 `examples/northwind-claude/`: a fictitious Claude Code folder; the integration test runs the command on it.
- [x] 3.2 `docs/skills.md`, `docs/architecture.md`, `docs/roadmap.md`, `AGENTS.md`, `README.md`, ADR 11 note. Check: `npx vitest run test/integration/docs.test.ts`.

## 4. Integration

- [x] 4.1 Full suite. Check: `npm run build && npm test`.

| Capability | Scenarios | Test |
|---|---|---|
| skills-drift-command | Default folder, Option wins, Folder not found, No plugins file, Unknown format, Extra argument, Not JSON, Nothing changes, No network, Not a regular file, Text lines, JSON, Hostile names, Same input same output | test/integration/skills-drift.test.ts (integration) |
| skills-drift-command | List of installs, Single object, Bad key, Install without a version, Version from the plugin manifest, Version from the entry, Remote plugin, Clone outside the plugins folder, Plugin folder that leaves the clone, Current, Behind, Ahead, Pre-release, Not semantic versions, Unversioned, Unlisted, Marketplace not added, Clone missing, Marketplace manifest unusable, Available | test/unit/plugins-drift.test.ts (unit) |
