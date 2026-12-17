## MODIFIED Requirements

### Requirement: URLs relative to the site
Every URL SHALL be relative to the file that holds it and resolve inside its site's folder: HTML URL attributes, CSS `url()` and `@import`, JavaScript static and dynamic imports, and asset references through `import.meta.url`. The anchors exempt by "No external requests" are exempt here too, and `404.html` follows "Not-found page URLs" instead. A generated URL form the build does not handle SHALL fail the build before publication.

#### Scenario: Any path prefix
- **WHEN** the site is served at `/` of one host and again under `/catalogue/` of another, and every page other than `404.html` is opened
- **THEN** no request leaves the site's prefix and none fails

#### Scenario: Root-absolute URL in another page
- **WHEN** the build's URL scan meets `/map/` in an `href` of `software/index.html`
- **THEN** the scan reports it and the build fails before publication

## ADDED Requirements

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
