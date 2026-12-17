# Architecture

stackledger is one npm package: a command line, a map engine, a static site generator and an MCP server. It reads folders it is given and writes only where it is told to.

Where each piece runs when a catalogue is published is drawn in [how it works](how-it-works.md). Each command has its own page: [catalogue format](catalogue-format.md), [map](map.md), [site](site.md), [use it locally](local.md), [reports](reports.md), [discovery](discovery.md), [MCP](mcp.md), [skills](skills.md), [hosting](hosting.md), [pipeline recipes](pipelines.md) and [releases](release.md).

## Context

```mermaid
flowchart LR
  catalogue["Catalogue folder<br/>YAML"]
  skills["Skill folders<br/>SKILL.md, agents, rules"]
  machine["A Mac"]
  tool["stackledger"]
  site["One static site<br/>at the root"]
  files["SVG map, reports,<br/>calendar file"]
  pages["Markdown pages<br/>with Mermaid"]
  agent["AI agent<br/>(MCP client)"]
  snapshot["Snapshot file<br/>on that Mac"]
  ds["@brunosouzas/signwright"]

  catalogue --> tool
  skills --> tool
  machine -->|discover, read only| tool
  tool --> snapshot
  snapshot -->|drift| tool
  tool --> site
  tool --> files
  tool -->|skills map| pages
  agent <-->|mcp over stdio| tool
  ds --> tool
```

Three properties shape the design:

- The code and the data live apart. A site is built from a repository or folder and never reads it afterwards.
- Publishing needs only what a pipeline can see. Reading a machine happens on that machine: `discover` writes a snapshot there, which `drift` compares with a catalogue.
- Skills are read where they are. Only what a folder cannot say, the skills map, is written by hand.

## Main flow: build the site

```mermaid
sequenceDiagram
  actor U as Person or pipeline
  participant C as site/command.ts
  participant L as source.ts and validate.ts
  participant S as skills reader
  participant B as site/build.ts
  participant A as Astro
  participant O as Output folder
  U->>C: stackledger build folder --out dir
  C->>L: load and validate the catalogue
  C->>S: read the skill set, when one is given
  C->>O: check the folder, create a staging folder
  C->>B: prepare the build
  B->>A: build the site from the full view
  B->>B: make its URLs relative (404.html keeps root-absolute ones) and scan it
  C->>O: publish by renames
  C-->>U: build report on stderr
```

Every refusal of the options, the inputs or the output folder happens before anything is written. Publication is described in [site](site.md).

## Local flow: installed software against the catalogue

```mermaid
sequenceDiagram
  actor U as Person
  participant D as discover
  participant F as Snapshot file
  participant R as drift
  participant C as Catalogue folder
  U->>D: stackledger discover
  D->>D: read each source, programs in the sandbox
  D->>F: write the snapshot
  U->>R: stackledger drift folder
  R->>F: read
  R->>C: read the stackledger/source annotations
  R-->>U: differences, and draft files with --scaffold
```

The tool never edits the catalogue. Details and limits: [discovery](discovery.md).

## Module map

Kept by hand: update it in the pull request that adds, moves or removes a module.

