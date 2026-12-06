## ADDED Requirements

### Requirement: Map file option
`stackledger skills validate [folder...] [--map <file>] [--json]` SHALL read `<file>` as an extra skills map file (skill-source, "Extra skills map file"), used as received, and check its stops, stations and zones against the set. A `--map` that is not a file SHALL be an error on its path, exit 1, not a usage error.

#### Scenario: Map file of the catalogue
- **WHEN** the command runs with `--map catalogue/stackledger-skills.yaml` whose line stops at `skill:editr`, a skill the folders lack
- **THEN** there is one error naming `editr` on that file and the exit code is 1

#### Scenario: Map option without a value
- **WHEN** the command runs as `stackledger skills validate --map`
- **THEN** the exit code is 2 and stderr names `--map`

#### Scenario: Map path is a folder
- **WHEN** `--map` names a folder
- **THEN** there is one error on it and the exit code is 1

## MODIFIED Requirements

### Requirement: Skills usage errors
When `--help` is among the arguments, the command SHALL print usage on stdout and exit 0. Otherwise `stackledger skills` with no subcommand, an unknown subcommand or an unknown option SHALL print the reason and usage on stderr, nothing on stdout, and exit 2. The global usage SHALL list `stackledger skills validate [folder...] [--map <file>] [--json]`.

#### Scenario: Help wins
- **WHEN** the command runs as `stackledger skills validate --help --fast`
- **THEN** stdout shows usage including the skills command, stderr is empty and the exit code is 0

#### Scenario: No subcommand
- **WHEN** the command runs as `stackledger skills`
- **THEN** the exit code is 2, stdout is empty and stderr says a skills subcommand is required

#### Scenario: Unknown subcommand
- **WHEN** the command runs as `stackledger skills check`
- **THEN** the exit code is 2 and stderr names `check`

#### Scenario: Unknown option
- **WHEN** the command runs as `stackledger skills validate --strict`
- **THEN** the exit code is 2 and stderr names `--strict`
