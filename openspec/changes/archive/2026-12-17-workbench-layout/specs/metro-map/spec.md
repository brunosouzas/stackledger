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

### Requirement: Design system tokens
The `light` and `dark` themes SHALL take their colours and ink measures from the tokens of `@brunosouzas/signwright`, pinned to one exact version: background, text, muted, grid, panel, shadow colour, rim colour and rim width from `surface.<theme>`; outline width, shadow offset, line width, casing and bend radius from `map`; ink, station and badge text from `color`; licence and renewal colours from `color.state`, and no accent; the font stack from `font.sans` ("Themes").

#### Scenario: Theme values are the tokens
- **WHEN** the `dark` theme is read
- **THEN** its background equals `surface.dark.background`, its outline colour `surface.dark.muted`, its shadow colour `surface.dark.shadow`, its rim width `surface.dark.rimWidth`, its outline width `map.outline`, its line width `map.lineWidth` and its bend radius `map.bendRadius`

#### Scenario: Light theme has no rim
- **WHEN** the `light` theme is read
- **THEN** its rim is disabled, because `surface.light.rimWidth` is 0, its outline colour is `color.ink`, and `inkOf` gives an outline equal to `map.outline`

#### Scenario: Dark theme has no rim and no shadow
- **WHEN** the `dark` theme is read
- **THEN** its rim is disabled, because `surface.dark.rimWidth` is 0, and `inkOf` gives an outline equal to `map.outline` and a shadow of `[0, 0]`, because `map.shadow` is 0

#### Scenario: State colours are the tokens
- **WHEN** either theme is read
- **THEN** its licence colour is `color.state.healthy` (`#3DDC84`), and its renewal colour `color.state.blocked` (`#FF8A3D`), and it has no accent field