| Path | Responsibility |
|---|---|
| `src/cli.ts` | Command dispatch and exit codes |
| `src/source.ts`, `schema.ts`, `validate.ts`, `secrets.ts`, `identity.ts` | Read the catalogue, check shapes and references, refuse secrets |
| `src/views.ts` | `full` and the deprecated `staff` view, rebuilt from allow-lists; the build uses `full` only |
| `src/graph.ts`, `reports.ts`, `money.ts`, `ics.ts`, `report-*.ts` | Relations, impact, licence report and calendar |
| `src/map/` | Positions, routing, labels, zones, themes, SVG and the other diagrams; `named.ts` builds the model of a named map (stations of software and skills); `backdrops/` is generated |
| `src/site/` | Site data, build, output scan and publication; `project-journeys.ts` joins the catalogue's declared journeys with the skills data (per-project view, followers, report notes); `named-maps.ts` builds the page data and report lines of the named maps from the catalogue and the skill set; `software-links.ts` links skills and the software they declare, both ways, with the affected skills of each component and licence; `products.ts` joins the valid systems and domains with their parts, marketplace plugins and family map into the Products data, the product of each component and the `Shipped by` of skill pages, and lists the shown item links the build's URL scan allows per page (`relative.ts`); `processes.ts` joins the valid processes with their followers, gates, the software and skills they use and the coverage, draws each path as a flow (wide and standing, light and dark) with signwright and falls back to a list with a report line; `overview.ts` prepares the modules of `/overview/software/` and `/overview/skills/` from what the build has already joined (report, removal impact, journeys, named maps, skills data, processes) and places them as `/products/` is; `home.ts` computes the home's modules (attention, cost, renewals, counts, products, processes), their state badges and their place in the grid at 4, 2 and 1 columns ([ADR 14](adr/0014-the-site-is-a-workbench.md)) |
| `src/product.ts`, `src/links.ts` | The product annotations (`stackledger/channel`, `spdx`, `marketplace`, `map`), the reference forms of `spec.system` and `spec.domain`, and the reader of `metadata.links`: one reading for `validate` and the site |
| `src/process.ts`, `src/discovery/annotations.ts` | The limits and enums of the `Process` kind ([ADR 15](adr/0015-processes-are-structure.md)) and the reader of the `stackledger/processes` annotation, shared by `validate` and the site |
| `src/site/preview.ts`, `preview-command.ts` | `stackledger preview`: the loopback-only server of a built site (headers and redirects of the build, no listing, no dot names) and its command |
| `site/` | Astro project shipped in the package; its pages read the site data only |
| `src/mcp.ts` | Read-only MCP server |
| `src/discovery/`, `discover-command.ts`, `drift*.ts`, `scaffold.ts` | Read the Mac, write the snapshot, compare, draft entries |
| `src/skills/` | Read and check a skill set (`marketplace.ts` reads a plugin marketplace's manifest, `resolve.ts` resolves plain and `plugin:name` names, `refs.ts` parses and resolves the skill references of a catalogue's named maps, `software.ts` checks the declared software against a catalogue's components, `standard.ts` pins the version of the skill standard and names the rule each problem breaks, `lines.ts` reads the map files of journeys and resolves zones: marketplaces, `loose` and playbooks; `placement.ts` gives a large map's unplaced stations target cells by zone; `plugins-installed.ts`, `plugins-drift.ts` and `drift-command.ts` compare the Claude Code plugins installed on this machine with the marketplace clones, files only), its map files, Mermaid pages and the skills metro model |
| `src/errors.ts`, `control.ts`, `stdout.ts` | Shared output handling |
| `src/index.ts` | Library entry |
| `scripts/` | Release steps, backdrop data, the repository art, the README screenshots (`screenshots.mjs`) and the demo deploy's locked wrangler (`demo-deploy/`) |
| `skills/` | The agent skills shipped with the package and, and, through the link `plugins/stackledger/skills`, the skills of the `stackledger` plugin of the Claude Code marketplace in `.claude-plugin/` (the marketplace and the plugin are not shipped in the package) |
| `examples/` | Fictitious catalogues (`demo/` is the public demo's), machine snapshot, skill sets and hosting templates |

The catalogue code does not import `src/skills/`, except `src/skills/refs.ts` (types and name resolution, no I/O), which `validate.ts` uses to check the skill stops of named maps; the site and the map's relation diagrams import it freely.

## Decisions

Status is in the [ADR index](adr/README.md).

- [ADR 1](adr/0001-record-architecture-decisions.md): project-wide decisions are ADRs.
- [ADR 2](adr/0002-catalogue-in-backstage-format-in-its-own-repository.md): the catalogue uses the Backstage format and lives in its own repository.
- [ADR 3](adr/0003-lines-are-journeys.md): a map line is a journey, a category is a zone.
- [ADR 4](adr/0004-own-map-engine-with-stored-positions.md): the project's own map engine, with positions stored as data.
- [ADR 5](adr/0005-static-site-no-server.md): the website is static.
- [ADR 6](adr/0006-authentication-at-an-identity-aware-proxy.md): sign-in happens at an identity-aware proxy.
- [ADR 7](adr/0007-two-views-built-as-separate-sites.md): two views, built as separate sites (superseded by ADR 13 for the site; the `staff` view stays in the code, deprecated).
- [ADR 8](adr/0008-read-only-mcp-early-no-ai-in-the-core.md): a read-only MCP server and no AI model in the core.
- [ADR 9](adr/0009-typescript-end-to-end.md): TypeScript end to end.
- [ADR 10](adr/0010-agent-skills-are-a-second-ledger-read-from-their-folders.md): agent skills are a second ledger in the same tool.
- [ADR 11](adr/0011-skills-are-read-from-plugin-marketplaces.md): plugin marketplaces are read (`skills-marketplaces`), and the skills map's lines are journeys with marketplaces as zones (`skill-journeys`); projects declare the journeys they follow with `stackledger/journeys` (`project-journeys`, `src/site/project-journeys.ts`). [ADR 12](adr/0012-several-named-maps-and-stations-of-any-kind.md): several named maps, a `MapLayout` with `spec.lines`, whose stations may be skills (`named-maps`, `src/map/named.ts`, `src/site/named-maps.ts`, `examples/northwind-family/`).
- [ADR 13](adr/0013-one-private-site-at-the-root.md): one private site at the root, built (the `staff` view stays in the code, deprecated).
