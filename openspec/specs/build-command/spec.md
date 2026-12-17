# build-command Specification

## Purpose
Defines `stackledger build`, the command that turns a catalogue folder into the `full` and `staff` static sites: its options, the output folder it writes, what else it may write, and what it reports.

## Requirements

### Requirement: Usage errors
When `--help` is among the arguments, the command SHALL print usage on stdout and exit 0. Otherwise a missing folder or `--out`, an unknown option, a `--date` that is not a real `YYYY-MM-DD` date, more than one folder, a catalogue folder that does not exist, is not a folder or cannot be read, or an `--out` that is a file SHALL print the reason and usage on stderr and exit 2, without creating or changing anything.

#### Scenario: Missing out
- **WHEN** the command runs as `stackledger build ./catalogue`
- **THEN** the exit code is 2 and stderr says `--out` is required

#### Scenario: Impossible date
- **WHEN** the command runs with `--date 2027-02-30`
- **THEN** the exit code is 2 and nothing is written

### Requirement: Safe output folder
After resolving symbolic links, the output folder SHALL be refused, with exit 2 and no change, when it is the catalogue folder, inside it, contains it, or is a non-empty folder without the marker `.stackledger-build`: a regular file with fixed content, no date or version. It SHALL also be refused when any entry of the folder, the marker and a `.stackledger-tmp-*` entry included, is a symbolic link, or a `.stackledger-tmp-*` entry is a file.

#### Scenario: Output inside the catalogue
- **WHEN** `--out` is `./catalogue/site`
- **THEN** the exit code is 2 and nothing is written

#### Scenario: Unrelated non-empty folder
- **WHEN** `--out` is a folder holding `notes.txt` and no marker
- **THEN** the exit code is 2 and `notes.txt` is untouched

#### Scenario: Marker that is not a file
- **WHEN** `.stackledger-build` in `--out` is a folder, a symbolic link or has other content
- **THEN** the exit code is 2 and nothing changes

#### Scenario: Linked published entry
- **WHEN** `map` in a marked `--out` is a symbolic link to another folder
- **THEN** the exit code is 2 and the link's target is untouched

### Requirement: Interrupted publication
Publication SHALL create the staging folder's `old/` before its first rename. When a failure before the commit cannot be undone, the command exits 1, keeps the staging folder and says how to restore by hand. A later build SHALL exit 1, naming it and changing nothing, while any staging folder with `old/` exists; staging folders without `old/` are removed, never following links.

#### Scenario: Undo failed
- **WHEN** an undo fails
- **THEN** the exit code is 1, the staging folder is kept and stderr names it and the manual steps in `docs/site.md`

#### Scenario: Next build after a failed undo
- **WHEN** the command runs again while that staging folder exists
- **THEN** the exit code is 1, stderr names the staging folder and nothing changes

#### Scenario: Stale staging before publication
- **WHEN** a staging folder without `old/` was left by a crashed build
- **THEN** the next build removes it and succeeds

### Requirement: Output folder identity
The command SHALL record the output folder's real path and file identity after validation and check them again immediately before creating staging, before every publication or undo rename and before every removal; a mismatch SHALL stop the command with exit 1 and no further change, also after the commit.

#### Scenario: Folder swapped during a build
- **WHEN** the output folder is replaced by a symbolic link to another folder during the build
- **THEN** the exit code is 1 and the other folder is untouched

### Requirement: Atomic replace
The site and the root files SHALL be fully prepared in a staging folder `.stackledger-tmp-*` inside the output folder before anything published changes, then published by renames whose last one is the commit point. A failure before the commit SHALL restore every previous entry byte for byte and exit 1. After the commit, a failure to remove the staging folder is a warning, with exit 0.

#### Scenario: Rebuild
- **WHEN** the command runs twice with the same `--out`
- **THEN** the second build replaces the first and no file of the first remains unless rebuilt

#### Scenario: Failure leaves the old site
- **WHEN** a build fails, at any step before the commit, after an earlier successful build into the same `--out`
- **THEN** the earlier site and root files are unchanged, no `.stackledger-tmp-*` folder remains and the exit code is 1

### Requirement: Publishing the output
The output folder SHALL NOT be served while a build runs. After an exit code 0, only the content of the output folder other than the marker `.stackledger-build` and any `.stackledger-tmp-*` entry SHALL be published; `docs/site.md` SHALL say so, because a staging folder holds the build's working files.

#### Scenario: Documented
- **WHEN** a reader opens `docs/site.md`
- **THEN** it says not to serve the output folder during a build and which entries to publish

