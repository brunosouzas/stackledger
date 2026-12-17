## 1. The page and its URLs

- [x] 1.1 `site/src/pages/404.astro`, `root` prop in `site/src/layouts/Base.astro` (no tab, no sub-navigation for `not-found`); the existing tests of "Font delivery", "Family mark", "Layout" and the image and script checks accept the not-found page's root-absolute URLs (`Site title`, `Footer endorsement`, `No other images`, `Reports link`, `Default title`, `Source fonts shipped locally`, `Font CSS moved to a file`, `Hostile title`; `Description with HTML` in site-skills.test.ts; the reference page of `Font CSS differs between pages` in build.test.ts is now `404.html`, the first in sorted order). Check: `npx vitest run test/integration/site.test.ts test/integration/site-skills.test.ts test/integration/build.test.ts`.
- [x] 1.2 `src/site/relative.ts`: `relativise` skips `404.html`, its font link is root-absolute, the scan applies "Not-found page URLs" to it. Check: `npx vitest run test/unit/site-relative.test.ts -t "not-found page|Root-absolute URL in another page"`.
- [x] 1.3 `test/browser/serve.mjs` answers an unknown path of the root site with `404.html` and 404, as Pages does. Check: `npm run test:browser -- -g "Unknown path on a host"`.

## 2. Documentation

- [x] 2.1 `docs/hosting.md` (prefix warning), `docs/site.md`, `docs/architecture.md`, `AGENTS.md`. Check: `npx vitest run test/unit/hosting-docs.test.ts -t "Prefix warning"`.

## 3. Integration

- [x] 3.1 Full suite and the specs. Check: `npm run build && npm test`, `npm run test:browser`, `openspec validate not-found-page --strict`.

After merge, not a task of this change (the PR's S3 `after merge:` line): after the next release deploys the demo, `curl -sI https://stackledger-demo.pages.dev/staff/` answers 404 with the `Content-Security-Policy` of `_headers` (`frame-ancestors 'none'` included).

| Capability | Scenario | Test |
|---|---|---|
| catalogue-site | Page written | test/integration/site.test.ts (integration) |
| catalogue-site | Unknown path on a host | test/browser/site.spec.ts (e2e) |
| site-security | Any path prefix | test/browser/site.spec.ts (e2e, existing) |
| site-security | Root-absolute URL in another page | test/unit/site-relative.test.ts (unit) |
| site-security | Root-absolute in the not-found page | test/integration/site.test.ts (integration) |
| site-security | Relative URL in the not-found page | test/unit/site-relative.test.ts (unit) |
| site-security | Prefix warning | test/unit/hosting-docs.test.ts (unit) |
