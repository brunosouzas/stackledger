## Context

Cloudflare Pages serves the nearest `404.html` with status 404 for any path without a file, at that path, and with no top-level `404.html` treats the project as a single-page app ([Serving Pages](https://developers.cloudflare.com/pages/configuration/serving-pages/); the demo shows the second: `/staff/` answers the home page with 200). Every other page of the site uses URLs relative to its own file (site-security, URLs relative to the site), so the site works under any prefix.

## Decision

**`404.html` keeps Astro's root-absolute URLs** (`relativise` skips it; its font link is `/_astro/fonts.css`; the layout takes `root="/"`), and the scan allows only root-absolute paths inside the site and fragments in that one file.

Alternatives rejected:

- Relative URLs as on other pages: served at `/a/b/`, `_astro/x.css` resolves to `/a/b/_astro/x.css` and the page has no style, fonts or images.
- `<base href="/">`: the policy has `base-uri 'none'`.
- A `404.html` in every folder: Pages uses the nearest one, but an unknown path can be any depth.
- Inline styles: the policy has `style-src 'self'`.

The cost: under a path prefix the page's stylesheet, scripts, images and links resolve at the host's root, where another application of the same origin may answer. ADR 13 puts the site at the root, and `docs/hosting.md` says not to use the page as the error page under a prefix.
