## Why

SW-445 phase 4 follow-up. The built site has no top-level `404.html`. Cloudflare Pages then assumes a single-page app and answers every unknown path with the home page and status 200: `https://stackledger-demo.pages.dev/staff/` and `/nao-existe/` show the home page as if they existed. A reader with an old `/staff/` link sees a page that looks right, and a link checker sees no broken link.

## What Changes

- `stackledger build` writes `404.html` at the root of the site, in the Workbench layout: the tab bar with no tab marked, no sub-navigation, the heading `Page not found`, one line and a link to the home page, the footer. Cloudflare Pages answers an unknown path with that file and status 404 ([Serving Pages](https://developers.cloudflare.com/pages/configuration/serving-pages/)).
- The host serves `404.html` at the unknown path itself (`/a/b/`), so a URL relative to the file would resolve under that path and the page would load no stylesheet. Its URLs are root-absolute (`/_astro/...`, `/map/`) instead, and the build's output scan accepts in `404.html` only root-absolute paths inside the site and fragments; it still refuses a root-absolute URL in every other page.
- `docs/hosting.md` and `docs/site.md` say what the page does and that it assumes a site at the root of its host: not to be used as the error page under a path prefix.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `catalogue-site`: the not-found page.
- `site-security`: the URLs of the not-found page are root-absolute; every other page's stay relative.

## Out of scope

- `stackledger preview` keeps its plain-text 404: it does not serve `404.html` for unknown paths.
- The Caddy example is unchanged: it already answers an unknown path with 404 after the sign-in check (hosting-recipes, Former staff paths), with an empty body.
- A site served under a path prefix (`/catalogue/`): its host's own error page applies; this page's links would point at the host's root.
- Any redirect for `/staff/`: it stays without a destination (ADR 13).

## Implicit requirements

- **Errors and invalid input:** requirement. The bad-URL cases of `404.html` are the error scenarios of "Not-found page URLs"; "Not-found page at the root" only states why and what the docs say, so its one scenario is the docs check. A relative path, a scheme or a protocol-relative URL in `404.html`, or a root-absolute path that climbs out of the site, fails the build before publication, as any other bad URL does.
- **Limits:** n/a: one fixed page with no catalogue data but the site title.
- **Repetition and idempotency:** n/a: the page depends only on the site title and the version, already covered by "Deterministic build".
- **Concurrency:** n/a: nothing shared at run time.
- **Security:** requirement. The page carries the same CSP meta and no inline code (site-security, No inline code); `_headers` for `/*` matches any unknown path, so the 404 answer carries the same headers (`frame-ancestors 'none'` included), checked on the demo after the release; it requests nothing outside the site. The scan reads its URLs as a browser does, so a `/\host` or `/&#47;host` form cannot leave the site. Behind Access the sign-in answers before the host's 404.
- **Logs and observability:** n/a: the build report's page count includes the page; nothing else changes.

## Documentation

- `docs/hosting.md` (unknown addresses on Pages and Caddy, the prefix warning), `docs/site.md` (the output's files), `docs/architecture.md` if its module text names the relative-URL rule, `AGENTS.md` (implemented list). No ADR: ADR 13 (one site at the root) is what makes root-absolute URLs safe here.
