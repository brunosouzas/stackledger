# One private site at the root (SW-345)

## Problem

`stackledger build` writes two sites, `full/` and `staff/`, behind two Access policies and two path prefixes (ADR 7). The catalogue is read by its owner, who builds only `full`; the second site, the two modes and the `/full/` and `/staff/` prefixes cost setup and documentation with no reader. [ADR 13](../../../docs/adr/0013-one-private-site-at-the-root.md), accepted on 2026-12-05, replaces them with one private site served at the root, where whoever can open it sees everything.

## What changes

- **One site at the root.** The build writes the home page `index.html`, the pages, the Reports page and `renewals.ics` at the top of `--out`, next to `_headers`, `robots.txt`, `_redirects` and the marker. There is no `full/` or `staff/` folder and no personal or corporate mode. The site is built from the `full` view; licences show every field.
- **Old links redirect.** `_redirects` holds `/full / 301` and `/full/* /:splat 301`, so `/full/map/` and `/full/renewals.ics` reach `/map/` and `/renewals.ics`. `/staff/` has no destination and no rule. The Caddy example redirects the same way after sign-in.
- **Publication replaces the whole folder.** The set of top-level entries now depends on the catalogue (pages, `skills/`, `reports/`), so every entry of a marked output folder other than the marker and staging folders belongs to the build and is replaced, `full/` and `staff/` of a two-site build included. The publishable entries are the folder's content except the marker and staging folders.
- **The staff view is deprecated, not removed.** It stays in the code for `stackledger mcp --view staff` and `stackledger map --view staff`; each prints one stderr line saying it is deprecated and unused by the site. No build writes it.
- **Settings are never silently ignored.** `spec.sites` (valid or not, checks unchanged) gets a warning when valid: it is ignored. `spec.views.staff.hide` gets a warning: the site shows every licence field. Warnings do not fail the build. The example catalogue's `stackledger.yaml` drops the hide list, which equalled the default.
- **The footer** drops the view name ("full view").
- **Hosting.** One Access application on the whole address, anonymous 302 checks on `/`, `/map/`, `/renewals.ics`, an asset and `/full/`; Access must cover the root, and allow only people who may see everything, before the first deploy. The Caddy example has one group, `readers`. The catalogue repository template hands on the whole site and its README loses the two modes.
- **Release.** A breaking change (output paths, Caddy groups, ignored settings): PR title `feat!:`. Release-please reads it; the version is not set by hand.

Out of scope:

- the private `stackledger-catalog` repository and its pipeline (SW-350), marketplaces, journeys and named maps (SW-346 to SW-349), the brand mark (SW-304), the tenavu.com site;
- any sign-in code: Cloudflare Access signs people in, Google can be its identity provider (ADRs 5 and 6);
- removing the `staff` view from the code, the `Settings` hide list's schema or `--view` (deprecated here, removed by a later change);
- a redirect of `/staff/` links;
- the demo site, rebuilt by hand at the next release (`docs/demo.md`), and the published `docs/images`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `build-command`: one site at the root; old-address redirects; replacement of every entry of a marked folder; modes removed.
- `site-security`: "One site from the full view" replaces "One view per site"; wording for one site.
- `hosting-recipes`: one group, redirects after sign-in.
- `catalogue-pipeline`: what is published.
- `catalogue`: deprecated site settings and hide list (warnings).
- `catalogue-views`: the staff view is deprecated.
- `mcp-server`: deprecation line.
- `catalogue-site`, `licence-reports`, `skills-site`: one site, footer, Reports always present.

## Implicit requirements

- Errors and invalid input: an invalid `spec.sites` stays an error; a catalogue with errors still builds. Exit codes are unchanged; a symbolic-link entry in a marked output folder is refused (exit 2) as before, for every entry now.
- Limits: `_redirects` has two rules, far below the host limits. Publication moves as many entries as the site has top-level entries (about a dozen).
- Repetition and idempotency: the build stays deterministic and a rebuild replaces the previous one completely; an old two-site folder is replaced in one build.
- Concurrency: n/a, one build at a time per process as before; publication keeps its identity checks and undo.
- Security: every rule of `docs/site.md` stays (fixed CSP, no third-party request, `noindex`, relative URLs, output checks, atomic publication). New risk, stated: whoever has access sees costs, renewal dates, payers, notes and password-manager item names, and in a corporate setup the old `staff` Access application would cover the root. The docs and the pipeline README say to fix Access before the first deploy and to check it with anonymous requests (302) and a refused sign-in as an identity that may not see everything.
- Logs and observability: the build report, the warnings and the deprecation lines above; no new telemetry.

## Documentation

`docs/site.md`, `docs/hosting.md`, `docs/how-it-works.md`, `docs/catalogue-format.md` (the `sites` and hide settings), `docs/mcp.md`, `docs/map.md`, `docs/reports.md`, `docs/architecture.md` (module map if it changes), `docs/roadmap.md` (row 1 delivered), `docs/demo.md`, `README.md`, `examples/catalogue-repository/` (workflow and README), `examples/hosting/Caddyfile`, `examples/northwind/stackledger.yaml`, and the Purpose lines of the capabilities above. ADR 13 is already merged; its consequence about the spec is answered by this change. Vault note after the merge.
