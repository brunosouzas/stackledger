## Why

This is the last part of phase 6 of SW-445. The studio contract of SW-445 says each division is also a grid of modules. Products and Processes are grids already. Software and Skills open straight onto a map, so a reader must go to the home for questions such as who pays for what, or what would hurt most to remove.

## What changes

- **Two new grid pages.**
  - `/overview/software/` and, with a skill set, `/overview/skills/`.
  - They are laid out as `/products/` is.
  - The Software and Skills tabs open them, and every current URL stays.
  - They live under `/overview/`, not `/software/overview/`, so a component or skill named `overview` keeps its page. Bruno accepted that choice ("ok, pode ser /overview/").
- **Sub-navigation.** Each division keeps its sub-navigation and gains a first entry, Overview.
- **Software modules.** Each module avoids what the home already shows:
  - "Who owns the cost?": recurring cost by owner and by zone, per currency, never converted;
  - "What would hurt most to remove?": the 5 components with the most dependants;
  - "What is missing from the licences?": every incomplete licence with its unknown fields. The home's attention module caps them at 8 and names no field;
  - "Which journeys and maps are there?".
- **Skills modules:**
  - "Where do the skills come from?": the marketplaces, with the product that ships each;
  - "What software do the skills need?";
  - "Which skill journeys are there?";
  - "Which skills do the processes use?".

## Out of scope

- Moving Reports or Licences out of the Software menu, and a single `/maps/` index (ideas from the advisory file, not adopted).
- Changing the home's modules.
- Usage data (which skills are really run) and drift on the site.

## Implicit requirements

- **Errors and invalid input:** requirements. A module with nothing to show is not drawn. A page with no module says `Nothing to show yet`.
- **Limits:** requirements. Lists show at most 5 entries, then `<n> more`, as the home does. The cost groups, the missing fields and the marketplaces are not capped.
- **Repetition and idempotency:** n/a. The build is a pure function of its inputs.
- **Concurrency:** n/a. There is one build process.
- **Security:** n/a. There is no new catalogue value in a URL and no raw insertion. The text is escaped by the templates as on every page, and the URL scan is unchanged.
- **Logs and observability:** n/a. No build-report line is added.

## Documentation

- `docs/site.md` (the tab targets and the menus), `docs/skills.md` ("What the site shows"), `docs/architecture.md`, `docs/roadmap.md` (row 14 Delivered), `README.md`, `AGENTS.md`.
- `docs/images`: the screenshots, retaken.
- The vault, after merge: `10-personal/projects/stackledger/_index.md`.