### Requirement: Writes
The build reads only the catalogue folder and the skill set's files. The build connects to no host; Astro's Fonts API opens a server during the build, which stackledger binds to loopback (127.0.0.1). It SHALL write only inside the output folder, with Astro's working copy, generated files and every cache (Astro's and Vite's `cacheDir`) under the staging folder, and SHALL NOT write in the catalogue or skills folders, the installed package, the system temporary directory or the user's home folder.

#### Scenario: Sandboxed build
- **WHEN** the command runs with `--skills` under the Node.js permission model with read access to the catalogue folder, the skills folder and the package, write access only to `--out`, and `--allow-addons --allow-child-process --allow-worker`, with `--allow-net` where Node has it and a network trap preloaded that refuses any host other than loopback and reports every server the process opens
- **THEN** the site is built with its Skills pages, no connection to a host other than loopback is attempted, no server listens on an address other than loopback, and child processes, which the model does not restrict, are outside this check

#### Scenario: Font server on loopback
- **WHEN** a build runs
- **THEN** every server the build opens listens on 127.0.0.1 and none remains open after the build

### Requirement: Build report
stderr SHALL show, in order: with a catalogue error or warning, one line with both counts and a hint to run `stackledger validate`; the map's suggestion, unrouted-hop and unused-layout lines as `stackledger map` writes them; the lines of "Skills build report"; one line for the site built with its page count; a last line saying the site shows everything and must be served only behind a sign-in for people who may see it all. A catalogue with errors SHALL still be built, with exit 0.

#### Scenario: One error
- **WHEN** the catalogue has one error
- **THEN** the site is built, the exit code is 0 and stderr says there is 1 error

#### Scenario: Proxy reminder
- **WHEN** a build succeeds
- **THEN** the last stderr line says the site shows everything and must be served only behind an identity-aware proxy for the people allowed to see all of it

### Requirement: Deterministic build
The same catalogue, skill files, `--date` and stackledger version SHALL produce byte-identical files, whatever the order of files and documents in the catalogue folder, the order in which folders list their entries, and where the catalogue and skills folders are on disk, as long as the same documents and items are served.

#### Scenario: Built twice
- **WHEN** the same catalogue is built twice with the same `--date`
- **THEN** every file of both builds is identical

#### Scenario: Skills folder elsewhere
- **WHEN** the same catalogue and skill files are built from two different absolute paths, with the same `--date`
- **THEN** every file of both builds is identical

### Requirement: Build time
The site for a catalogue of 300 items and 20 lines SHALL be built within 90 seconds.

#### Scenario: Large catalogue
- **WHEN** a generated catalogue of 300 items and 20 lines is built
- **THEN** the command finishes within 90 seconds

### Requirement: Skill folders
The skill set SHALL be read as `stackledger skills validate` reads it, from the folders in use: the `--skills` folders, in the order given and used as received, when there is at least one; otherwise, when the Settings in use has no error, its `spec.skills.folders`, each resolved from the catalogue folder; otherwise there is no skill set and no Skills section. Only folders in use are checked.

#### Scenario: Folders from the settings
- **WHEN** the catalogue `cat` has `spec.skills.folders: [../kit]` and the command has no `--skills`
- **THEN** the skill set is read from `cat/../kit` and the site has the Skills pages

#### Scenario: The option replaces the settings
- **WHEN** the catalogue has `spec.skills.folders: [../missing]`, a folder that does not exist, and the command has `--skills team`
- **THEN** the skill set is read from `team` only and the exit code is 0

#### Scenario: Several option folders
- **WHEN** the command has `--skills team --skills vendor`
- **THEN** one skill set is read from both folders, `team` first

#### Scenario: No skill set
- **WHEN** the catalogue has no `spec.skills` and the command has no `--skills`
- **THEN** no skill folder is read and no site has a Skills page

### Requirement: Skills settings with problems
Without `--skills`, when the Settings in use has an error (as catalogue-views defines it) and any parsed document whose `kind` is `Settings`, ignoring case, has a `spec.skills` key, the command SHALL exit 1 before anything is written, naming `stackledger validate`, with nothing published changed and no folder in use. Without such a key there is no skill set; when a file that may hold a Settings could not be parsed, stderr says skill folders could not be read.

#### Scenario: Error elsewhere in the settings
- **WHEN** an earlier build exists in `--out`, the Settings has `spec.skills.folders: [../kit]` and an error in `spec.site.colors`, and the command has no `--skills`
- **THEN** the exit code is 1, stderr names `stackledger validate`, and the earlier build is unchanged

