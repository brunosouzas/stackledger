## Why

skill-standard 0.2.0 allows one tool field, Claude Code's `disable-model-invocation` (FM-4), so that a skill only a person loads does not warn. Today `skills validate` names it in the FM-4 warning.

## What Changes

- `disable-model-invocation` no longer counts as a field outside the specification. Every other field still does.
- The pinned standard moves to 0.2.0.

## Capabilities

### Modified Capabilities

- `skill-source`: fields outside the specification.

## Out of scope

- Any other tool's field (`argument-hint`, `user-invocable` and the rest).
- Checking the field's value.

## Implicit requirements

- Errors and invalid input: out of scope; the value is the tool's, not checked.
- Limits: n/a, no new input.
- Repetition and idempotency: n/a, a read-only check.
- Concurrency: n/a.
- Security: n/a, the value is not read or printed.
- Logs and observability: n/a.

## Documentation

`docs/skills.md`.
