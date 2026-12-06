# Design: one private site at the root

No real choice between alternatives beyond what ADR 13 decided; these are the decisions the ADR left to this change.

1. **`spec.sites`: accepted, checked, ignored, warned.** Removing the key from the schema would make an existing catalogue fail with an unknown-field error, a behaviour change by surprise. Keeping its checks and adding a warning tells the owner what happened and lets them delete it. `spec.views.staff.hide` likewise (the MCP and map staff views still read it).
2. **Old links: 301.** The move is permanent and the redirect rules are cheap. A browser that cached it keeps working because `/full/*` never returns.
3. **Publication by entry set.** The staged site is the `site/` folder in staging (the top-level files and folders Astro wrote, plus `_headers`, `robots.txt` and `_redirects`); the marker stays in `root/` and is renamed last (the commit point). The old fixed list of six entries becomes the entries of the output folder at publication time plus the staged ones; every existing one other than the marker and staging folders moves to `old/`. The manual restore of `docs/site.md` is reworded to the same steps (delete what is no longer in the staging `site/` folder and has the name of a staged entry; move `old/` back).
4. **`--view staff` stays.** ADR 13 keeps it while the view exists in the code; only a deprecation line is added. The `full` view stays the default.
5. **Caddy group `readers`.** One policy, one group. The old `staff` and `finance` groups no longer admit anyone; the docs say to rename or add the group in the provider.