#### Scenario: Error in the skills settings
- **WHEN** the Settings has `spec.skills.folders: [/home/northwind/kit]`, a folder that does not exist, and the command has no `--skills`
- **THEN** the exit code is 1, not 2, and nothing is created

#### Scenario: Broken settings and the option
- **WHEN** the Settings has an invalid `spec.skills` and the command has `--skills team`
- **THEN** the skill set is read from `team`, the settings' folders are not checked, and the exit code is 0

#### Scenario: Unreadable settings file
- **WHEN** `settings.yaml` holds a `Settings` document and a YAML syntax error, and the command has no `--skills`
- **THEN** the site is built without a Skills section, the exit code is 0, and stderr says skill folders could not be read from the settings

#### Scenario: Broken settings without skills
- **WHEN** the Settings has an error in `spec.site.colors` and no `spec.skills`
- **THEN** the site is built without a Skills section and the exit code is 0, as before this change

### Requirement: Skill folder errors
An empty `--skills` value, or a skills folder in use that does not exist, is not a folder or cannot be listed, SHALL be a usage error: exit 2, stderr naming the folder as given or written (and `spec.skills.folders` when it comes from there), nothing created or changed. Every exit-2 check, refused output folders included, comes before any exit-1 check; a skills folder in which nothing is found SHALL exit 1 before anything is written, with nothing published changed.

#### Scenario: Missing skills folder
- **WHEN** the command has `--skills missing` and `missing` does not exist
- **THEN** the exit code is 2, stderr names `missing`, and `--out` is not created

#### Scenario: Missing configured folder
- **WHEN** `spec.skills.folders` is `[../kit]`, that folder does not exist and the command has no `--skills`
- **THEN** the exit code is 2 and stderr names `../kit` and `spec.skills.folders`

#### Scenario: Empty option
- **WHEN** the command has `--skills ""`
- **THEN** the exit code is 2 and nothing is created

#### Scenario: Nothing found does not empty the section
- **WHEN** an earlier build with skills exists in `--out` and the command runs with `--skills docs`, a folder holding no skill and no agent
- **THEN** the exit code is 1, stderr says nothing was found in `docs`, and the earlier build is unchanged

#### Scenario: Skill set with errors
- **WHEN** one skill of the set has no description and the rest are valid
- **THEN** the sites are built without that skill and the exit code is 0

### Requirement: One page per skill item
Two items of one kind whose page file names are equal (a hash collision, or names that are not valid Unicode and encode alike) SHALL stop the command with exit 1 before anything is written, naming both items' source files, with nothing published changed.

#### Scenario: Colliding page names
- **WHEN** two skills give the same page file name and an earlier build exists in `--out`
- **THEN** the exit code is 1, stderr names both `SKILL.md` files, and the earlier build is unchanged

### Requirement: Output folder and the skill set
After resolving symbolic links, the output folder SHALL also be refused, with exit 2 and no change, when it is or contains a skills folder or the real path of any skill folder, agent file or file read of the set (rejected ones, ignore files and the skills map file included), or is inside such a skill folder or a skills folder's top-level `agents/`. Elsewhere inside a skills folder it is allowed, as for `skills map`.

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
- **WHEN** an earlier build exists in `public`, and `skills/writer/rules.md` is a link to `public/notes.md`
- **THEN** the command with `--skills skills --out public` exits 2 and `public/notes.md` is unchanged

#### Scenario: Building inside the skills repository
- **WHEN** the command runs at the top of a repository holding `catalog/` and skills as `stackledger build catalog --skills . --out public`, and `public` does not exist
- **THEN** the site is built into `public` and the exit code is 0

#### Scenario: Output inside a linked skill folder
- **WHEN** `tool/writer` links to `kit/skills/writer`, the command has `--skills tool`, and `--out` is `kit/skills/writer/site`
- **THEN** the exit code is 2 and nothing is written

### Requirement: Skills build report
With a skill set, the report SHALL hold, in order: `Skills: <n> skills, <n> playbooks, <n> agents, <n> rules`; with any error or warning in the set, a line with both counts and a hint to run `stackledger skills validate`; then the skills map's suggested positions and unrouted hops as for the software map, naming the skills map and each station by its map-file key `<kind>:<name>`, control characters removed as `skills validate` does. A set with errors SHALL still be built.

#### Scenario: Counts line
- **WHEN** the set has 3 skills, 1 playbook, 2 agents and 10 rules and no problem
- **THEN** stderr holds the line `Skills: 3 skills, 1 playbook, 2 agents, 10 rules` and no skills problem line

