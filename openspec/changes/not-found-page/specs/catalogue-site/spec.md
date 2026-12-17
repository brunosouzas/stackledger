## ADDED Requirements

### Requirement: Not-found page
The build SHALL write `404.html` at the root of the site in the shared layout, overriding "Layout" and "Tab bar" for this page: the tab bar with no tab marked, no sub-navigation, the heading `Page not found`, one line, a link to the home page and the footer. Its `title` SHALL be `Page not found | <site title>`. A host that answers unknown paths with the top-level `404.html`, as Cloudflare Pages does, then serves this page with status 404.

#### Scenario: Page written
- **WHEN** a site is built from the example
- **THEN** `<out>/404.html` has the `h1` `Page not found`, a link to `/`, the title `Page not found | stackledger`, no tab with `aria-current` and no sub-navigation

#### Scenario: Unknown path on a host
- **WHEN** the built site is served by a host that answers unknown paths with `404.html`, status 404 and the headers `_headers` gives `/*`, and `/staff/` and `/no-such/page/` are opened in a headless browser
- **THEN** each answers 404 with the not-found page, its stylesheet, fonts and images load with no failed request and no CSP violation, and its home link opens `/`
