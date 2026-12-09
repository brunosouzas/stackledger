## Why

A skills map of about 50 skills (5 marketplaces, 10 plugins, 6 journeys of 7 stops) with no positions in `stackledger-skills.yaml` is unreadable: the engine packs the stations into a small cluster, labels overlap and nine hops are unrouted (SW-354). The suggestion rule places a station next to the stops it follows, so journeys that share stations pull everything into one lump. The hand-placed example (`examples/northwind-journeys/`) reads well; a real set has no hand placement.

## What Changes

- A skills map with many stations that have no stored position gets target cells from a zone-aware placement: each zone (marketplace, playbook) is a block of its own, its stations in the order the journeys first visit them, in slots wide enough for a wrapped label. The engine still picks the free cell nearest each target, never moves a stored position, and still lists the result as suggested positions to paste.
- Small maps keep the neighbour rule (below 16 unplaced stations), so existing maps do not move.
- No new command and no new input: `skills validate` and `build` already report the suggested positions.

Why not a command that proposes positions: the build already prints suggestions to paste, and the layout is deterministic, so the same placement serves both; a second code path would have to be kept in step.

## Capabilities

### Modified Capabilities

- `metro-map`: placement of stations without a stored position on a large skills map.
