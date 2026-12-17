# site-security Specification

## Purpose
Defines what the built sites may and may not contain or request: one view per site, no external requests, a fixed Content Security Policy, headers and robots files for the host, and escaping of catalogue text.

## Requirements

### Requirement: No inline code
Pages SHALL contain no inline `script` or `style` element, no `style` attribute and no event-handler attribute; scripts and styles are files of the site. Every page SHALL carry the same Content Security Policy.

#### Scenario: Same policy everywhere
- **WHEN** the site is built from the example
- **THEN** every HTML page has the same CSP and none has an inline script, inline style or `style` attribute

### Requirement: Content Security Policy
Every HTML page SHALL carry, in a `meta` element, exactly `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`.

#### Scenario: Pages work under the policy
- **WHEN** the map, list, component, licence and journey pages are opened in a headless browser
- **THEN** no CSP violation is reported and zoom, filters, highlight and search work

### Requirement: No external requests
No `href`, `src`, `srcset`, `action`, `formaction`, `poster` or `data` attribute and no CSS `url()` or `@import` SHALL hold an absolute or protocol-relative URL. Exempt: the SVG namespace in `xmlns`, the home links of "Home links on the home", the item links of "Item links on item pages", and the anchor of "Map credit link". Any other absolute URL, on any page or attribute, fails the build. There are no analytics.

#### Scenario: Only local URLs
- **WHEN** the site is built from the example
- **THEN** no such attribute or CSS value starts with a scheme or `//`

#### Scenario: Home links are the only external URLs
- **WHEN** the site is built from the example with `spec.site.home.links` listing `https://example.org/articles/` and no item has `metadata.links`
- **THEN** the build succeeds, and the only attributes holding an absolute URL are the `href` of that `Links` anchor on each home page

#### Scenario: Link URL outside the home
- **WHEN** the build's URL scan meets `https://example.org/articles/`, one of the home links, in an `href` of a page other than the root `index.html`, or in a `src` of the root `index.html`
- **THEN** the scan reports it and the build fails before publication

### Requirement: Map credit link
When the software map has a city backdrop (catalogue-site, Map backdrop), an `href` of an `a` element in the site's `map/index.html` whose decoded value equals `https://www.openstreetmap.org/copyright` SHALL be exempt from "No external requests" and "Relative URLs". Anywhere else, in any other attribute, or in a site whose map has no city backdrop, that URL SHALL fail the build like any other absolute URL.

#### Scenario: Map credit is the only other external URL
- **WHEN** the site is built from the example with `spec.site.home.links`, `spec.map.backdrop: london` and no item with `metadata.links`
- **THEN** the build succeeds, and apart from the home links the only attribute holding an absolute URL is the `href` of the credit anchor on the map page, `https://www.openstreetmap.org/copyright`

#### Scenario: Credit URL outside the map page
- **WHEN** the build's URL scan meets `https://www.openstreetmap.org/copyright` in an `href` of a page other than `map/index.html`, in a `src` of `map/index.html`, or in an `href` of `map/index.html` of a site whose map has no city backdrop
- **THEN** the scan reports it and the build fails before publication

### Requirement: Headers file
The build SHALL write `_headers` at the root of the output folder, which is the site's root, applying to `/*` the Content Security Policy above plus `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `X-Robots-Tag: noindex, nofollow` and `Permissions-Policy: camera=(), microphone=(), geolocation=()`.

#### Scenario: Root headers
- **WHEN** a build succeeds
- **THEN** `<out>/_headers` holds those headers for `/*`

### Requirement: Not indexed
Every page SHALL have `<meta name="robots" content="noindex, nofollow">`. The build SHALL write `robots.txt` with `User-agent: *` and `Disallow: /` at the root of the output folder, which is the site's root.

#### Scenario: Root robots
- **WHEN** a build succeeds
- **THEN** `<out>/robots.txt` disallows everything

### Requirement: Escaped catalogue text
Every catalogue text in a page SHALL be HTML-escaped by the template engine. Only stackledger's own SVG (from the map and diagram renderers and signwright's `flow` drawing, which escape catalogue text, the fixed interface icons and the home's state badges, which hold none) and the generated stylesheet of validated colours are inserted raw.

#### Scenario: Hostile title
- **WHEN** a component's title is `<img src=x onerror=alert(1)>` and a line's title is `</script><script>alert(1)</script>`
- **THEN** every page that shows either title shows it only as text, and no page has an `img` element with `onerror` or a script element other than the site's script files

#### Scenario: No icon from catalogue text
- **WHEN** the catalogue's site title, line titles and item titles hold `<svg onload=alert(1)>`
- **THEN** the built pages show that text literally, and the only inline icons are the six of the site and the home's state badges, each from the four of "Workbench module"

#### Scenario: Hostile link title
- **WHEN** a component's link has the title `"><script>alert(1)</script>`, once with `icon: github` and once without
- **THEN** its page shows the title only as text, followed by the visually hidden ` (opens in a new tab)`, with no `aria-label`, and holds no `script` element from it

#### Scenario: Path drawing is inert
- **WHEN** a built process page is parsed
- **THEN** every flow `svg` has no `script`, `foreignObject` or `style` element, no `style` or `on*` attribute, and no `href` or `url(…)`

#### Scenario: Hostile step name
- **WHEN** a step's name is `<script>x</script>` and another's holds a backtick
- **THEN** the page shows both names escaped with the backtick as a character, the drawing shows them escaped with `'` in place of the backtick, and neither holds a `script` element from them

