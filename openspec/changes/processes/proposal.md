## Why

Phase 6 of SW-445. The site shows what a team uses (Software), what its agents load (Skills) and what it builds (Products), but not how it works: which process a product follows, where a person decides, which tools and skills each step uses, and which products declare no process. [ADR 15](../../../docs/adr/0015-processes-are-structure.md) decides that a process is structure in the catalogue, and its prose stays at its source.

## What changes

- **The `Process` kind** (`stackledger/v1alpha1`):
  - fields: title, owner, lifecycle (`active` or `deprecated`), a summary of at most 300 characters, a `source` (a skill reference or a link) and 2 to 12 flat steps;
  - each step: an optional gate (who decides `merge`, `release` or `production`) and what it `uses` (components and skill items);
  - no body field.
- **Followers declare it:** `stackledger/processes` on a `Component` or a `System`. A name that matches no valid process is a warning.
- **A Processes division:**
  - the tab, after Products, when there is a valid process;
  - `/processes/`, a grid of modules: processes, gates and coverage;
  - `/processes/<name>/`: summary, source, "The path" drawn with signwright's `flow`, gates, the software used with its removal impact, the skills used, and followers.
- **Coverage:** products without a process, active processes nobody follows, and followers of a deprecated process, labelled "declared in the catalogue". It appears on `/processes/` and in the new home module "How do we work?".
- **On item pages:**
  - component and product pages show `Follows`;
  - component and skill pages show `Used in`, with the step and the process.
- **Demo:** two fictitious Loomwork processes, followed by two Loomwork products; the third follows none, so coverage shows a gap.

## Out of scope

- The module grids of the Software and Skills divisions: the next change of phase 6, `division-grids`.
- Branches, loops or parallel steps; steps across lanes.
- Reading pipelines or repositories to check that a process is really followed.
- Processes in the MCP server, the staff view and `/reports/`.
- Coverage in the attention module.
- A sub-navigation for Processes.

## Implicit requirements

- **Errors and invalid input:** requirements.
  - A malformed process is an error on its field, so the build skips the process.
  - A `stackledger/processes` name that matches nothing is a warning.
  - A flow that signwright refuses falls back to a list, and the build report names it.
- **Limits:** requirements. 2 to 12 steps, step names of 40 characters, roles of 60, at most 10 uses per step, and a summary of 300.
- **Repetition and idempotency:** n/a: the build is a pure function of its inputs; duplicate process names follow the existing duplicate rule.
- **Concurrency:** n/a: one build process.
- **Security:** requirements.
  - The link `source` is allowed only on its own process page.
  - Step names and roles are escaped in the drawing and on the page, and backticks are not read as markup.
  - Processes pass the secret scan, as every checked document does.
  - The staff view holds none.
- **Logs and observability:** requirement. The build report names each process drawn as a list.

## Documentation

- `docs/adr/0015-processes-are-structure.md` (new) and `docs/adr/README.md`.
- `docs/catalogue-format.md`, `docs/site.md`, `docs/architecture.md`, `docs/roadmap.md`, `README.md`, `AGENTS.md`.
- `examples/demo`; `docs/images` retaken, plus one shot of a process page.
- Vault, after merge: `10-personal/projects/stackledger/_index.md`.
