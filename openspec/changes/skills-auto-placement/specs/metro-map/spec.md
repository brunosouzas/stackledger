## ADDED Requirements

### Requirement: Large skills map placement
On a skills map with at least 16 stations that have no stored position, the stations without one SHALL be placed from target cells: one block for each zone (the first zone a station belongs to, in declaration order; stations of no zone in a last block), blocks apart from each other, stations inside a block in the order the lines first visit them, in slots four cells wide and two high. The nearest free cell to a target SHALL be used, stored positions SHALL never move or be reused, and the placed stations SHALL be listed as suggested positions. The result SHALL depend only on the set, never on the order it was read. Below 16 such stations, stations SHALL be placed as before.

#### Scenario: Large map placed by zone
- **WHEN** 31 stations of five marketplaces have no stored position
- **THEN** the stations of one marketplace lie in a block whose bounding box overlaps no other zone's block, and no two stations share a cell

#### Scenario: No unrouted hop
- **WHEN** the same map is laid out
- **THEN** every hop of every line is routed

#### Scenario: Deterministic placement
- **WHEN** the same set is read with its skills in another order
- **THEN** every station is at the same point

#### Scenario: Small map unchanged
- **WHEN** fewer than 16 stations have no stored position
- **THEN** they are placed next to the stops they follow, as before

#### Scenario: Stored positions kept
- **WHEN** a station has a stored position and others do not
- **THEN** it stays there, no suggestion uses its cell, and the placed blocks start to its right

#### Scenario: Stations of no zone
- **WHEN** no station belongs to a zone
- **THEN** all form one block
