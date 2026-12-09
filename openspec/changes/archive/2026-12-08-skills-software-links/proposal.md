## Why

A skill often needs a piece of software: a build runner, a wiki, a gateway. The catalogue knows the software and the skill set knows the skills, but nothing joins them, so "which skills are affected if this changes?" is answered from memory. It is the opposite direction of `project-journeys`: there a component says which journeys it follows; here a skill says which components it uses.

## What Changes

- A skill or playbook declares the components it uses in `metadata.stackledger-software`: component names separated by whitespace, as `stackledger-skills` and `stackledger-agents` are.
- `stackledger validate`, when it reads a skill set (`--skills` or `spec.skills.folders`), warns about a declared name that matches no component of the catalogue.
- `stackledger build` with a skill set links both ways: the skill or playbook page lists the software it uses; the component page lists the skills that use it.
- The impact section of component and licence pages adds the affected skills, playbooks and agents: those that use the item or anything that depends on it, and whatever brings those in.
- The build report names every declared component that the catalogue does not hold.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `skill-source`: the key `stackledger-software` and its checks.
- `validate-command`: warnings for names the catalogue does not hold.
- `skills-site`: the links both ways and the affected skills.
- `build-command`: the report lines.

## Out of scope

- Agent files declaring software: they keep their tool's own format (an agent is affected through what it preloads).
- Licences or other resources as targets: a licence reaches a skill through the components that depend on it.
- The MCP server (its `impact` tool reads the catalogue only), `skills map` pages, the skills and named maps, `drift`, and the deprecated `staff` view.
- Inferring the software from a skill's text.

## Decisions for the owner to confirm

Both are applied in this change; the owner confirms them by approving the pull request.

1. The key name: `stackledger-software` is proposed; the card wrote `stackledger-uses`. "uses" already names the skill-to-agent relation in the diagrams and pages, and the other keys are named after what they list.
2. A name the catalogue does not hold is proposed as a warning, never an error: one skill set can serve several catalogues, and the skills repository's own CI has no catalogue.

## Implicit requirements

- **Errors and invalid input:** requirement. A non-string value is an error, as for the other keys; a repeated or unknown name is a warning; the other names are still read.
- **Limits:** requirement. Values are bounded by the 1 MiB file limit; each item is listed once; the component impact keeps its 500 limit.
- **Repetition and idempotency:** requirement. Spellings that differ only in ASCII case are one name; output depends only on the files; relation cycles end.
- **Concurrency:** n/a: one read-only process.
- **Security:** requirement. Names are cleaned of control and format characters and shown as text; the secret scan of skill files already covers the value.
- **Logs and observability:** requirement. Every unmatched name is reported with its skill.

## Documentation

`docs/skills.md`, `docs/catalogue-format.md`, `docs/site.md`, `docs/architecture.md` (module map), `docs/roadmap.md`, `README.md`, `AGENTS.md`, the shipped skill `skills/stackledger-skill-sets`, `examples/northwind-journeys/`. Brain vault roadmap and changelog after the merge.
