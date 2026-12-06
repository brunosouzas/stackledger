## MODIFIED Requirements

### Requirement: Output folder and the skill set
After resolving symbolic links, the output folder SHALL also be refused, with exit 2 and no change, when it is or contains a skills folder or the real path of any skill folder, agent file or file read of the set (rejected ones, ignore files and the skills map file included), or is inside such a skill folder or the folder an agent file was read from (a skills folder's top-level `agents/`, or a plugin's); a marketplace manifest counts among the files read. Elsewhere inside a skills folder it is allowed, as for `skills map`.

#### Scenario: Output inside a skill folder
- **WHEN** `--out` is `./skills/writer/site`, `./skills/writer/SKILL.md` exists and the command has `--skills ./skills`
- **THEN** the exit code is 2 and nothing is written

#### Scenario: Output in the agents folder
- **WHEN** `--out` is `./skills/agents/site` and the command has `--skills ./skills`
- **THEN** the exit code is 2 and nothing is written

#### Scenario: Output contains the skills folder
- **WHEN** `--out` is `./public`, an empty folder, and the command has `--skills ./public/skills`, a folder holding skills
- **THEN** the exit code is 2 and nothing is written

#### Scenario: Output holds a linked input
- **WHEN** an earlier build exists in `public`, and `skills/writer/rules.md` is a link to `public/full/notes.md`
- **THEN** the command with `--skills skills --out public` exits 2 and `public/full/notes.md` is unchanged

#### Scenario: Building inside the skills repository
- **WHEN** the command runs at the top of a repository holding `catalog/` and skills as `stackledger build catalog --skills . --out public`, and `public` does not exist
- **THEN** both sites are built into `public` and the exit code is 0

#### Scenario: Output inside a linked skill folder
- **WHEN** `tool/writer` links to `kit/skills/writer`, the command has `--skills tool`, and `--out` is `kit/skills/writer/site`
- **THEN** the exit code is 2 and nothing is written

#### Scenario: Output in a plugin's agents folder
- **WHEN** `--skills` is a marketplace root and `--out` is `./plugins/review/agents/site`, where `plugins/review/agents/reviewer.md` was read
- **THEN** the exit code is 2 and nothing is written
