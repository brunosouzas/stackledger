## MODIFIED Requirements

### Requirement: URLs relative to the site
Every URL SHALL be relative to the file that holds it and resolve inside its site's folder: HTML URL attributes, CSS `url()` and `@import`, JavaScript static and dynamic imports, and asset references through `import.meta.url`. The anchors exempt by "No external requests" are exempt here too, and `404.html` follows "Not-found page URLs" instead. A generated URL form the build does not handle SHALL fail the build before publication.

#### Scenario: Any path prefix
- **WHEN** the site is served at `/` of one host and again under `/catalogue/` of another, and every page is opened
- **THEN** no request leaves the site's prefix and none fails

#### Scenario: Root-absolute URL in another page
- **WHEN** the build's URL scan meets `/map/` in an `href` of `software/index.html`
- **THEN** the scan reports it and the build fails before publication

## ADDED Requirements

### Requirement: Not-found page URLs
Every HTML URL attribute of `404.html` SHALL hold a root-absolute path (one `/`) that resolves inside the site folder, or a fragment of the page, because the host serves the file at any unknown path. A relative path, a scheme or a protocol-relative URL there SHALL fail the build before publication. The page therefore assumes a site at the root of its host.

#### Scenario: Root-absolute in the not-found page
- **WHEN** the site is built from the example
- **THEN** every URL attribute of `404.html` starts with exactly one `/` or with `#`

#### Scenario: Relative URL in the not-found page
- **WHEN** the build's URL scan meets `_astro/site.css`, `//example.org/x.css` or `/../other/x.css` in a URL attribute of `404.html`
- **THEN** the scan reports each and the build fails before publication
