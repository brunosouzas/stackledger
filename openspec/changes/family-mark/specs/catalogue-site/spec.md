## REMOVED Requirements

### Requirement: Brand mark
**Reason**: the favicon and the header mark are no longer the `ledgerMark` page, and the dark variant is gone.
**Migration**: see "Family mark", which replaces it.

## ADDED Requirements

### Requirement: Family mark
The favicon SHALL be the design system's family mark for stackledger: the `favicon` format with `brand: "stackledger"`, built from `scripts/favicon.json`, a cream tile with the product's lowercase `s` and the parent's moon, the same in both themes. The header SHALL show the mark before the site title as one decorative image (`alt=""`) loaded from the site's own folder: `favicon.svg` in both themes. The site's templates SHALL write `img` elements only for the header mark, the footer symbols, the home banner and the home link icons.

#### Scenario: Favicon is the family mark
- **WHEN** `site/public/favicon.svg` is read
- **THEN** its shapes equal those of `coverTree` for `scripts/favicon.json`, which `validateCoverSpec` accepts with no problem

#### Scenario: Favicon is the cream tile with the blue s and the orange moon
- **WHEN** `site/public/favicon.svg` is read
- **THEN** its tile `rect` is filled `#F6F3EC`, its `path` is stroked `#3B5BDB`, its `circle` is filled `#E04E17`, and it holds no `style` element and no `prefers-color-scheme` rule

#### Scenario: The ledger page stays in the banner
- **WHEN** the files of `site/public/` are listed
- **THEN** there is no `brand-mark-dark.svg`, and `ledgerMark` remains in `home-banner.svg`

#### Scenario: Header mark with a custom title
- **WHEN** `spec.site.title` is `Northwind software` and any page is opened
- **THEN** the header link to the home holds one `img` with `alt=""` and a relative `src` ending in `favicon.svg`, followed by `Northwind software`

#### Scenario: Mark in both themes
- **WHEN** any page is shown in the light theme, then in the dark theme
- **THEN** `favicon.svg` is the only image visible in the header in both, inline before the title

#### Scenario: No other images
- **WHEN** both sites are built from the example with `spec.site.home.links` holding a link with an icon
- **THEN** every `img` element of every page is the header mark, a footer symbol (`symbol-light.svg` or `symbol-dark.svg`), the home banner or a home link icon