#### Scenario: Skills problems
- **WHEN** the set has one error and two warnings
- **THEN** stderr says the skill set has 1 error and 2 warnings and names `stackledger skills validate`

#### Scenario: Suggested skill position
- **WHEN** `skill:writer` is a stop of a skill line and has no position
- **THEN** stderr gives a suggested position for `skill:writer` under a line naming the skills map's `MapLayout`

#### Scenario: Suggested position of a name that is not a file name
- **WHEN** the unplaced stop is the skill `Writer`
- **THEN** the suggestion line names `skill:Writer`, the key to paste into `stackledger-skills.yaml`

#### Scenario: Control character in a suggested name
- **WHEN** the unplaced skill's name holds U+001B
- **THEN** no stderr line holds U+001B

### Requirement: Build time with skills
The site for a catalogue of 300 items and 20 lines, with a skill set of 200 skills, 20 playbooks, 10 agents, 2,000 rules and 10 skill lines, SHALL be built within 150 seconds.

#### Scenario: Large catalogue and skill set
- **WHEN** a generated catalogue of 300 items and 20 lines is built with a generated skill set of that size
- **THEN** the command finishes within 150 seconds

### Requirement: Build command
`stackledger build <folder> --out <dir> [--date YYYY-MM-DD] [--skills <folder>]...` SHALL build one site at the root of `<dir>`, with `index.html`, `_headers`, `robots.txt`, `_redirects` and the marker `.stackledger-build`, write no `full/` or `staff/` folder, and exit 0. `--date` sets the map date and the report date (default: the machine's local date, captured once); a date whose 90-day report window ends after `9999-12-30` is a usage error. A missing `<dir>` is created.

#### Scenario: One site at the root
- **WHEN** the command runs as `stackledger build ./catalogue --out ./public`
- **THEN** `./public/index.html`, `./public/map/index.html`, `./public/reports/index.html` and `./public/renewals.ics` exist, `./public/full` and `./public/staff` do not, and the exit code is 0

#### Scenario: One site with skills
- **WHEN** the command runs as `stackledger build ./catalogue --out ./public --skills ./skills`
- **THEN** `./public/skills/index.html` exists and the exit code is 0

#### Scenario: The staff view is not built
- **WHEN** the catalogue's Settings have `spec.views.staff.hide: [vendor]` and `spec.sites: [full, staff]`
- **THEN** the site is the same as without those two settings, the licences show every field including the vendor, and no `staff` folder exists

### Requirement: Replace the whole folder
Every entry of a marked output folder other than the marker and the staging folders belongs to the build: publication SHALL move it into the staging folder's `old/` and move the new build's entries into place, so nothing of an earlier build remains, the `full/` and `staff/` folders of a two-site build included.

#### Scenario: A two-site build is replaced
- **WHEN** `--out` holds a marked build of an earlier version with `full/`, `staff/`, `_redirects` and the marker, and the command runs
- **THEN** the exit code is 0, `full` and `staff` are gone and the folder equals a build into an empty folder

#### Scenario: A failed replacement keeps the two-site build
- **WHEN** the same build fails at any rename before the commit
- **THEN** the exit code is 1 and the two-site build, `full/` and `staff/` included, is unchanged byte for byte

### Requirement: Old addresses redirect
`_redirects` SHALL hold exactly the lines `/full / 301` and `/full/* /:splat 301`, each followed by a newline (the Cloudflare Pages and Netlify format), so a link to the former `/full/` site, `renewals.ics` included, reaches the same path at the root. It SHALL hold no rule for `/` or `/staff/`: the former staff site has no destination.

#### Scenario: Redirect file
- **WHEN** a build succeeds
- **THEN** `_redirects` in the output folder holds exactly `/full / 301`, a newline, `/full/* /:splat 301` and a newline

#### Scenario: No rule for the staff site
- **WHEN** `_redirects` is read
- **THEN** no line starts with `/staff` and none starts with `/ `

### Requirement: Plugin agents folders in the output check
The output folder SHALL also be refused, with exit 2 and no change, when it is or is inside the folder an agent file was read from (the folder it was found in, not that of a link's target), a plugin's `agents/` included.

#### Scenario: Output in a plugin's agents folder
- **WHEN** `--skills` is a marketplace root and `--out` is `./plugins/review/agents/site`, where `plugins/review/agents/reviewer.md` was read
- **THEN** the exit code is 2 and nothing is written

### Requirement: Skills map file in the catalogue
When a skill set is read and the Settings in use has no error and has `spec.skills.map`, the command SHALL read that file, resolved from the catalogue folder, as an extra skills map file (skill-source, "Extra skills map file"), also when the folders come from `--skills`. Without a skill set the setting has no effect. The file SHALL never be read as catalogue documents, and the report SHALL count its problems with the skill set's.

#### Scenario: Journeys in the catalogue
- **WHEN** the catalogue holds `journeys/stackledger-skills.yaml` with the line `ship`, `spec.skills.map` names it, and `spec.skills.folders` names a marketplace
- **THEN** `/skill-map/` draws the line `ship` and the software map has no line `ship`

#### Scenario: Missing map file
- **WHEN** `spec.skills.map` names a file that does not exist
- **THEN** the build finishes with exit code 0, the report counts one skill set error, and the skills map has no line from that file

#### Scenario: Map setting without folders
- **WHEN** `spec.skills.map` is set, there is no `spec.skills.folders` and no `--skills`
- **THEN** there is no Skills section and the exit code is 0

### Requirement: Declared journeys in the build report
For each journey name that a component declares in `stackledger/journeys` and that matches no journey the skills map draws, the report SHALL hold one line naming the component and the name, control characters removed. These lines come after the skills lines of the report.

#### Scenario: Unknown journey
- **WHEN** `editor` declares `change, ghost`, the set draws `change` and no `ghost`
- **THEN** stderr holds a line naming `editor` and `ghost`, and none for `change`

#### Scenario: Journey declared but not drawn
- **WHEN** `editor` declares `short`, and the journey `short` has one resolved stop in the set
- **THEN** stderr names `editor` and `short`

#### Scenario: Nothing declared
- **WHEN** no component declares journeys
- **THEN** stderr holds none of these lines

#### Scenario: Control character in a name
- **WHEN** a declared name holds U+001B
- **THEN** no stderr line holds U+001B

### Requirement: Declared journeys without a skill set
When the build has no skill set and at least one component declares journeys, the report SHALL hold one line giving how many components declare journeys that nothing reads. This line and the ones for unknown names are notes: they never change the exit code and never stop the build.

#### Scenario: No skill set
- **WHEN** the build has no skill set and two components declare journeys
- **THEN** stderr says that 2 components declare journeys and no skills are read

### Requirement: Declared software in the build report
For each name a skill or playbook declares in `stackledger-software` that matches no component page, the report SHALL hold one line naming the item and the name, control characters removed. These lines are notes: they never change the exit code or stop the build.

#### Scenario: Missing component
- **WHEN** the skill `writer` declares `ghost` and the catalogue has no such component
- **THEN** stderr holds a line naming `writer` and `ghost`, and the exit code is 0

#### Scenario: Everything matches
- **WHEN** every declared name is a component
- **THEN** stderr holds none of these lines

### Requirement: Named maps build report
For each named map, the report SHALL name the stops that are not drawn (`Map <name>: <reference> is not drawn: <reason>`, the reason being that the skill is not in the set or that no skill set is read), and the suggested positions of its stations under a line naming the map. Control characters SHALL be removed from every name. A named map is built whatever the problems.

#### Scenario: Skill not in the set
- **WHEN** map `family` has the stop `skill:ghost` and the set has no such item
- **THEN** stderr has `Map family: skill:ghost is not drawn: not in the skill set`

#### Scenario: No skill set
- **WHEN** map `family` has a skill stop and the build has no skill folders
- **THEN** stderr has one line for that stop saying no skill set is read

#### Scenario: Suggested position
- **WHEN** a stop of map `family` has no position
- **THEN** stderr gives its suggested position under a line naming the `MapLayout` `family`

#### Scenario: Control character
- **WHEN** a skill name holds U+001B
- **THEN** no stderr line holds U+001B

#### Scenario: No named map
- **WHEN** the catalogue has none
- **THEN** the report has no line about maps

### Requirement: Processes build report
For each valid process whose flow signwright refuses, the report SHALL write `Process <name>: drawn as a list: <signwright's first problem>`, after the lines of "Named maps build report" and before the line of the site built, with control characters removed. The build goes on.

#### Scenario: Step name too long for its node
- **WHEN** a step name is a single word of 40 characters, which does not fit the standing drawing
- **THEN** stderr has one line starting `Process deliver-change: drawn as a list: ` and the exit code is 0

#### Scenario: Every process drawn
- **WHEN** every process fits
- **THEN** stderr has no line starting `Process `
