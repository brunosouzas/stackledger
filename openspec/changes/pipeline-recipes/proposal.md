# Proposal: pipeline-recipes

## Why

The catalogue repository template runs only on GitHub Actions. A person or company whose catalogue lives on GitLab, Jenkins or Azure DevOps has no worked example of the three steps any CI runs. Roadmap v2, item 8 (SW-169).

## What Changes

- `examples/pipelines/`: `gitlab-ci.yml`, `Jenkinsfile`, `azure-pipelines.yml` and a short README. Each scans the repository and its history with a pinned, checksummed gitleaks, runs `stackledger validate catalog`, runs `stackledger build catalog` dated today in UTC into a folder inside the workspace, refuses a left-over staging folder, removes the marker file and keeps the site as the run's artifact. They never deploy and hold no credential.
- `docs/pipelines.md`: the three steps, a table of the recipes, per-CI notes, and the rule for publishing the artifact (behind sign-in only).
- Links from the README and `docs/architecture.md`, the roadmap row and `AGENTS.md`.

## Capabilities

### New Capabilities

- `pipeline-recipes`: what the recipes under `examples/pipelines/` must do.

## Impact

- Files: `examples/pipelines/*`, `docs/pipelines.md`, `docs/architecture.md`, `docs/roadmap.md`, `README.md`, `AGENTS.md`, `test/unit/pipeline-recipes.test.ts`. The examples ship in the npm package (`files` lists `examples`). No source, CLI or runtime change, no new dependency.

## Out of scope

- A deploy step for any host, other CI systems, a stackledger flag or command for CI, and running the recipes on a real GitLab, Jenkins or Azure instance (their syntax is checked by tests that parse it and by the owner's use).

## Implicit requirements

- **Errors and invalid input:** requirement. A finding, a checksum mismatch, a catalogue error or a left-over staging folder fails the run.
- **Limits:** n/a. No new runtime behaviour.
- **Repetition and idempotency:** requirement. Same-day re-runs build the same site; the weekly run moves renewal windows.
- **Concurrency:** n/a. Nothing is deployed, so overlapping runs only produce separate artifacts.
- **Security:** requirement. Pinned versions, gitleaks verified by SHA-256, no secret or credential in a recipe, no deploy, checkout without persisted credentials where the CI offers it, and the docs say the artifact must be published only behind sign-in.
- **Logs and observability:** requirement. The validate step prints the stackledger version it uses.

## Open questions

None.

## Documentation

- `docs/pipelines.md` (new), `docs/architecture.md`, `docs/roadmap.md`, `README.md`, `AGENTS.md`. No ADR: ADR 6 and 13 already hold the access rule. No vault note before the merge.
