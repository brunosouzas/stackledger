## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Catalogue values in URLs
No catalogue value SHALL go into a script, a `style`, or a URL other than the site's own paths built from validated names, the home links on the home, an item's shown links on its own page, and a process's link source on its own page.

#### Scenario: Source link elsewhere
- **WHEN** a process's link source is put in the `href` of the home
- **THEN** the URL scan reports it and the build fails before publication
