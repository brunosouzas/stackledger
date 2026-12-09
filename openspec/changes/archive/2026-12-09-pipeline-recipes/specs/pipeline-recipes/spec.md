# pipeline-recipes Specification

## Purpose
Defines the worked pipeline examples for GitLab CI, Jenkins and Azure Pipelines that check and build a catalogue repository, and what they must never do.

## ADDED Requirements

### Requirement: Recipes
`examples/pipelines/` SHALL hold `gitlab-ci.yml`, `Jenkinsfile` and `azure-pipelines.yml`, and `docs/pipelines.md` SHALL describe the three steps and link each file.

#### Scenario: Files and links
- **WHEN** the folder is listed and the page read
- **THEN** the three files and a README exist, and the page links each of them

### Requirement: The three steps in order
Each recipe SHALL run, in this order, a gitleaks scan of the repository and its history, `stackledger validate catalog`, and `stackledger build catalog` with `--date` set to the UTC date of the run.

#### Scenario: Order and date
- **WHEN** a recipe is read
- **THEN** gitleaks comes before validate, validate before build, and build passes `--date` with `date -u +%F`

#### Scenario: Full history
- **WHEN** a recipe is read
- **THEN** it asks for the full history (`GIT_DEPTH: "0"`, `fetchDepth: 0`, or the Jenkinsfile's note on a non-shallow checkout)

### Requirement: Pinned and verified
Each recipe SHALL run stackledger as `npx --yes "$STACKLEDGER"`, with one exact version set once, and SHALL check the SHA-256 of the gitleaks archive before running it.

#### Scenario: Exact versions
- **WHEN** a recipe is read
- **THEN** `STACKLEDGER` is `@brunosouzas/stackledger@x.y.z`, `GITLEAKS_SHA256` is 64 hex digits, and `sha256sum -c` comes before the gitleaks run

#### Scenario: Pins agree
- **WHEN** the three recipes are compared
- **THEN** they pin the same stackledger and gitleaks versions and checksum

### Requirement: Build only
A recipe SHALL keep the site as the run's artifact without its `.stackledger-build` marker, SHALL fail when the build folder holds a `.stackledger-tmp-*` folder, and SHALL NOT deploy, hold a credential or name a secret.

#### Scenario: Artifact
- **WHEN** a recipe is read
- **THEN** it removes `.stackledger-build`, checks for `.stackledger-tmp-*` before keeping the site, and keeps the site as an artifact

#### Scenario: No deploy, no secret
- **WHEN** a recipe is read
- **THEN** it contains none of `wrangler`, `CLOUDFLARE`, `token`, `password` or `secret` (case aside; the words "secrets" and `persistCredentials` are allowed)

### Requirement: Re-run in the same workspace
A recipe SHALL build into a folder that keeps its `.stackledger-build` marker and keep the artifact as a copy without it, so a second run in the same workspace is not refused.

#### Scenario: Marker removed from a copy
- **WHEN** a recipe is read
- **THEN** it copies the build folder to a fresh `site` and removes the marker only there, never in the build folder

### Requirement: Parseable syntax
The YAML recipes SHALL parse, and the Jenkinsfile's braces and quotes SHALL balance.

#### Scenario: Parse
- **WHEN** the two YAML files are parsed and the Jenkinsfile's braces counted
- **THEN** parsing succeeds, each YAML has the expected top-level keys and the braces balance
