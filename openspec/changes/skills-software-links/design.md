## Decisions

- **Key `stackledger-software` in `metadata`**, next to the other relation keys, so `SKILL.md` stays valid for every tool. `stackledger-uses` was rejected (see the proposal's open questions); `stackledger/software` was rejected because `stackledger/` keys are catalogue annotations, and skill metadata uses `stackledger-`.
- **Names are component names** (`metadata.name`), compared ignoring ASCII case, without a `component:` prefix, as the other relation values are plain names.
- **The catalogue check is a warning in `validate`**, positioned in the skill file. `skills validate` has no catalogue, and an error would break a catalogue's pipeline because of a skills repository it may not own. It is a pure function in `src/skills/software.ts`, joined in `src/cli.ts`; `src/validate.ts` is unchanged.
- **The site join is `src/site/software-links.ts`**, a pure function over `SiteData` and `SkillsData`, as `project-journeys.ts`. It reuses each page's dependency impact and each item's `broughtInBy`, so no graph is built twice.
- **Affected** means: declares the item or a component in its dependency impact; or brings in (loads, uses, preloads), directly or not, an affected item.
- **Nothing changes for a set that declares nothing:** no new section, list or report line.

## Risks

A stackledger older than this change reports `stackledger-software` as an unknown key (an error). A skills repository adds the key only after its pipeline pins the release that has it; the docs say so.
