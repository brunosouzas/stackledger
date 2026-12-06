## Context

An item's identity is its `name`, used as the key by relations, the map pages, the skills metro map and the site. Marketplaces need the same plain name in two plugins.

## Decision

An item of a plugin has `name` = `plugin:plain` and keeps `plain`, `plugin` and `marketplace`. A loose item has `name` = `plain` and no plugin. Because `name` stays the identity everywhere, graph, metro map, pages and site keep working unchanged and show the qualified name; only places that read what an author wrote (relations, preloads, skills map file references, zone names) resolve it, through one function (`src/skills/resolve.ts`). Alternatives: a separate `id` field next to `name` (rejected: every consumer would need changing, and a missed one would key on the plain name and merge two agents).

Page file names: `plugin--name` when both parts are valid names. Valid plain names never hold `--`, so it cannot clash with a loose item. Anything else keeps the hexadecimal form of the whole qualified name.

Marketplace reading is in the walk, because the walk decides what is found and applies `.stackledgerignore`. The walk lists a plugin's `skills/` and `agents/` with the same code as a loose folder, below the plugin's path; ignore patterns are relative to the given folder, so `plugins/legacy/` skips a plugin.

## Risks

A skill whose frontmatter `name` holds `:` (only a warning today) could clash with a qualified name; the set reports the clash as "already used".
