# 15. Processes are structure; their prose stays at its source

- Status: Accepted
- Date: 2026-12-17

## Context

A team's way of working is the third ledger the site lacks, next to the software it uses and the skills its agents load. It is written today as prose: a skill (`delivery:change-flow`), a handbook, a wiki page. The questions a reader asks of it are about structure: which process does this product follow, what are its steps, where does a person decide, which tools and skills does each step use, and which products follow no process at all. Prose cannot answer them; copying the prose into the catalogue would give it a second owner that drifts.

Backstage has no kind for a process.

## Options considered

1. No new kind: processes as named maps of lines (the delivery map of the demo). A map shows tools in order, but not a gate, a role or who follows it.
2. A new kind, `stackledger/v1alpha1` `Process`, holding only structure: an ordered flat list of steps, each with an optional gate and the items it uses, a one-paragraph summary and a pointer to where the prose lives. Followers declare it.
3. The same kind with branches and loops (a workflow language).

## Decision

Option 2.

- **Structure only.** A process has a title, an owner, a lifecycle (`active` or `deprecated`), a summary of at most 300 characters, a `source` (a skill reference or a link) and 2 to 12 steps. There is no body field: the prose stays where it lives and the site links it, as it does not publish the body of a `SKILL.md`.
- **Flat steps.** Steps are an ordered list with no branches and no loops. A step may carry a gate: who decides (a role) and what (`merge`, `release` or `production`). A step lists what it uses: components and skill items.
- **Followers declare it.** A `System` or a `Component` names the processes it follows in the annotation `stackledger/processes`, as a component names its journeys. A new product does not edit the process.
- **Declared, never verified.** Coverage (products with no process, active processes nobody follows, followers of a deprecated process) is computed from what the catalogue declares, and the site says so. It does not read pipelines or repositories.
- **Drawn with the design system.** A process page draws its steps with signwright's `flow` format, wide on a large screen and standing on a phone, in both themes, gates as decision nodes.

## Consequences

- The catalogue gains its first kind that describes how people work. Processes join the site as a Processes division (ADR 14: a division gets its tab when it has data).
- A process that needs a branch is written as two processes or as steps in order; this is a deliberate limit.
- The flow drawing has size limits: steps wrap in rows of up to 4, a row must fit the drawing's width, and each word of a step name must fit its node. A process whose drawing does not fit shows only the ordered list of its steps, which every process page carries anyway, and the build says so.
