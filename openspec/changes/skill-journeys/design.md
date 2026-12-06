## Context

Zones are resolved in two places that must agree: `src/skills/lines.ts` (validation, `zoneMembers`) and `src/skills/metro.ts` (drawing). Journeys need no code: a `Line` already has free stops, and the map engine already draws an item on two lines as an interchange.

## Decisions

- **Zone name grammar.** `playbook:<name>` and `marketplace:<name>` are explicit; a plain name is a playbook when one matches (as before, so old maps are unchanged), else a marketplace; one that is both is an error asking for the prefix. `loose` alone is the zone of items with no marketplace; it never resolves to a playbook or marketplace (use the prefix for one called `loose`). Alternative rejected: a separate `kind` field on a zone, which would change the shared `MapLayout` schema the software map uses.
- **Zone keys** (`data-zone`): a playbook keeps its page file name; a marketplace is `marketplace--<name>`; loose is `loose`. Old maps give the same keys.
- **Members of a marketplace zone:** every skill, playbook and agent whose `marketplace` is that name. Only the manifest name identifies a marketplace; two given marketplaces with one name are one zone (skills-marketplaces already says their items clash by name).
- **Map file in the catalogue:** `spec.skills.map`, a relative path whose base name is `stackledger-skills.yaml`. That base name is what the catalogue loader already skips, so the Lines in it never become software lines. It is read first, so its `MapLayout` is the one used and a layout at the top of a folder becomes the "Only one MapLayout" error. `readSkillSet` takes it as `options.mapFile`; the given folders' files follow in folder order, a file seen twice (by real path) once. Without folders in use there is no skill set, so the setting then has no effect.
- **Legend and filter text:** the label is computed from the zones drawn: all marketplaces (and loose) say Marketplace, all playbooks say Playbook, a mix says Zone.

## Risks

A marketplace zone is large when a marketplace has many plugins; the convex area then covers a lot. Readability is judged on the Northwind example with three marketplaces, and the engine's labels, parallel bundles and zone titles are used as they are.
