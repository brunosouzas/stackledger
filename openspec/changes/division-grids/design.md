## Context

`/products/` and `/processes/` build their grids with `place()` from `src/site/home.ts`, from data computed in `prepareBuild`. The new pages follow them.

## Decisions

1. **Pages under `/overview/`.** A component, skill, playbook or agent may be named `overview`. `/software/overview/` would then collide with its item page, refusing the name would break existing catalogues, and escaping it (as skill file names are) would change a component's URL. `/overview/software/` and `/overview/skills/` cannot collide; `/overview/` has no page. The two pages share no data with each other.
2. **Data comes from what is already computed.**
   - Cost uses `ReportPage.groupings` (`owner` and `zone`, recurring).
   - Most depended on uses each `ComponentPage.impact.dependants`.
   - Missing fields uses `ReportPage.incomplete`.
   - Journeys use `site.journeys` and `site.maps`.
   - Skills use `SkillsData` (rows, items with `software`, the map's lines with `followedBy`) and the processes' `Used in`.
   - No new graph or report function is added.
3. **One placement for every grid.** All modules are one column and one row, placed with `place()`, so the last module fills its row as on `/products/`.
