## ADDED Requirements

### Requirement: Published entries
The `site` job SHALL build into a fresh folder outside the repository and hand on the site only: every entry of the build folder except the marker `.stackledger-build` and any `.stackledger-tmp-*` entry. The `deploy` job SHALL run wrangler from an otherwise empty folder, so no `functions/` folder or wrangler configuration of the catalogue repository can be uploaded.

#### Scenario: Only the site is published
- **WHEN** the `site` job's commands run on the Northwind example
- **THEN** the publish folder holds the build's entries at its root (`index.html`, `map`, `_headers`, `robots.txt`, `_redirects`, `renewals.ics`), whose `_redirects` sends `/full/*` to the root, and no `full`, no `staff`, no marker and no staging folder

#### Scenario: The settings do not change what is published
- **WHEN** the `site` and deploy commands run on the template with `spec.sites: [full]` in `catalog/stackledger.yaml`
- **THEN** the publish and deploy folders hold the same entries as without it

#### Scenario: Repository extras are not deployed
- **WHEN** the catalogue repository also holds `functions/` and `wrangler.toml` and the `site` and collect commands run
- **THEN** the deploy folder holds only `site/` with the publishable entries, and the deploy step's working directory is that folder

## REMOVED Requirements

### Requirement: What is published
**Reason**: ADR 13: one private site at the root
**Migration**: Published entries, the same requirement under a new name (its scenarios changed).
