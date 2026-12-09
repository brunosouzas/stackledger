## 1. Pin and rule IDs

- [x] 1.1 `src/skills/standard.ts`, `src/source.ts`, `src/skills/frontmatter.ts`, `read.ts`, `source.ts`, `marketplace.ts`, `walk.ts`, `software.ts`: the version, the rule list and the ID on each problem. Check: `npx vitest run test/unit/skills-standard.test.ts`.
- [x] 1.2 `src/skills/command.ts`, `src/cli.ts`: the ID in text output, `rule` and `standard` in JSON, the version in `--help`. Check: `npx vitest run test/integration/skills-validate.test.ts test/integration/software-links.test.ts`.

## 2. Documentation

- [x] 2.1 `docs/skills.md`, `docs/catalogue-format.md`, `skills/stackledger-skill-sets/SKILL.md`, `docs/architecture.md`, `docs/roadmap.md`, `AGENTS.md`. Check: `npx vitest run test/integration/docs.test.ts`.

## 3. Integration

- [x] 3.1 Full suite. Check: `npm run build && npm test`.

| Capability | Scenarios | Test |
|---|---|---|
| validate-command | Skill-software rule | test/integration/software-links.test.ts |
| skills-validate-command | Problem line, Problem that breaks no rule, Rule and standard version, Marks match the code, Each checked rule is reported, Help names the standard | test/unit/skills-standard.test.ts, test/integration/skills-validate.test.ts, test/integration/software-links.test.ts |
