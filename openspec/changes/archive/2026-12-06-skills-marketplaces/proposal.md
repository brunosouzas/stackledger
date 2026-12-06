## Why

Skills are now published as Claude Code plugins in plugin marketplaces ([ADR 11](../../../docs/adr/0011-skills-are-read-from-plugin-marketplaces.md)): a Git repository with `.claude-plugin/marketplace.json` listing plugins, each with its own `skills/` and `agents/`. Checked on 2026-12-05 against a real marketplace with the 0.10.1 build: `skills validate .` finds no agents (they live in `plugins/<plugin>/agents/`, so ten relations fail), and passing `plugins/*/` finds the agents but `plugin:skill` names do not resolve, so the catalogue repository needs one `--skills` per plugin. Two plugins may also hold agents with the same name, and today the second is rejected.

## What Changes

- A given folder that holds `.claude-plugin/marketplace.json` is a marketplace root and is read as one set: every plugin the manifest lists by a local `source` (`./plugins/<name>`) gives its `skills/` and `agents/`. A plugin with a remote `source` (an object) is skipped with a warning; nothing is fetched.
- Each skill and agent of a plugin is named `plugin:name`, and records its plugin and marketplace. Relations, an agent's `skills` and skills map file references resolve a plain name or a qualified one (precedence below); a plain name that matches two plugins' items is an error that asks for the qualified name.
- Names are unique per plugin: agents (and skills) with one name in two plugins are both kept. Each gets its own page, named `plugin--name`, on the Markdown map and on the site, and the page shows its plugin and marketplace.
- Loose skill folders behave as before, and `.stackledgerignore` applies at the top of each given folder, marketplace roots included.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `skill-source`: marketplace roots, plugins, qualified names and their resolution, same-named items in two plugins.
- `skills-map-command`: page file names of qualified names, the plugin and marketplace on item pages, the output-folder guard for a plugin's `agents/`.
- `build-command`: the same output-folder guard.
- `skills-site`: the plugin and marketplace on skill and agent pages.

## Out of scope

- Zones by marketplace, journeys, interchanges and the skills map file in the catalogue repository (`skill-journeys`, SW-347); project journeys (SW-348); named maps (SW-349); the catalogue repository's pipeline (SW-350). Nothing is drawn differently on the metro map: stations carry the qualified name.
- Fetching anything: a remote plugin is never cloned or downloaded. stackledger never looks up what a tool has installed; a folder given explicitly is read wherever it is.
- Telling apart two marketplaces that hold a plugin with one name when given together: the identity has no marketplace part, so their items clash by name.
- A plugin folder given directly (`plugins/<name>`) stays a loose folder: its items have no plugin.
- Plugin manifest fields other than the plugin's name (`plugin.json` paths for custom `skills` or `agents` folders, hooks, commands, MCP servers), `metadata.pluginRoot` and `strict: false` entries that carry their own components.
- Reading skills a marketplace root holds outside its plugins.

## Implicit requirements

- **Errors and invalid input:** requirement. A manifest that cannot be read or parsed, a plugin with a bad name or source, a source that leaves the marketplace, a missing plugin folder and a name clash are problems on their own path; the rest of the set is still read.
- **Limits:** requirement. `marketplace.json` and `plugin.json` share the 1 MiB file limit; a manifest lists at most 500 plugins; names are lowercase letters, digits and hyphens.
- **Repetition and idempotency:** requirement. The same files give the same output; a plugin folder listed twice is read once.
- **Concurrency:** n/a: one read-only process.
- **Security:** requirement. Manifests go through the secret rules like every file; a `source` is never followed outside the marketplace root (lexically or through links); remote sources are not contacted.
- **Logs and observability:** requirement. The warning for a remote plugin names it, so nothing is skipped silently; no other logging.

## Decisions to confirm at gate 1

1. **A marketplace root is recognised by its manifest alone**: a given folder (not a skill folder) with a regular file `.claude-plugin/marketplace.json`. No flag; a root is read only through its plugins. Recommended: it is how Claude Code recognises one, and a loose folder never has the file.
2. **The identity of an item is `plugin:name`, with the plugin name taken from the manifest entry.** A `plugin.json` whose `name` differs is a warning. Recommended: the entry name is what `/plugin install name@marketplace` uses.
3. **Resolution of a plain name:** the declaring item's own plugin first, then an exact name (a loose item or a qualified name), then the only plugin item with that name; two or more is an error (a warning for an agent's `skills`, which a tool only skips). Recommended: it matches what an author means, and a set of loose folders resolves exactly as before.
4. **Remote plugins are a warning, never an error**, so a marketplace that mixes local and remote plugins can still pass CI.

## Documentation

- `docs/skills.md`: marketplaces, plugins, qualified names, resolution, remote plugins; the "Planned" note narrowed to what is still planned.
- `README.md`: one sentence in "Agent skills"; `AGENTS.md`: the implemented list.
- `docs/architecture.md`: the module map (`src/skills/marketplace.ts`, `resolve.ts`).
- `docs/roadmap.md`: the `skills-marketplaces` row delivered.
- Brain vault: the stackledger roadmap and changelog, after the merge.
