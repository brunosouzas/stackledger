## MODIFIED Requirements

### Requirement: Skills pages
When a skill set is built, the site SHALL have the list `/skills/`, the map `/skill-map/`, the rules index `/rules/`, and one page per item: `/skills/<file>/` for a skill, `/playbooks/<file>/` for a playbook and `/agents/<file>/` for an agent, `<file>` being the page file name `stackledger skills map` gives the item, without `.md`. Without a skill set, none of these pages SHALL exist.

#### Scenario: Item pages
- **WHEN** the set has the skill `writer`, the playbook `release` and the agent `reviewer`
- **THEN** the site has `/skills/writer/`, `/playbooks/release/` and `/agents/reviewer/`

#### Scenario: Name that is not a file name
- **WHEN** a skill is named `Writer`
- **THEN** its page is `/skills/_577269746572/`

#### Scenario: Skill and agent with one name
- **WHEN** the set has a skill and an agent both named `reviewer`
- **THEN** the site has `/skills/reviewer/` and `/agents/reviewer/`

#### Scenario: No skill set
- **WHEN** a site is built without a skill set
- **THEN** it has no `/skills/`, `/skill-map/`, `/rules/`, `/playbooks/` or `/agents/` folder and no page links to one

### Requirement: Skills map shown size
`/skill-map/` SHALL size the skills map and its frame as the software map page does (catalogue-site, "Map shown size"): the initial viewBox width in CSS pixels, or narrower when the frame's room is smaller, the frame's content box as wide as the map and centred, and the same size while zooming and panning, with no inline style or script.

#### Scenario: Skills map not enlarged
- **GIVEN** a 1360-pixel-wide window and the example skills map, whose viewBox is narrower than the room
- **WHEN** the reader opens `/skill-map/`
- **THEN** the map is as wide as its viewBox, the frame's content box is as wide as the map, and the frame's left and right distances to the content column's edges are equal (each within 1 pixel)

#### Scenario: Same ink as the software map
- **GIVEN** a 1360-pixel-wide window
- **WHEN** the reader opens `/map/` and `/skill-map/`
- **THEN** neither map shows more than 1.01 pixels per initial viewBox unit, and the software map's pixels per unit are within 5% of the skills map's

#### Scenario: Skills map just wider than the room
- **GIVEN** a 677-pixel-wide window, so that the room is narrower than the skills map's 675.6-unit viewBox
- **WHEN** the reader opens `/skill-map/`
- **THEN** the map is as wide as the frame's content box (within 1 pixel) and the page has no horizontal scroll

#### Scenario: Skills map on a phone
- **GIVEN** a 390-pixel-wide window
- **WHEN** the reader opens `/skill-map/`
- **THEN** the map is as wide as the frame's content box (within 1 pixel) and the page has no horizontal scroll

#### Scenario: Skills zoom keeps the shown size
- **WHEN** the reader presses zoom in twice on `/skill-map/`, then drags the map
- **THEN** the map's width and height on the page are the same as before (within 1 pixel)

#### Scenario: Skills shown size without JavaScript
- **GIVEN** JavaScript is disabled and a 1360-pixel-wide window
- **WHEN** the reader opens `/skill-map/`
- **THEN** the whole map is shown, as wide as its viewBox (within 1 pixel)

## REMOVED Requirements

### Requirement: Same skills in every site
**Reason**: ADR 13: one private site at the root: one site, so there is no second site to compare
**Migration**: None: the Skills pages are built once from the set.
