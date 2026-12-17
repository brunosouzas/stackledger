## MODIFIED Requirements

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

### Requirement: Escaped catalogue text
Every catalogue text in a page SHALL be HTML-escaped by the template engine. Only stackledger's own SVG (from the map and diagram renderers, which escape catalogue text, the fixed interface icons and the home's state badges, which hold none) and the generated stylesheet of validated colours are inserted raw. No catalogue value goes into a script, a `style`, or a URL other than the site's own paths built from validated names, the home links on the home and an item's shown links on its own page.

#### Scenario: Hostile title
- **WHEN** a component's title is `<img src=x onerror=alert(1)>` and a line's title is `</script><script>alert(1)</script>`
- **THEN** every page that shows either title shows it only as text, and no page has an `img` element with `onerror` or a script element other than the site's script files

#### Scenario: No icon from catalogue text
- **WHEN** the catalogue's site title, line titles and item titles hold `<svg onload=alert(1)>`
- **THEN** the built pages show that text literally, and the only inline icons are the six of the site and the home's state badges, each from the four of "Workbench module"

#### Scenario: Hostile link title
- **WHEN** a component's link has the title `"><script>alert(1)</script>`, once with `icon: github` and once without
- **THEN** its page shows the title only as text, followed by the visually hidden ` (opens in a new tab)`, with no `aria-label`, and holds no `script` element from it

### Requirement: Map credit link
When the software map has a city backdrop (catalogue-site, Map backdrop), an `href` of an `a` element in the site's `map/index.html` whose decoded value equals `https://www.openstreetmap.org/copyright` SHALL be exempt from "No external requests" and "Relative URLs". Anywhere else, in any other attribute, or in a site whose map has no city backdrop, that URL SHALL fail the build like any other absolute URL.

#### Scenario: Map credit is the only other external URL
- **WHEN** the site is built from the example with `spec.site.home.links`, `spec.map.backdrop: london` and no item with `metadata.links`
- **THEN** the build succeeds, and apart from the home links the only attribute holding an absolute URL is the `href` of the credit anchor on the map page, `https://www.openstreetmap.org/copyright`

#### Scenario: Credit URL outside the map page
- **WHEN** the build's URL scan meets `https://www.openstreetmap.org/copyright` in an `href` of a page other than `map/index.html`, in a `src` of `map/index.html`, or in an `href` of `map/index.html` of a site whose map has no city backdrop
- **THEN** the scan reports it and the build fails before publication

## ADDED Requirements

### Requirement: Home links on the home
An `href` of an `a` element in the site's root `index.html` whose decoded value equals a URL of `spec.site.home.links` SHALL be allowed by the URL scan.

#### Scenario: Home link elsewhere
- **WHEN** the scan meets a home link's URL in the `href` of `software/editor/index.html`, and the component `editor` has no such link
- **THEN** the scan reports it and the build fails before publication

### Requirement: Item links on item pages
An `href` of an `a` element in the page of a component, licence, system or domain (`software/<name>/index.html`, `licences/<name>/index.html`, `products/<name>/index.html`, `families/<name>/index.html`, names in lower case) whose decoded value equals a URL of that item's shown `metadata.links` SHALL be allowed by the URL scan. The same URL anywhere else SHALL fail the build.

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