### Requirement: URLs relative to the site
Every URL SHALL be relative to the file that holds it and resolve inside its site's folder: HTML URL attributes, CSS `url()` and `@import`, JavaScript static and dynamic imports, and asset references through `import.meta.url`. The anchors exempt by "No external requests" are exempt here too, and `404.html` follows "Not-found page URLs" instead. A generated URL form the build does not handle SHALL fail the build before publication.

#### Scenario: Any path prefix
- **WHEN** the site is served at `/` of one host and again under `/catalogue/` of another, and every page other than `404.html` is opened
- **THEN** no request leaves the site's prefix and none fails

#### Scenario: Root-absolute URL in another page
- **WHEN** the build's URL scan meets `/map/` in an `href` of `software/index.html`
- **THEN** the scan reports it and the build fails before publication

### Requirement: One site from the full view
The site SHALL be built from the `full` view only, in one Astro build with its own data file and cache, and no file of the output SHALL come from the `staff` view: its allow-lists and its hidden-field list have no effect on the site, which shows every field of every item. Whoever can open the site sees all of it, so `docs/site.md` and `docs/hosting.md` SHALL say that the access policy must name only people allowed to see everything.

#### Scenario: Staff settings have no effect
- **WHEN** two catalogues differ only in `spec.views.staff.hide` and `spec.sites`, and are built with the same `--date`
- **THEN** every file of the two sites is identical

#### Scenario: Costs are in the site
- **WHEN** a licence has `cost: 98765` and `note: ZETA-NOTE`
- **THEN** both values appear on the licence page and in the Reports page

#### Scenario: Hosting says who may sign in
- **WHEN** a reader opens `docs/hosting.md`
- **THEN** it says the Access application covers the root on every address and allows only people who may see everything, including costs, renewal dates, payers, notes and password-manager item names

### Requirement: Home links on the home
An `href` of an `a` element in the site's root `index.html` whose decoded value equals a URL of `spec.site.home.links` SHALL be allowed by the URL scan.

#### Scenario: Home link elsewhere
- **WHEN** the scan meets a home link's URL in the `href` of `software/editor/index.html`, and the component `editor` has no such link
- **THEN** the scan reports it and the build fails before publication

### Requirement: Item links on item pages
An `href` of an `a` element in the page of a component, licence, system or domain (`software/<name>/index.html`, `licences/<name>/index.html`, `products/<name>/index.html`, `families/<name>/index.html`, names in lower case) whose decoded value equals a URL of that item's shown `metadata.links`, or in `processes/<name>/index.html` equal to that process's link `spec.source`, SHALL be allowed by the URL scan. The same URL anywhere else SHALL fail the build.

#### Scenario: Link on its own page
- **WHEN** the component `editor` has the link `https://github.example.com/northwind/editor` and the site is built
- **THEN** the build succeeds and `software/editor/index.html` holds that URL in one anchor's `href`

#### Scenario: Link on another item's page
- **WHEN** the scan meets the link of `editor` in the `href` of `software/slack/index.html`
- **THEN** the scan reports it and the build fails before publication

#### Scenario: Link in another attribute
- **WHEN** the scan meets the link of `editor` in a `src` of `software/editor/index.html`
- **THEN** the scan reports it and the build fails before publication

#### Scenario: Link that was not shown
- **WHEN** an entry of `metadata.links` got a warning, or is the 21st valid one, and the scan meets its URL on the item's page
- **THEN** the scan reports it and the build fails before publication

#### Scenario: Process source on its page
- **WHEN** the process `deliver-change` has `spec.source: https://wiki.example.com/handbook/change`
- **THEN** the build succeeds and `processes/deliver-change/index.html` holds that URL in one anchor's `href`, and the same URL on another page fails the build

### Requirement: Not-found page URLs
Each URL of `404.html` in an attribute "No external requests" names, `xlink:href` or a `srcset` candidate SHALL be a fragment of the page or one `/` and a path resolved against the site folder whose `..` segments do not climb above it, read after HTML decoding with tab, line feed and carriage return removed and `\` counted as `/`. A relative path, a scheme or a second leading slash (a protocol-relative URL) SHALL fail the build before publication.

#### Scenario: Root-absolute in the not-found page
- **WHEN** the site is built from the example
- **THEN** every URL attribute of `404.html` starts with exactly one `/` or with `#`

#### Scenario: Relative URL in the not-found page
- **WHEN** the build's URL scan meets `_astro/site.css`, `//example.org/x.css`, `/\example.org/x.css`, `/&#47;example.org/x.css` or `/../other/x.css` in a URL attribute of `404.html`
- **THEN** the scan reports each and the build fails before publication

### Requirement: Not-found page at the root
Because the host serves `404.html` at any unknown path, its URLs start at the host's root, overriding for this file the relative URLs that catalogue-site "Font delivery" and "Family mark" require. The page therefore assumes a site at the root of its host, and `docs/hosting.md` SHALL say not to use it as the error page of a site served under a path prefix.

#### Scenario: Prefix warning
- **WHEN** a reader opens `docs/hosting.md`
- **THEN** it says the not-found page works only for a site at the root of its host and is not to be used as the error page under a path prefix

### Requirement: Catalogue values in URLs
No catalogue value SHALL go into a script, a `style`, or a URL other than the site's own paths built from validated names, the home links on the home, an item's shown links on its own page, and a process's link source on its own page.

#### Scenario: Source link elsewhere
- **WHEN** a process's link source is put in the `href` of the home
- **THEN** the URL scan reports it and the build fails before publication
