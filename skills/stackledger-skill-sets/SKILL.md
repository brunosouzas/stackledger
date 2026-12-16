---
name: stackledger-skill-sets
description: "Use when checking or documenting a set of agent skills, playbooks, agents and rules (a skills repository or a Claude Code plugin marketplace) with stackledger: running stackledger skills validate, fixing the problems it reports, keeping the Markdown map of declared relations up to date with stackledger skills map, or adding both to CI."
---

# stackledger skill sets

`stackledger skills validate` and `stackledger skills map` read a set of skills, playbooks, agents and rules from folders and never change them. The full reference is [docs/skills.md](https://github.com/brunosouzas/stackledger/blob/main/docs/skills.md). Run them with `npx --yes @brunosouzas/stackledger skills ...` (Node.js 22.12 or later), or `node dist/cli.js skills ...` from a clone.

## Rules

- **The folder is the source.** Edit the `SKILL.md`, agent or `rules.md` files; never edit what `skills map` wrote.
- **Fix errors, read warnings.** Errors fail CI; warnings (a name that differs from its folder, a field outside the Agent Skills specification) are for a person to judge. Do not silence a problem by deleting the relation or the file that shows it.
- **No secrets.** A private key or a payment-card number in any file read is an error, code blocks included.
- **Remote plugins are skipped**, with a warning: stackledger makes no network call. Check the plugin's own repository out and give that folder.

## Check the set

```sh
stackledger skills validate [folder...] [--map <file>] [--json]
```

With no folder it reads the current folder. A folder that holds `.claude-plugin/marketplace.json` is read through its plugins (items are named `plugin:name`); any other folder is walked for `SKILL.md` files and a top-level `agents/` folder. Each problem is one line, `path:line:column error|warning field message [RULE-ID]` (the ID of the skill-standard rule it breaks, when it breaks one; see docs/skills.md, The skill standard), then a counts line. Exit 0: no errors; 1: errors; 2: usage or folder problem.

Typical errors: a name in `metadata.stackledger-skills` or `stackledger-agents` that is not in the set, a second skill with the same name, a missing `name` or `description`, an unknown `stackledger-*` key. Fix the file and the line it names, then run the command again until the counts line says `errors: 0`.

To keep a template or a deliberately broken fixture out of the set, list it in a `.stackledgerignore` at the top of the given folder (`.gitignore` syntax; see [Ignore file](https://github.com/brunosouzas/stackledger/blob/main/docs/skills.md#ignore-file)).

## Map the relations

```sh
stackledger skills map . --out docs/skills-map
stackledger skills map . --out docs/skills-map --check
```

The first writes an index and one page per skill, playbook and agent, with Mermaid diagrams of the declared relations (`loads`, `uses`, `preloads`), into a folder stackledger owns: it removes every other file inside its `skills/`, `playbooks/` and `agents/` folders, so pick a folder nothing else uses. The second writes nothing and lists what is out of date; it exits 1 when anything is, for CI. Exit 2 means a usage error, a given folder that does not exist or cannot be listed, or a refused output folder (such as one inside a skill folder or on a hidden path).

Run `skills validate` first: a set with errors is still mapped, but without the items that have them.

## CI

Run both on every pull request, pinned to the stackledger version you have reviewed (replace `<version>`):

```yaml
      - run: npx --yes @brunosouzas/stackledger@<version> skills validate
      - run: npx --yes @brunosouzas/stackledger@<version> skills map . --out docs/skills-map --check
```

## Journeys on the site

`stackledger build <catalogue> --out <dir> --skills <folder>` adds a Skills section to the site, and a skills map file `stackledger-skills.yaml` draws journeys as lines and marketplaces as zones. Check the file with `skills validate --map <file>`. Its format is in [docs/skills.md](https://github.com/brunosouzas/stackledger/blob/main/docs/skills.md#the-skills-map-file). A skill declares the catalogue components it needs in `metadata.stackledger-software` (names separated by spaces; stackledger 0.15.0 or later), and the site links both ways; `stackledger validate <catalogue> --skills <folder>` warns about a name the catalogue lacks.
