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

## Out of scope

- Label and zone-title placement (SW-353, done); a placement for software maps or named maps; a command that proposes positions (the build report already does).
- Using stored neighbours: hinted stations go right of all stored cells, so a half hand-placed map is completed beside it, not inside it.

## Implicit requirements

- **Errors and invalid input:** requirement. Stored cells near the safe-integer limit disable the hints and the neighbour rule applies; nothing throws.
- **Limits:** requirement. The sizes follow the existing limits; the placement is linear in the stations, and no spread of a long list into arguments.
- **Repetition and idempotency:** requirement. Same set, same placement, in any read order.
- **Concurrency:** n/a: one read-only process.
- **Security:** n/a: no new input; names are drawn as before.
- **Logs and observability:** n/a: the build report already lists the suggested positions.

## Documentation

- `docs/skills.md`, `docs/map.md`, `docs/architecture.md` (module map), `docs/roadmap.md` (row), `AGENTS.md` (implemented list). No vault or ADR change.
