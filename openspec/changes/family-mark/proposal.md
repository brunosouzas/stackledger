# stackledger adopts the family mark (SW-304)

## Problem

The marks under brunosouzas are one family (signwright ADR 0013, SW-282): a cream tile, the product's lowercase initial in its own colour and the parent's moon. `@brunosouzas/signwright` 0.20.0 draws stackledger's `s`. The site's favicon and header mark are still the `ledgerMark` ledger page, so the product shows two identities.

## What changes

- **Package:** `@brunosouzas/signwright` pinned exactly to `0.20.0` (from `0.19.0`) in `package.json` and `npm-shrinkwrap.json`.
- **Favicon:** `site/public/favicon.svg` is written from `scripts/favicon.json` (`format: favicon`, `brand: stackledger`): the blue `s` (`brand.light.stackledgerAccent`) and the orange moon on the cream tile. The tile is cream in both themes, so one file serves the browser tab and the header; it was checked at 16 px in light and dark and shown to the owner.
- **Header mark:** one decorative `img` (`favicon.svg`) replaces the light and dark pair; `brand-mark-dark.svg` is removed.
- **Link icon:** `site/public/link-icons/stackledger-*.svg` change because the package redraws `linkIcon` `stackledger` as the same `s` (0.20.0). The package also draws a `tenavu` link icon, which a stackledger home does not offer; `scripts/site-art.mjs` skips it.
- **Unchanged:** the home banner and the maps keep `ledgerMark` (the metro line with two stations stays as a drawing for the map and diagrams); the character Sinal; the parent symbol in the footer.

## Capabilities

### Modified Capabilities

- `catalogue-site`: "Brand mark" is replaced by "Family mark".

## Implicit requirements

- Errors and invalid input: `scripts/site-art.mjs` validates `scripts/favicon.json` with the others before writing any file.
- Repetition and idempotency: the script writes the same bytes on every run; the art tests compare the files with the package.
- Security: the favicon is a static file checked inert like the other art ("Site art is inert").
- Concurrency, limits, logs: n/a.

## Documentation

`docs/site.md` (Marks and art), the README's identity line and `docs/roadmap.md` (a row). No ADR: the decision is signwright's ADR 0013.
