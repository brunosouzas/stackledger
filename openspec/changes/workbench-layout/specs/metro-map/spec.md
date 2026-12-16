## MODIFIED Requirements

### Requirement: Themes
The map SHALL support a `light` and a `dark` theme. Line and zone colours come from the catalogue in both themes; background, text, station, outline and header colours come from the theme. The `light` background SHALL be `#F6F3EC` and the `dark` background `#121110`; the header band SHALL be `color.ink` in `light` and `surface.dark.panel` in `dark`. Text SHALL use the design system's `font.sans` stack as is, quotes included, and station labels are bold.

#### Scenario: Dark theme
- **WHEN** the map is drawn with the `dark` theme and its header
- **THEN** the background is `#121110`, the header band is filled `#1D1C1A` and line colours are the catalogue's colours

#### Scenario: Light theme
- **WHEN** the map is drawn with the `light` theme and its header
- **THEN** the background is `#F6F3EC`, the header band is filled `#121212`, the parsed `font-family` starts with `'IBM Plex Sans'` and ends with `sans-serif`, and every station label has a `font-weight` of at least 700

#### Scenario: Font stack with its quotes
- **WHEN** any map is drawn in either theme
- **THEN** the parsed `font-family` of its root equals `font.sans` character for character, quotes included, and the SVG text writes each of its `'` as `&apos;`

#### Scenario: No header band without the header
- **WHEN** the map is drawn in the `dark` theme without header and legend, as the site draws it
- **THEN** the SVG has no header layer and no shape filled `#1D1C1A`
