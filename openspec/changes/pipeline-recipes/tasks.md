## 1. Recipes and documentation

- [x] 1.1 `examples/pipelines/` (three recipes, README) and `docs/pipelines.md`. Check: `npx vitest run test/unit/pipeline-recipes.test.ts`.
- [x] 1.2 Links and status: `README.md`, `docs/architecture.md`, `docs/roadmap.md`, `AGENTS.md`. Check: `npx vitest run test/unit/pipeline-recipes.test.ts`, `npx vitest run test/integration/docs.test.ts`.

## 2. Integration

- [x] 2.1 Full suite and `openspec validate pipeline-recipes --strict`. Check: `npm run build && npm test`.

| Capability | Scenarios | Test |
|---|---|---|
| pipeline-recipes | Files and links, Order and date, Full history, Exact versions, Pins agree, Artifact, No deploy no secret, Parse | test/unit/pipeline-recipes.test.ts (unit) |
