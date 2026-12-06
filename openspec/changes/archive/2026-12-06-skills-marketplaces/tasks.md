## 1. Code

- [x] 1.1 `src/skills/resolve.ts`: the name index and the resolution order (own plugin, exact, only plugin item, ambiguous). Check: `npx vitest run test/unit/skills-resolve.test.ts` (scenarios of Name resolution).
- [x] 1.2 `src/skills/marketplace.ts`: read and check `marketplace.json` and `plugin.json` (bounded read, secret rules, name and source rules, 500 plugins). `src/skills/walk.ts`: recognise a marketplace root at the top of a given folder, walk each plugin's `skills` and `agents` below its path with the same code and the ignore file, record plugin and marketplace on each found item, skip remote plugins with a warning. Check: `npx vitest run test/unit/skills-marketplace.test.ts`.
- [x] 1.3 `src/skills/source.ts`: qualified names, `plain`, `plugin` and `marketplace` on skills and agents, uniqueness per plugin, resolved relations and preloads, ambiguity. `src/skills/lines.ts`, `metro.ts`: resolved references and zones. Check: `npx vitest run test/unit/skills-*.test.ts`.
- [x] 1.4 `src/skills/graph.ts`, `mermaid.ts`: plugin and marketplace on nodes and item pages, `plugin--name` page file names. `src/site/skills-data.ts` and `site/src/components/SkillItem.astro`: plugin line on pages. Check: `npx vitest run test/unit/skills-map.test.ts test/unit/site-skills-data.test.ts`.

## 2. Tests and documentation

- [x] 2.1 One test per scenario, named after it. The fixture is a fictitious marketplace, `examples/northwind-marketplace/` (two plugins, a same-named agent in both, a remote plugin), built in temporary folders for unit tests.
- [x] 2.2 Integration and browser tests: `skills validate`, `skills map --check` and `build --skills` on the example marketplace; a site page of each same-named agent.
- [x] 2.3 `docs/skills.md`, `README.md`, `AGENTS.md`, `docs/architecture.md` (module map) and `docs/roadmap.md` (row delivered). Check: `npx vitest run test/integration/docs.test.ts`.

## 3. Integration

- [x] 3.1 Full suite. Check: `npm run build && npm test && npm run test:browser`.

| Capability | Scenarios | Test file |
|---|---|---|
| skill-source | Marketplace root, Marketplace manifest, Plugin entries, Plugin sources, Remote plugins, Plugin contents, Plugin manifest, Qualified names, Same name in two plugins, One read per item (plugin order), Folders with nothing found (marketplace) | test/unit/skills-marketplace.test.ts |
| skill-source | Name resolution, Resolved relations, Ambiguous names, Qualified references, Declared relations, Preloaded skills, Unique names, Playbook zones | test/unit/skills-resolve.test.ts |
| skills-map-command | Plugin on item pages, Qualified page file names, Page file names, Output in a plugin's agents folder | test/unit/skills-marketplace-map.test.ts, test/integration/skills-marketplace.test.ts |
| build-command | Output in a plugin's agents folder | test/integration/skills-marketplace.test.ts (the `skills map` guard; the build guard shares its code path and is checked by inspection) |
| skills-site | Plugin on skills pages | test/integration/skills-marketplace.test.ts, test/unit/skills-marketplace-map.test.ts, test/browser/site-skills.spec.ts |
