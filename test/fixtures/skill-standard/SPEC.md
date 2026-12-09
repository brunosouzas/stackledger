# Skill standard: specification

Version: **0.1.2**. See [CHANGELOG.md](CHANGELOG.md).

This document defines a **format** for agent skills and the sets they live in: frontmatter, names, descriptions, relations, rules files, agents, plugin marketplaces and folder structure. It does not define a review or versioning process for skills.

## Conventions

The words MUST, MUST NOT, SHOULD, SHOULD NOT and MAY are to be read as in [RFC 2119](https://www.rfc-editor.org/rfc/rfc2119).

**Rules.** Every rule has an ID (`FM-1`), a level in RFC 2119 words, and a status line:

- `checked by stackledger X (error)`: from stackledger release X on, `stackledger skills validate` reports a violation as an error and exits 1. X is a release published on npm; the first is 0.4.1, which carries the checks written for 0.2.
- `checked by stackledger X (warning)`: the same release reports it as a warning, which does not fail a pipeline. stackledger keeps the constraints of the [Agent Skills specification](https://agentskills.io/specification) at warning level so that sets you do not own still pass; this standard still requires them of a set that claims conformance.
- `not checked yet`: no tool verifies the rule. A reviewer applies it, and the examples show what it means.

Rule IDs are never reused and never change meaning within a major version of this standard (before 1.0: within a minor version). While a version is unreleased its rules may still be renumbered. A dropped rule's ID is listed under [Retired IDs](#retired-ids).

**Terms.**

- *Skill*: a folder holding a file named exactly `SKILL.md`.
- *Agent*: a Markdown file in an `agents/` folder, in the Claude Code subagent format.
- *Set*: the skills and agents one agent loads together: the folders given to the checker, or a plugin marketplace.
- *Marketplace*: a Git repository (or folder) with `.claude-plugin/marketplace.json` listing plugins; each plugin may hold `skills/` and `agents/`.
- *Qualified name*: `plugin:name`, how an item of a plugin is named across the set.

**Conformance.** A set conforms to version V when no MUST or MUST NOT rule of V is violated in it. SHOULD rules are expected unless the set states and justifies the exception where its owner reads it (its `AGENTS.md`). A tool that reports conformance states which version of this standard it checked and which rules it does not check. [stackledger](https://github.com/brunosouzas/stackledger) is the reference checker.

**Examples.** Every family has a valid and an invalid example in [`examples/`](examples). They are fictitious (company Northwind) and are checked by `scripts/check.sh`, which runs stackledger on each example and confirms that it ends as documented (an error, a warning or no problem).

## Rule families

| Family | Subject | Rules |
|---|---|---|
| [FM](#fm-frontmatter) | Frontmatter of `SKILL.md` | FM-1 to FM-6 |
| [NAME](#name-names) | Names of skills, agents and plugins | NAME-1 to NAME-6 |
| [DESC](#desc-description) | The `description` field | DESC-1 to DESC-4 |
| [REL](#rel-relations) | Declared relations between items | REL-1 to REL-8 |
| [RUL](#rul-rules-files) | The optional `rules.md` | RUL-1 to RUL-6 |
| [AGT](#agt-agents) | Agent files | AGT-1 to AGT-3 |
| [MKT](#mkt-marketplaces-and-plugins) | Marketplaces and plugins | MKT-1 to MKT-7 |
| [STR](#str-structure-and-content) | Folder layout and content of a set | STR-1 to STR-8 |

## FM: Frontmatter

- **FM-1** A skill MUST be a folder with a file named exactly `SKILL.md`, which MUST start with YAML frontmatter between two `---` lines.
  Why: the frontmatter is what a tool reads to decide whether to load the skill; a file without it is invisible or misread.
  Status: checked by stackledger 0.4.1 (error) for the frontmatter; a file not named exactly `SKILL.md` (`skill.md`) is skipped without a problem
- **FM-2** The frontmatter MUST be strict YAML: one mapping, closed, with no duplicate key. A value that contains `: ` or ` #` MUST be quoted or written as a block scalar.
  Why: a loose scalar breaks the skill's load silently in some tools and not in others.
  Status: checked by stackledger 0.4.1 (error) for invalid YAML, duplicate keys and `: `; a value with ` #` is cut short as a YAML comment without a problem, so that part is not checked yet
- **FM-3** `name` and `description` MUST be present and MUST be non-empty strings.
  Why: they are the only fields every tool needs.
  Status: checked by stackledger 0.4.1 (error)
- **FM-4** Top-level fields SHOULD be limited to those of the Agent Skills specification: `name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools`, plus the tool fields this standard allows: `disable-model-invocation` (Claude Code: only a person loads the skill). Any other field that only one tool reads (for example Claude Code's `argument-hint`) MAY be added and then belongs to that tool, not to this standard.
  Why: unknown fields are ignored by other tools or, worse, interpreted differently.
  Status: checked by stackledger 0.4.1 (warning, one per skill, naming the fields); releases before 0.18.0 also name the allowed tool field
- **FM-5** `metadata` MUST be a mapping whose keys and values are strings. A list or a number MUST be written as a string.
  Why: the Agent Skills specification allows only strings there, and relation keys (REL) live in it.
  Status: checked by stackledger 0.4.1 (warning)
- **FM-6** `license`, when present, MUST be a string and SHOULD be an [SPDX](https://spdx.org/licenses/) identifier. `compatibility`, when present, MUST be a string of 1 to 500 characters.
  Why: a licence that is not machine readable cannot be audited across a set.
  Status: checked by stackledger 0.4.1 (warning) for the types and the length; the SPDX form is not checked yet

## NAME: Names

- **NAME-1** A skill's `name` MUST be at most 64 characters, made of lowercase ASCII letters (`a-z`), digits and hyphens, MUST NOT start or end with a hyphen and MUST NOT hold two hyphens in a row.
  Why: the name is a path segment, a command and a reference key in every tool.
  Status: checked by stackledger 0.4.1 (warning); the checker also accepts lowercase letters outside ASCII
- **NAME-2** A skill's `name` MUST equal the name of its folder (or of the link that leads to it).
  Why: tools that load by folder and tools that load by name must find the same skill.
  Status: checked by stackledger 0.4.1 (warning)
- **NAME-3** A name MUST be unique among the skills of a set, and among the agents of a set. Within a marketplace the unit is the plugin: two plugins MAY each hold an item with one name, and the item is then named `plugin:name`.
  Why: two copies with one name make a tool load one of them silently.
  Status: checked by stackledger 0.4.1 (error)
- **NAME-4** A marketplace name and a plugin name MUST be lowercase letters and digits with single hyphens between them.
  Why: the plugin name is the prefix of every qualified name.
  Status: checked by stackledger 0.11 (error)
- **NAME-5** A name MUST be a technical slug: it MUST NOT carry a person's name. A company or product name MAY be used as a prefix shared by a set (`northwind-docs`).
  Why: names are referenced from relations, rules, agents and other repositories, and a person's name ages and leaks.
  Status: not checked yet
- **NAME-6** An agent's `name` MUST equal its file name without `.md`, and MUST follow NAME-1.
  Why: the same reason as NAME-2 for agents.
  Status: not checked yet

## DESC: Description

- **DESC-1** `description` MUST be at most 1024 characters.
  Why: tools truncate longer descriptions, usually at the end, where the near misses are.
  Status: checked by stackledger 0.4.1 (warning)
- **DESC-2** The first sentence of the description MUST name a situation in which to load the skill, written as `Use when ...`, `Use before ...`, `Use after ...` or `Use for ...`.
  Why: the description is the trigger; a summary of what the skill is does not tell a model when it is needed.
  Status: not checked yet
- **DESC-3** The description SHOULD name the near misses: what a reader could confuse the skill with, introduced by `Not for` or `Do NOT use` and, where one exists, naming the skill that covers it.
  Why: a skill that loads on a near miss costs context and gives wrong guidance.
  Status: not checked yet
- **DESC-4** The description SHOULD be written in English, as one paragraph, unless the set's owner states another language where its `AGENTS.md` reads it.
  Why: a set that agents of different tools read needs one working language.
  Status: not checked yet
## REL: Relations

A relation says that one item asks for another. It is declared, never inferred: a skill named in another skill's body is not a relation, because a declaration says that a file asks for another, not that a tool loads it. Which journeys (kinds of work) a skill serves, and which projects follow them, are not declared in the skill: they are written once, apart from the skills, in a skills map file and a catalogue (stackledger documents both formats).

The keys below are the standard's own, defined by this version. stackledger up to 0.16 reads the same four relations under the names `stackledger-kind`, `stackledger-skills`, `stackledger-agents` and `stackledger-software` (the *legacy keys*, the same meaning and the same value format). Until a stackledger release reads the `skill-standard-*` names, the REL rules are checked on the legacy keys only: see [Transition](#transition), which applies to this version in place of REL-1 for a set that has not moved yet.

- **REL-1** Relations MUST be declared in the skill's `metadata`, with these keys, all string values:

  | Key | Value |
  |---|---|
  | `skill-standard-kind` | `skill` (the default when absent) or `playbook`: a playbook is a skill that orchestrates other skills and agents |
  | `skill-standard-skills` | the skills and playbooks this one uses, names separated by spaces or line breaks |
  | `skill-standard-agents` | the agents this one uses, names separated by spaces or line breaks |
  | `skill-standard-software` | the catalogue components this one needs, by `metadata.name`, separated by spaces or line breaks |

  Why: `metadata` is the one place the Agent Skills specification keeps open for extensions, so every tool still reads the file.
  Status: not checked yet (legacy keys: checked by stackledger 0.4.1 for the keys and for a `kind` other than `skill` or `playbook` (error), 0.15 for the software key)
- **REL-2** Every name in `skill-standard-skills` and `skill-standard-agents` MUST name an item of the same set.
  Why: a relation to a missing item is a broken load that nobody notices until the skill runs.
  Status: not checked yet (legacy keys: checked by stackledger 0.4.1, error)
- **REL-3** A name MAY be plain or qualified (`plugin:name`). A plain name resolves in the writer's own plugin first, then to an exact name, then to the only item of that kind with that name; it MUST be qualified when it still matches items of two or more other plugins.
  Why: a plain name that matches two items is a guess.
  Status: not checked yet (legacy keys: checked by stackledger 0.11, error)
- **REL-4** A name MUST NOT be written twice in one relation, and a skill MUST NOT list itself.
  Why: both are typos that draw a wrong map.
  Status: not checked yet (legacy keys: checked by stackledger 0.4.1, warning)
- **REL-5** A `metadata` key that starts with `skill-standard-` in any letter case and is not listed in REL-1 MUST NOT be used.
  Why: a typo such as `skill-standard-skill` would silently declare nothing.
  Status: not checked yet (legacy prefix: checked by stackledger 0.4.1, error)
- **REL-6** A name in `skill-standard-software` SHOULD be the `metadata.name` of a component of the catalogue the set is published with.
  Why: "what is affected if this software changes?" needs an answer that does not go stale.
  Status: not checked yet (legacy key: a warning from stackledger 0.15, only where a catalogue is read, by `stackledger validate --skills`)
- **REL-7** An agent MUST declare the skills it preloads under its own `skills` field, as a list of strings, in the format of its tool, and each SHOULD name a skill of the set.
  Why: the agent keeps its tool's format; the skills it preloads are the relations an agent has.
  Status: checked by stackledger 0.4.1 (warning) for the list type and for a name outside the set
- **REL-8** During the [transition](#transition), a set that declares one relation under both spellings (`skill-standard-skills` and `stackledger-skills`) MUST give both the same value.
  Why: a tool reads one spelling and ignores the other, so differing values give two maps.
  Status: not checked yet

## RUL: Rules files

A skill MAY hold a `rules.md` next to its `SKILL.md`: the rules of a craft or a process, each with a stable ID, so that a review cites "breaks DOC-1".

- **RUL-1** A rule MUST be a line starting at column 1 with `- **ID** text`, where ID matches `[A-Z][A-Z0-9]*-[0-9]+` (`DOC-1`). Text inside a fenced code block is never a rule.
  Why: IDs are how reviews, profiles and other skills point at one rule.
  Status: not checked yet (stackledger reads only such rules and does not report a malformed line)
- **RUL-2** A rule SHOULD be followed by indented `Why:` and `Check:` lines: the reason, and how a reviewer verifies it.
  Why: a rule without a reason is cargo, and one without a check cannot be applied by someone who did not write it.
  Status: not checked yet
- **RUL-3** A rule ID MUST be unique within its file and SHOULD be unique across the set.
  Why: a citation must lead to one rule.
  Status: checked by stackledger 0.4.1 (error within a file, warning across the set)
- **RUL-4** A file that dropped rules SHOULD list their IDs in a line starting `Retired IDs`. (An ID is never reused for another rule, and keeps its number when its text is reworded.)
  Why: old reviews, pull requests and profiles cite IDs; reusing one makes them say something else.
  Status: not checked yet
- **RUL-5** Rules SHOULD be grouped under `## ` headings, and the IDs of a group SHOULD share one prefix, written in the heading in parentheses (`## Documentation (DOC)`).
  Why: the nearest heading is the rule's group on maps and sites, and the prefix tells where a rule lives.
  Status: not checked yet (stackledger takes the nearest `## ` heading as the group, and reports nothing for a rule without one)
- **RUL-6** Each rule MUST state one requirement that a person can verify.
  Why: "write good documentation" cannot be checked, so it cannot be cited.
  Status: not checked yet

## AGT: Agents

- **AGT-1** An agent MUST be a `.md` file directly in an `agents/` folder (a plugin's, or the top of a given folder) with frontmatter that has `name` and `description` (FM-2, FM-3).
  Why: this is how a tool finds and describes a subagent.
  Status: checked by stackledger 0.4.1 (error for a missing field, reported with the ID of the frontmatter rule it breaks, FM-3; a file in `agents/` without frontmatter is a warning with this ID and is not an agent)
- **AGT-2** An agent's `description` MUST say when to delegate to it, and SHOULD say what it may change (for example `Read-only; never edits`).
  Why: the delegating model chooses an agent from this text.
  Status: not checked yet
- **AGT-3** An agent file MUST NOT declare the relation keys of REL-1; its relations are the `skills` it preloads (REL-7). Its runtime fields (`tools`, `disallowedTools`, `model`, `effort`) are the format of the tool that loads it and are not defined by this standard. Agents with one name MAY exist in two plugins (NAME-3).
  Why: an agent keeps its tool's format, which differs between tools.
  Status: not checked yet

## MKT: Marketplaces and plugins

- **MKT-1** A marketplace MUST have `.claude-plugin/marketplace.json`, a JSON object with a `name` (NAME-4) and a `plugins` list of at most 500 entries.
  Why: the manifest is how a set is read without a network call.
  Status: checked by stackledger 0.11 (error)
- **MKT-2** A plugin entry's `source` MUST be either a folder of the marketplace, written starting with `./` and staying inside it, or a remote source object (a GitHub repository, a Git URL, an npm package). A checker that does not fetch skips a remote plugin, which is then not checked in this marketplace: check its own repository.
  Why: a local plugin can be read and checked with the marketplace, a remote one cannot.
  Status: checked by stackledger 0.11 (a string `source` that is not a `./` folder inside the marketplace is an error; a remote source is skipped with a warning, which a conforming marketplace may carry)
- **MKT-3** Every plugin SHOULD have `.claude-plugin/plugin.json` whose `name` equals the entry's name, a `version`, a `description` and a `repository`.
  Why: the entry's name is the namespace, the file is what the plugin says about itself.
  Status: checked by stackledger 0.11 (warning) for a differing name; the rest is not checked yet
- **MKT-4** A plugin's `version`, when present, MUST follow [SemVer](https://semver.org/).
  Why: `skills drift` and the tools' update commands compare versions, and a version that is not SemVer cannot be ordered.
  Status: not checked yet (stackledger 0.14 compares versions on a machine, `skills drift`, but does not check the form)
- **MKT-5** A plugin MUST hold at least one skill or agent.
  Why: an empty plugin is a mistake in the manifest.
  Status: checked by stackledger 0.11 (warning)
- **MKT-6** Plugin names MUST be unique in a marketplace.
  Why: the plugin name is the namespace.
  Status: checked by stackledger 0.11 (error: the later entry is not read)
- **MKT-7** Each plugin SHOULD have a `README.md` saying what its skills and agents are for and in which order a reader meets them.
  Why: a skill's `description` is written for a model; a person needs a page.
  Status: not checked yet

## STR: Structure and content

- **STR-1** A skill folder MAY hold `rules.md` and resources in the sub-folders `references/` (text to read on demand), `scripts/` (code to run) and `assets/` (files to use in output). Other folders (for example `examples/` or `templates/`) MAY exist; a folder named `reference/`, `resources/` or `docs/` SHOULD be renamed to one of the three.
  Why: one layout lets a tool, a checker and a person find the same things.
  Status: not checked yet
- **STR-2** The body of `SKILL.md` SHOULD NOT exceed 500 lines. Detail beyond that belongs in `references/`, linked from the body.
  Why: the body is loaded whole when the skill triggers; the references are loaded only when needed.
  Status: not checked yet
- **STR-3** A skill folder MUST NOT be inside another skill folder. A skill's sub-folders are its resources.
  Why: a checker does not walk into a skill folder, so a nested skill is invisible to it and to a map.
  Status: not checked yet (stackledger does not enter a skill folder, so a nested skill is skipped without a problem)
- **STR-4** Every `SKILL.md`, `rules.md` and agent file MUST be at most 1 MiB.
  Why: a bound that a pipeline can rely on.
  Status: checked by stackledger 0.4.1 (error); a marketplace manifest over 1 MiB is an error and a plugin manifest over 1 MiB is a warning, both without this ID (this rule names no manifest)
- **STR-5** No file of a set MUST hold a private key or a payment-card number, code blocks included.
  Why: skills are copied into every project that loads them.
  Status: checked by stackledger 0.4.1 (error) in `SKILL.md`, `rules.md`, agent files, manifests and `.stackledgerignore`, descriptions included; other files (`references/`, `scripts/`) are not read
- **STR-6** A public set MUST NOT hold private data: the contents of a real catalogue, host names, accounts, internal URLs, personal data, tokens. Examples, fixtures and rules in a public set MUST use fictitious names (this standard uses the company Northwind).
  Why: a skill set describes its owner's way of working, and a public one is read by everybody.
  Status: not checked yet (STR-5 covers the secrets a tool can recognise)
- **STR-7** A link from a skill to its own files MUST be relative to the `SKILL.md`, and a skill MUST NOT name an absolute path of a person's machine.
  Why: the skill is copied and linked into other folders and machines.
  Status: not checked yet
- **STR-8** A `.stackledgerignore` file MUST list only what is not an installed skill: templates and fixtures that are broken on purpose. It MUST NOT hide a skill that a user installs.
  Why: a skipped skill is not checked, so a pull request could hide a violation.
  Status: not checked yet (stackledger lists the ignored entries in its JSON output, so a pipeline can compare them)

## Transition

stackledger up to 0.16 reads relations under the names `stackledger-kind`, `stackledger-skills`, `stackledger-agents` and `stackledger-software` and reports any other `stackledger-*` key as an error. It does not read `skill-standard-*`. Until a stackledger release does:

- A set MAY declare the legacy keys instead of the `skill-standard-*` keys (REL-1), with the same values, so that its relations are checked and mapped today. A set MUST NOT declare both spellings of one relation with different values (REL-8).
- The REL rules are marked `not checked yet` for the new names. Their examples, and a legacy example that stackledger rejects, are in [`examples/relations`](examples/relations).
- Moving a set from the legacy keys to the standard's is a rename of four keys. It is made when the stackledger release that reads them is pinned.

## Retired IDs

None yet.
