## 1. Server and command

- [x] 1.1 `src/site/preview.ts`: the server (paths, Host check, methods, headers, redirects). Check: `npx vitest run test/unit/preview.test.ts` (scenarios Folder without a slash, Folder without an index, Other methods, HEAD, Dot segments, Hidden names, Link out of the folder, Other Host header, Security headers, Old addresses).
- [x] 1.2 `src/site/preview-command.ts`, `src/cli.ts`: options, marker check, port errors, signals, usage line. Check: `npx vitest run test/integration/preview.test.ts` (scenarios Missing folder, Extra argument, Folder not found, Bad port, No host option, Not a build, Port in use, Bound address, Serving a build, Stopping).

## 2. Documentation

- [x] 2.1 `docs/local.md`, `docs/site.md`, `docs/architecture.md`, `docs/roadmap.md`, `AGENTS.md`, `README.md`. Check: `npx vitest run test/integration/docs.test.ts`.

## 3. Integration

- [x] 3.1 Full suite and the specs. Check: `npm run build && npm test`, `npx openspec validate local-preview --strict`.

| Capability | Scenarios | Test |
|---|---|---|
| preview-command | Folder without a slash, Folder without an index, Other methods, HEAD, Pages and files, Dot segments, Hidden names, Link out of the folder, Other Host header, Security headers, Old addresses | test/unit/preview.test.ts (unit) |
| preview-command | Missing folder, Extra argument, Folder not found, Bad port, No host option, Not a build, Port in use, Bound address, Serving a build, Stopping | test/integration/preview.test.ts (integration) |
