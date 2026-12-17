## Why

Bruno's skill sets follow a public format, [skill-standard](https://github.com/brunosouzas/skill-standard) (SW-357, pinned at 0.1.1), whose rules each carry an ID (`FM-3`) and a status: `checked by stackledger X` or `not checked yet`. `stackledger skills validate` already checks most of that format, but its messages carry no rule ID, nothing ties the tool to a version of the standard, and nothing proves the standard's "checked" marks are true (SW-382, step 1).

## What Changes

- stackledger pins the version of the standard it checks (`STANDARD_VERSION`, `src/skills/standard.ts`) and keeps a copy of the standard's `SPEC.md` as a test fixture. A unit test fails when the copy's version differs from the pin, or when the rules the copy marks as checked differ from the rules the code reports.
- Every problem of `skills validate` that breaks a rule of the standard carries that rule's ID: a text line ends with ` [FM-3]`, a JSON problem has a `rule` field. `stackledger validate` shows the same for the skill-software warning (`REL-6`).
- `skills validate --json` gets a last key, `standard`, with the pinned version; `--help` names it too.
- One test per checked rule builds a set that breaks it and expects the ID, so a mark in the standard is backed by a check and a test.
- No new rule is checked. Rules the standard marks `not checked yet` stay so; adding any of them would change what the standard must say before the pin can name it.

Why a fixture copy and a constant, not a fetch of the standard: tests stay offline (the tool makes no network call, and CI should not depend on another repository); the copy is one file whose diff shows what a new version of the standard changes.

## Capabilities

### Modified Capabilities

- `skills-validate-command`: rule IDs in the text and JSON output, the standard's version in the JSON output and the help.

## Out of scope

- Reading the standard's `skill-standard-*` relation keys (a separate card, per the standard's Transition section).
- Running `skills validate` over Bruno's skill sets and CI in each skills repository (SW-382 steps 2 and 3).
- New checks for rules marked `not checked yet` (for example NAME-6, MKT-4, DESC-2): follow-ups, each with its release of the standard.

## Implicit requirements

- **Errors and invalid input:** n/a: no new input.
- **Limits:** n/a.
- **Repetition and idempotency:** requirement. The same set gives the same IDs in any run.
- **Concurrency:** n/a: one read-only process.
- **Security:** requirement. A rule ID is a fixed string from a list in the code, never text from a file, so it cannot carry a file's content; fixed messages that hide secret values are unchanged.
