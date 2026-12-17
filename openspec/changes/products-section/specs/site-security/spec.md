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

## ADDED Requirements

### Requirement: Home links on the home
An `href` of an `a` element in the site's root `index.html` whose decoded value equals a URL of `spec.site.home.links` SHALL be allowed by the URL scan.

#### Scenario: Home link elsewhere
- **WHEN** the scan meets a home link's URL in the `href` of `software/editor/index.html`, and the component `editor` has no such link
- **THEN** the scan reports it and the build fails before publication

### Requirement: Item links on item pages
An `href` of an `a` element in the page of a component, licence, system or domain whose decoded value equals a URL of that item's shown `metadata.links` SHALL be allowed by the URL scan. The same URL anywhere else SHALL fail the build.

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
- **WHEN** an entry of `metadata.links` got a warning and the scan meets its URL on the item's page
- **THEN** the scan reports it and the build fails before publication
