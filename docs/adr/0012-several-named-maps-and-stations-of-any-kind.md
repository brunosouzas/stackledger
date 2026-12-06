# 12. A catalogue holds several named maps, and a station may be software or a skill

- Status: Accepted
- Date: 2026-12-05

## Context

A catalogue has exactly one `MapLayout`, the software map, and a skill set has its own layout in its skills map file ([ADR 3](0003-lines-are-journeys.md), [ADR 4](0004-own-map-engine-with-stored-positions.md)). There is no way to draw another picture of the same catalogue, for example the products of one family: the tools, the connectors and the skills that go with them, for the people who can open the site.

## Options considered

1. A special "family map" feature next to the software map and the skills map.
2. A general feature: a catalogue holds several named maps, and a station on any of them may be a software component or a skill.

## Decision

Option 2. Each map has a name, its own lines and its own stored positions and zones, as the one `MapLayout` has today. A station refers to a software component or to a skill, and the engine and the pages treat both alike. The first use is a map of a product family. The family's website is a separate matter and is not part of this decision.

## Consequences

- No new map engine: positions stay stored data, per map.
- `stackledger validate` must know about skills, because a map can now refer to a skill. How the catalogue reaches the skill set (its marketplaces or folders) is an open design point for the `named-maps` spec.
- Open point for the `named-maps` spec: how the named maps relate to the skills map file of [ADR 11](0011-skills-are-read-from-plugin-marketplaces.md) (whether the skills map becomes one of them, and which applies when both exist). `skill-journeys` lands first and must not fix a location that `named-maps` would undo.
- The site needs a way to list and open the named maps; today it has `/map/` for software and `/skill-map/` for skills.
- Who can open a map is decided by who can open the site ([ADR 13](0013-one-private-site-at-the-root.md)); a map is not a public showcase.
- The change is `named-maps` in the [roadmap](../roadmap.md).

## Outcome of the `named-maps` change

The open points were settled in its spec (proposed to the owner; the decisions below are his to confirm):

- A named map is a `MapLayout` with `spec.lines`; the layout without it is the software map. The map's name is its `metadata.name`, and it is open at `/maps/<name>/`.
- A station refers to a skill as `skill:<name>` (or `playbook:`, `agent:`), as in a skills map file.
- The catalogue reaches the skill set the way `build` does: `--skills` or `spec.skills.folders`; `validate` takes the same `--skills`.
- The skills map stays separate (`/skill-map/`, its own file); the two do not interact.
