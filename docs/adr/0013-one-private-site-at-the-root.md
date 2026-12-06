# 13. One private site, served at the root

- Status: Accepted
- Date: 2026-12-05

Supersedes [ADR 7](0007-two-views-built-as-separate-sites.md).

## Context

ADR 7 split the build into a `full` site and a `staff` site, each behind its own proxy policy, so that a company could show its map to everyone and keep costs for finance. The site is still static ([ADR 5](0005-static-site-no-server.md)) and signs people in at a proxy ([ADR 6](0006-authentication-at-an-identity-aware-proxy.md)). In practice the catalogue is read by its owner, who builds only `full` in the personal mode. Two sites, two path prefixes and two Access applications are cost without a reader to use them.

## Options considered

1. Keep two views, built as two sites (ADR 7).
2. One site served at the root, behind one policy: whoever has access sees everything.

## Decision

Option 2.

- `stackledger build` produces one site, served at `/`. There is no `full`/`staff` split and no `/full/` or `/staff/` path.
- Whoever can open the site sees everything, licences included.
- The `staff` view may stay in the code, but nothing builds it into a reachable address. It is deprecated and unused.
- Old `/full/` links redirect to the root.
- Sign-in does not change: stackledger has no sign-in code, no server and no database (ADRs 5 and 6). Cloudflare Access signs people in, and a provider such as Google can be its identity provider, so there is nothing to build.

## Consequences

- Access grants everything the catalogue holds: costs, renewal dates, payers, seats, notes and the names of password-manager items. The policy must name only people allowed to see all of that. A person who must see the map but not the money needs another catalogue, or the deprecated view, which is not offered here.
- Cloudflare Access must cover the root, on every address, before the first deploy at the root. Today it covers `/full/*`, so a deploy before that would publish pages at the root without sign-in. The check is an anonymous request answering 302 on each address.
- Hosting recipes, the catalogue pipeline template and the pages that mention `/full/` and `/staff/` change with the `single-site` change; until it lands they describe the two-site build.
- The MCP server keeps its `--view` option while the view exists in the code.
- The change is `single-site`, first in the [roadmap](../roadmap.md).
