# Tasks: stackledger adopts the family mark

Levels: unit and integration are vitest (`npm test`, after `npm run build`), e2e is Playwright (`npm run test:browser`).

## 1. Package and art

- [x] 1.1 Pin `@brunosouzas/signwright` to exactly `0.20.0`; the diff of `package.json` and `npm-shrinkwrap.json` touches only that package.
- [x] 1.2 Add `scripts/favicon.json`; `scripts/site-art.mjs` writes `favicon.svg` from it, no longer writes `brand-mark-dark.svg`, and skips the `tenavu` link icon. Proves catalogue-site / Family mark / "Favicon is the family mark", "Favicon is the cream tile…", "The ledger page stays in the banner" (`test/unit/site-brand.test.ts`, unit); `test/unit/how-it-works.test.ts` runs the script with the new spec.

## 2. Site

- [x] 2.1 The header shows the one `favicon.svg` image. Proves "Header mark with a custom title" (`test/integration/site.test.ts`, integration) and "Mark in both themes" (`test/browser/site.spec.ts`, e2e); "No other images" (`test/integration/site.test.ts`, `site-skills.test.ts`, integration).
- [x] 2.2 The packed files no longer list `brand-mark-dark.svg` (`test/integration/package.test.ts`).

## 3. Documentation

- [x] 3.1 `docs/site.md`, README and `docs/roadmap.md`.
