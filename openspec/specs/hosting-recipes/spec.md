# hosting-recipes Specification

## Purpose
Defines the access-control examples shipped with stackledger: the generic proxy example must keep `/full/` for the `finance` group, the rest for the `staff` and `finance` groups, and nothing for anyone else, failing closed.

## Requirements

### Requirement: Proxy example
`examples/hosting/Caddyfile` SHALL authenticate every request through `forward_auth` to oauth2-proxy before serving any file. Using only the groups the auth service returns, it SHALL serve every path to the group `readers` and answer 403 to any other signed-in request. After authentication it SHALL send `/full` and `/full/*` to the same path under the root with a permanent redirect, and it SHALL NOT redirect `/staff/`.

#### Scenario: Anonymous request
- **WHEN** a request without a session asks for `/`, `/map/`, `/renewals.ics`, an asset of the site, `/full/` or `/full/renewals.ics`
- **THEN** no site content is returned and no redirect to a site path is sent

#### Scenario: Reader
- **WHEN** a signed-in identity whose groups hold `readers` asks for `/`, `/map/`, `/reports/` and `/renewals.ics`
- **THEN** each is served, `/renewals.ics` as `text/calendar`

#### Scenario: Old addresses
- **WHEN** a reader asks for `/full/`, `/full` and `/full/renewals.ics`
- **THEN** each answers 301 with `Location` `/`, `/` and `/renewals.ics`

#### Scenario: Former staff paths
- **WHEN** a reader asks for `/staff/`
- **THEN** the answer is 404 and nothing redirects it

#### Scenario: Signed in without the group
- **WHEN** a signed-in identity with no groups, or only the groups `staff` or `contractors`, asks for `/`, `/map/` and `/full/`
- **THEN** every path answers 403

#### Scenario: Forged group header
- **WHEN** a request of an identity with no group carries its own `X-Auth-Request-Groups: readers`
- **THEN** `/` still answers 403

#### Scenario: Auth service down
- **WHEN** the auth service cannot be reached
- **THEN** every path answers an error with no site content
