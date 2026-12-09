## MODIFIED Requirements

### Requirement: Skills text output
By default each problem SHALL be one line on stdout, `<path>:<line>:<column> <error|warning> <field> <message>`, with control characters removed as in `stackledger validate`; a problem that breaks a rule of the skill standard SHALL end with a space and the rule's ID in brackets (` [FM-3]`). A last line SHALL give the counts `skills`, `playbooks`, `agents`, `rules`, `ignored`, `errors` and `warnings`, where the first four count what joined the set and `ignored` counts the entries skipped by ignore files.

#### Scenario: Problem line
- **WHEN** `repo/skills/writer/SKILL.md` has a description of 1025 code points at line 3, column 14
- **THEN** stdout starts with the line `repo/skills/writer/SKILL.md:3:14 warning description ` followed by the message and ` [DESC-1]`

#### Scenario: Problem that breaks no rule
- **WHEN** a symbolic link in the set leads to a folder without `SKILL.md`
- **THEN** its warning line ends with the message, with no brackets

#### Scenario: Control characters in a file name
- **WHEN** a skill folder's name holds ESC and U+009B and its skill has a problem
- **THEN** no text output line holds either character, and the JSON output writes U+009B as `\u009b`

#### Scenario: Clean set
- **WHEN** a set has 3 skills, 1 playbook, 2 agents, 10 rules, nothing ignored and no problem
- **THEN** stdout is exactly `skills: 3, playbooks: 1, agents: 2, rules: 10, ignored: 0, errors: 0, warnings: 0` and a newline

### Requirement: Skills JSON output
With `--json`, stdout SHALL be one JSON object and a newline with, in this order: `problems` (objects with `path`, `line`, `column`, `severity`, `field` and `message`, and `rule` when the problem breaks a rule of the skill standard), `ignored` (the sorted paths of the entries skipped by ignore files), `summary` (the counts in the text output's order, `ignored` after `rules`) and `standard` (the version of the skill standard the command checks, a string). U+007F to U+009F SHALL be written as `\u` escapes as in `stackledger validate`.

#### Scenario: JSON with one error
- **WHEN** the set has one error and `--json` is given
- **THEN** stdout parses as JSON with one problem, `summary.errors` is 1 and the exit code is 1

#### Scenario: JSON ignored list
- **WHEN** the ignore file of `repo` skips `fixtures/` and `templates/`, and `--json` is given
- **THEN** `ignored` is `["repo/fixtures", "repo/templates"]` and `summary.ignored` is 2

#### Scenario: Rule and standard version
- **WHEN** a playbook names a skill that is not in the set and `--json` is given
- **THEN** its problem has `rule` `REL-2` and the object ends with `standard` set to the pinned version

## ADDED Requirements

### Requirement: Skill standard rule IDs
Every problem that breaks a rule of the skill standard SHALL name that rule, and only rules of the pinned version SHALL be named. The rules named SHALL be exactly those the pinned version of the standard marks as checked by stackledger, plus the relation rules (`REL-1` to `REL-7`) that it marks as checked on the legacy `stackledger-*` keys. `--help` SHALL name the pinned version.

#### Scenario: Marks match the code
- **WHEN** the copy of the standard's `SPEC.md` kept for the tests is read
- **THEN** its `Version:` equals the pinned version, and the rules it marks as checked equal the rules the code can name

#### Scenario: Each checked rule is reported
- **WHEN** a set breaks one rule the standard marks as checked, for each such rule
- **THEN** a problem of the output has that rule's ID

#### Scenario: Help names the standard
- **WHEN** `stackledger --help` is run
- **THEN** its output names `skill-standard` and the pinned version
