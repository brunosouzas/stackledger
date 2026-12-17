## Context

Cloudflare Pages serves the top-level `404.html` with status 404 for any path without a file, at that path. Every other page of the site uses URLs relative to its own file (site-security, URLs relative to the site), so the site works under any prefix.

## Decision

**`404.html` keeps Astro's root-absolute URLs** (`relativise` skips it; its font link is `/_astro/fonts.css`; the layout takes `root="/"`), and the scan allows only root-absolute paths inside the site and fragments in that one file.

Alternatives rejected:

- Relative URLs as on other pages: served at `/a/b/`, `_astro/x.css` resolves to `/a/b/_astro/x.css` and the page has no style, fonts or images.
- `<base href="/">`: the policy has `base-uri 'none'`.
- A `404.html` in every folder: Pages uses the nearest one, but an unknown path can be any depth.
- Inline styles: the policy has `style-src 'self'`.

The cost: under a path prefix the page's links point at the host's root. ADR 13 puts the site at the root, and the docs say so.
