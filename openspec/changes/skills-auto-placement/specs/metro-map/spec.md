## MODIFIED Requirements

### Requirement: Suggested positions
Stations without a usable stored position SHALL get suggestions one by one in reference order. The target is the mean of the points of their placed or already-suggested neighbours (stops right before or after them on any line), each counted once, except on a large skills map (see "Large skills map placement"). The suggestion is the free cell nearest the target by octile distance (`max(dx, dy) + (√2 − 1) · min(dx, dy)`), ties by smaller row then smaller column.

#### Scenario: Between two neighbours
- **WHEN** `forge` is unplaced, its neighbours on `ship` are at `[2, 2]` and `[4, 2]`, and `[3, 2]` is free
- **THEN** `forge` is suggested at `[3, 2]`

## ADDED Requirements

### Requirement: Large skills map placement
On a skills map with at least 16 stations that have no stored position, those stations SHALL get target cells by zone instead of by neighbours: one block for each zone (the first zone a station belongs to, in declaration order; stations of no zone in a last block), blocks apart from each other, in slots four cells wide and two high. A station's suggestion is the free cell nearest its target. Below 16 such stations, or when the cells would leave the safe integers, the neighbour rule applies.

#### Scenario: Large map placed by zone
- **WHEN** 31 stations of five marketplaces have no stored position
- **THEN** the stations of one marketplace lie in a block whose bounding box overlaps no other zone's block, and no two stations share a cell

#### Scenario: No unrouted hop
- **WHEN** the same map is laid out
- **THEN** every hop of every line is routed

#### Scenario: Sixteen stations
- **WHEN** 15 stations have no stored position
- **THEN** they are placed next to the stops they follow; with 16 they are placed by zone

#### Scenario: Stations of no zone
- **WHEN** no station belongs to a zone
- **THEN** all form one block; when some do, those of no zone form the last block

#### Scenario: Stored cell near the limit
- **WHEN** a stored position has a column near the largest safe integer
- **THEN** the neighbour rule applies and nothing fails

### Requirement: Large map placement is stable
The placement SHALL depend only on the set, never on the order it was read, and SHALL NOT move or reuse a stored cell: blocks start right of every stored cell, and the placed stations are listed as suggested positions.

#### Scenario: Deterministic placement
- **WHEN** the same set is read with its skills in another order
- **THEN** every station is at the same point

#### Scenario: Stored positions kept
- **WHEN** a station has a stored position and others do not
- **THEN** it stays there, no suggestion uses its cell, and the placed blocks start to its right
