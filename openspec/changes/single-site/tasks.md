# Tasks: one private site at the root

Levels: unit and integration are vitest (`npm test`, after `npm run build`); e2e is Playwright (`npm run test:browser`). A scenario is written as capability / requirement / scenario.

## 1. Build and publication

- [ ] 1.1 `src/site/build.ts`, `policy.ts`, `staging.ts`, `publish.ts`, `command.ts`: build once from the `full` view into `<staging>/site/` (site files, `_headers`, `robots.txt`, `_redirects`), the marker in `<staging>/root/`; publish every top-level entry of the staged site, after moving every entry of the marked output folder (other than the marker and staging folders) into `old/`; marker last; refuse a linked entry; the new `_redirects` and report lines. Proves build-command / Build command (all), Old addresses redirect (both), Safe output folder / "Linked published entry", Atomic replace (both), Replace the whole folder (both), Deterministic build, Build report (both) (`test/integration/build.test.ts`, `test/unit/site-publish.test.ts`, `test/integration/build-with-faults.mjs` callers; integration and unit).
- [ ] 1.2 Interrupted publication and the manual restore: `docs/site.md` steps rewritten for the new layout and `test/manual-restore.ts` follows them. Proves build-command / Interrupted publication (all three scenarios), Replace the whole folder / "A failed replacement keeps the two-site build" (`test/integration/build.test.ts`, integration).
- [ ] 1.3 Output folder and skills scenarios, sandbox and time: existing scenarios re-run on the new layout. Proves build-command / Skill folders, Skills settings with problems, Output folder and the skill set, Writes, Build time, Build time with skills (`test/integration/build-skills.test.ts`, `sandbox.test.ts`, `build.test.ts`, integration).

## 2. Site

- [ ] 2.1 `site/src/components/Footer.astro`, `Header.astro`, `SubNav.astro`, pages and `src/site/data.ts`: no view name; Reports link and page always present. Proves catalogue-site / Site pages, Layout / "View in the footer", "Reports link", Home page content, Licence page content, Parent brand endorsement (`test/integration/site.test.ts`, integration).
- [ ] 2.2 `src/site/relative.ts` scan and comments for one site; no page below `full/` or `staff/`. Proves site-security / URLs relative to the site, No inline code, No external requests, Map credit link, Headers file, Not indexed (`test/integration/site.test.ts`, `test/unit/site-relative.test.ts`, integration and unit).
- [ ] 2.3 Replace `test/integration/staff-leak.test.ts` with a test that the staff settings do not change the site. Proves site-security / One site from the full view (all three) (integration).
- [ ] 2.4 Reports and calendar at the root. Proves licence-reports / Report source and date, Reports page; skills-site / Skills pages, Skills map shown size (`test/integration/site.test.ts`, `site-skills.test.ts`, `test/browser/site.spec.ts`, `site-skills.spec.ts`, `skills-map.spec.ts`; integration and e2e: the browser server serves the site at `/` and the pages open without `/full/`).

## 3. Settings, views, commands

- [ ] 3.1 `src/validate.ts`, `views.ts`: warning on a valid `spec.sites`, warning on `spec.views.staff.hide`, `resolveSites` removed; the example's `stackledger.yaml` loses the hide list. Proves catalogue / Deprecated site settings (all), Deprecated staff hide list (both), Settings / "Staff hide list" (`test/unit/settings.test.ts`, `test/unit/views.test.ts`, unit).
- [ ] 3.2 `src/cli.ts`, `src/mcp.ts`, `src/map/command.ts`: deprecation line for `--view staff`. Proves catalogue-views / Staff view deprecated (all), mcp-server / Logs / "Start line" (`test/integration/mcp.test.ts`, `map.test.ts`, integration).

## 4. Hosting and pipeline

- [ ] 4.1 `examples/hosting/Caddyfile`: group `readers`, redirects of `/full` and `/full/*`, no rule for `/staff/`. Proves hosting-recipes / Proxy example (all seven scenarios) (`test/integration/hosting-caddy.test.ts`, integration, real Caddy when installed as before).
- [ ] 4.2 `examples/catalogue-repository/` workflow and README: hand on the build folder without the marker and staging entries; no modes. Proves catalogue-pipeline / Published entries (all three) (`test/integration/catalogue-template.test.ts`, integration).
- [ ] 4.3 `test/unit/hosting-docs.test.ts` and `test/integration/docs.test.ts` follow the rewritten docs. Proves site-security / One site from the full view / "Hosting says who may sign in" (unit).

## 5. Documentation

- [ ] 5.1 `docs/site.md`, `docs/hosting.md`, `docs/how-it-works.md`, `docs/catalogue-format.md`, `docs/mcp.md`, `docs/map.md`, `docs/reports.md`, `docs/architecture.md`, `docs/demo.md`, `docs/roadmap.md`, `README.md`, the Purpose lines of the capabilities. Verified by the review and the docs tests in `npm test`.

## 6. Release

- [ ] 6.1 Pull request titled `feat!: one private site at the root, no full or staff split (SW-345)`; do not set the version. Release-please proposes the version; Bruno merges it and approves the `npm` environment (`docs/release.md`). Verified by `npm view @brunosouzas/stackledger version` after his release.
