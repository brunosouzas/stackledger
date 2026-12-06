# 11. Skills are read from plugin marketplaces; skills map lines are journeys

- Status: Accepted
- Date: 2026-12-05

## Context

[ADR 10](0010-agent-skills-are-a-second-ledger-read-from-their-folders.md) made skills a second ledger, read from their folders, and drew the skills map with playbooks as zones. Since then skills moved: they are published as Claude Code plugins in plugin marketplaces, which are Git repositories with a `marketplace.json` listing plugins, each with its own `skills/` and `agents/`. A skill is named `plugin:skill`, and two plugins can hold agents with the same name. Playbooks are no longer the way skills are organised, so a zone that has to be a playbook describes a structure that does not exist any more, and the map shows little of what a person cares about: which kinds of work the skills serve.

## Options considered

1. Keep reading folders only, one `--skills` per plugin folder, and keep playbooks as the zones.
2. Read marketplaces as well as folders, and draw the map from the kinds of work instead of from playbooks.

## Decision

Option 2. This complements ADR 10; it does not replace it.

- **Marketplaces are a source.** stackledger reads a Git repository with a Claude Code `marketplace.json`: the plugins it lists and, in each, `skills/` and `agents/`. Names resolve as `plugin:skill`. Agents with the same name in two plugins are both kept, each under its plugin. Loose skill folders keep working as they do today.
- **Marketplaces are read from their repositories, never from what is installed.** A marketplace is read from its Git repository, not from a tool's plugin cache. Folder sources are unchanged: a folder you point at is read wherever it is. What a tool has installed on a machine is the business of `skills-drift`, which runs only on that machine.
- **Lines are journeys.** On the skills map a line is a kind of work (for example "ship a change" or "publish an article"), taken from the processes a person has documented. It follows [ADR 3](0003-lines-are-journeys.md). Playbooks stop being how the map is organised: zones are no longer playbooks.
- **Zones are marketplaces.** Today a zone must be a playbook. A zone is a marketplace; skills that come from no marketplace get a zone of their own. Skills and agents that serve several journeys show as interchanges, and the rest stay in the list.
- **Where the skills map file lives.** Today `stackledger-skills.yaml` is read only from the top of a skills folder. It may also live in the catalogue repository, next to the software map, because journeys are about work, not about one marketplace.
- **Projects declare journeys, not skills.** A project component in the catalogue declares the journeys it follows, with an annotation (the exact key is for the spec of `project-journeys`; a candidate is `stackledger/journeys`, a comma-separated list of line names). The per-project view is computed from the journeys: which skills and marketplaces the project passes through. Nobody keeps a per-skill list by hand.

## Consequences

- The skills map reads as "what kind of work uses what" instead of "which playbook loads which skill".
- A person with plugins in several marketplaces gets one site, with each marketplace as a zone.
- The journeys are written by hand. That is deliberate, as in ADR 3: a journey records knowledge a machine cannot discover.
- Playbooks stay readable as items of the skills ledger, but nothing needs them.
- `skills-drift` reads the marketplace clones Claude Code keeps under its plugins folder, never the plugin cache, and compares versions only; it makes no network call, so "behind" means behind that clone.
- The changes are `skills-marketplaces`, `skill-journeys` and `project-journeys` in the [roadmap](../roadmap.md). Until each lands, the skills docs describe what is built today.
