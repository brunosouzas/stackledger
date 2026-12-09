## Context

`suggestPositions` (`src/map/suggest.ts`) puts a station at the free cell nearest the mean of its already placed neighbours along the lines, else in the next column of row 0. On a large skills map the lines cross zones constantly, so the neighbours of every station are scattered and the stations end up in adjacent cells; a wrapped label is about three cells wide, so labels collide, and the packed cells leave the router no corridors.

## Decisions

- **Hints, not positions.** `MapModel.hints` holds target cells; `suggestPositions` uses a hint instead of the neighbour mean. Stored positions stay reserved, the nearest-free-cell search keeps the result unique, and the stations are still flagged as suggested. Alternative: write positions straight into the model: loses the suggestion flag and the report.
- **Blocks by first zone.** A station joins the block of the first zone it belongs to (declaration order), or a last block. Overlapping zones keep their hulls; only the placement needs one home.
- **Slots of 4 by 2 cells** and blocks two cells apart, blocks in rows of about the square root of their number. Measured on the 50-skill reproduction: 3 columns left labels touching lines, 4 columns read cleanly. Inside a block, stations follow their first visit by the lines, in snake order, so consecutive stops of a journey inside one zone are neighbours.
- **A threshold of 16 unplaced stations.** Under it the neighbour rule gives compact, readable maps and its results are part of existing tests and users' pasted positions. Over it the old rule is the cluster the card describes.
- **Software maps and named maps are untouched**: only `buildSkillsMapModel` sets hints.

## Risks

A set whose zones are all one huge marketplace gets one large block, a plain grid in first-visit order: readable, not clever. Hand placement still wins.
