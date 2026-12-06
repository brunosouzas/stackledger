## Context

`buildMapModel(view, date)` draws the one software map from `view.layout` and every `Line`; `buildSkillsMapModel(set)` draws the skills map from the skills map file. The page data for both is built apart (`buildSiteData`, `buildSkillsData`) and `prepareBuild` is the one place that has the catalogue and the skill set.

## Decisions

- **A named map is a `MapLayout` with `spec.lines`.** Alternatives: a new kind `Map` (a second document beside the layout for the same positions and zones: duplicated schema, two files to keep in step); a `stackledger/map` label on lines (a map still needs its own positions and zones, so a layout is needed anyway). Reusing `MapLayout` keeps one format for positions; its `metadata` gains an optional `title`. The software map is the layout without `spec.lines`, so every existing catalogue reads as before.
- **References as in the skills map file.** `skill:`, `playbook:` and `agent:` followed by the exact name, resolved by `src/skills/resolve.ts` (plugin first, then exact, then the only plugin with that plain name). One syntax for skills in the whole product. The catalogue reference regex stays for components; the skill form is parsed by `splitReference` of `src/skills/lines.ts`.
- **One model builder for both kinds.** `src/map/named.ts` builds a `MapModel` of `kind: 'named'` from the view, a layout, and a resolver of skill items; component stations reuse the software map's station logic (licence markers, renewal rings), skill stations the skills map's (rule counts). The engine, router and SVG are unchanged except that a named map has its own title and legend symbols.
- **Zones by `members`.** A software zone is joined by a label on the component; a named map needs skills in zones too, so `members` lists references. Matching is by reference, ignoring case for components.
- **Lines claimed by a named map leave the software map.** A line of the family map must not reappear on `/map/` with its component stops only. The claim is `spec.lines`; `validate` warns about a skill stop on a line no named map lists, because nothing would draw it.
- **`validate` takes the skill set optionally.** `validateLoaded(loaded, skillItems?)`: `undefined` means skills are not read (a warning per skill stop, never an error); an array checks. `validate` and `build` read the set the same way (`--skills`, else `spec.skills.folders`). `src/validate.ts` imports only `resolve.ts` and types from `lines.ts`, so no import cycle is added.
- **Pages.** `site/src/pages/maps/[...list].astro` and `maps/[name].astro`, a copy of the skills map page's structure with the zone filter in `list` mode. A skill station links to `skills/<file>/`, a component to `software/<name>/`; a skill stop is drawn only when the build has the skill set and the item exists, because its page exists then.

## Risks

A catalogue that lists a skill stop and is built without skills shows an empty or shorter map; the report names each missing stop. `validate` without skills only warns, so a pipeline that does not read skills cannot catch a typo in a skill name: the docs say to give `validate` the same folders as `build`.
