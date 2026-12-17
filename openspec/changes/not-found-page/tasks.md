## 1. The page and its URLs

- [ ] 1.1 `site/src/pages/404.astro`, `root` prop in `site/src/layouts/Base.astro` (no tab, no sub-navigation for `not-found`). Check: `npx vitest run test/integration/site.test.ts -t "Page written|Root-absolute in the not-found page"`.
- [ ] 1.2 `src/site/relative.ts`: `relativise` skips `404.html`, its font link is root-absolute, the scan applies "Not-found page URLs" to it. Check: `npx vitest run test/unit/site-relative.test.ts -t "not-found page|Root-absolute URL in another page"`.
- [ ] 1.3 `test/browser/serve.mjs` answers an unknown path of the root site with `404.html` and 404, as Pages does. Check: `npm run test:browser -- -g "Unknown path on a host"`.

## 2. Documentation

- [ ] 2.1 `docs/hosting.md`, `docs/site.md`, `docs/architecture.md`, `AGENTS.md`. Check: `npx vitest run test/integration/docs.test.ts`.

## 3. Integration

- [ ] 3.1 Full suite and the specs. Check: `npm run build && npm test`, `npm run test:browser`, `openspec validate not-found-page --strict`.

| Capability | Scenario | Test |
|---|---|---|
| catalogue-site | Page written | test/integration/site.test.ts (integration) |
| catalogue-site | Unknown path on a host | test/browser/site.spec.ts (e2e) |
| site-security | Any path prefix | test/browser/site.spec.ts (e2e, existing) |
| site-security | Root-absolute URL in another page | test/unit/site-relative.test.ts (unit) |
| site-security | Root-absolute in the not-found page | test/integration/site.test.ts (integration) |
| site-security | Relative URL in the not-found page | test/unit/site-relative.test.ts (unit) |
