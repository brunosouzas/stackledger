# Catalogue format

A catalogue is a local folder of `.yaml` and `.yml` files, searched recursively. Keep real inventory in a separate, private repository: it can reveal your attack surface. The examples here describe the fictitious Northwind Studio.

## Validate a folder

Requires Node.js 22 or later. From this checkout:

```sh
npm ci
npm run build
npm test
node dist/cli.js validate test/fixtures/demo
node dist/cli.js validate /path/to/catalogue --json
```

To let an AI agent query the catalogue, see the [MCP server](mcp.md).

The npm executable is `stackledger validate [folder] [--skills <folder>]... [--json]`; the folder defaults to the current directory. `--help` anywhere prints usage and succeeds, even with otherwise invalid arguments.

Validation reads only: no writes, network requests or telemetry. Exit codes are **0** for no errors (warnings allowed), **1** for catalogue errors, and **2** for usage errors or an absent, unreadable or non-directory root. Exit 2 leaves stdout empty and reports the reason and usage on stderr.

Text problems are `<path>:<line>:<column> <error|warning> <field> <message>`, followed by `files`, `documents`, `ignored`, `errors` and `warnings` counts. Paths are relative with `/` separators. JSON output is one object with `problems` and `summary`, containing the same fields and counts; a skill-software warning (`--skills`) also ends with its skill-standard rule, ` [REL-6]`, in text and has `rule` in JSON. Problems sort by Unicode code-point path, line, column, field, severity (error first), then message.

Positions are one-based. Values point at their value; secret keys, unknown fields and station references point at the key. Missing fields point at the document mapping's start; unread files point at 1:1. Field paths join keys with dots and list indexes with `[n]`. Keys outside ASCII letters, digits, `-` and `_` use a bracketed JSON string, for example `metadata.labels["stackledger/zone"]`. Inside the brackets, characters U+0000 to U+001F and U+007F to U+009F are always written as `\u` escapes, in text and JSON output, so a hostile annotation key can neither break a line nor send a terminal escape. Whole-file/document problems use `-` in text and `null` in JSON.

## Files and document order

- Folders whose name starts with `.` (`.git`, `.github`, `.vscode`…) and `node_modules` folders are skipped, as are non-YAML files. The folder you pass is read whatever its name, and a YAML file whose own name starts with `.` is read. Up to 0.3.0 the only hidden folder skipped was `.git`, so a catalogue kept at the top of a repository read `.github/workflows/*.yml` and reported `kind is required`; from 0.4.0, every hidden folder is skipped.
- A file named exactly `stackledger-skills.yaml` is never read: it is a [skills map file](skills.md#the-skills-map-file), so a skills repository can hold the catalogue. Since 0.3.0; a catalogue that used this name for its own documents must rename the file.
- Every symbolic link gets a warning and is never followed, including broken links and links inside the folder.
- Files exceeding 1 MiB get an error without being read. Unreadable files or subfolders get errors; other files still run.
- Use `---` between documents. Empty/comment-only documents, including a trailing separator, are skipped silently.
- A syntax error or duplicate YAML key invalidates the entire file; none of its documents is checked. Non-mapping documents get errors.
- Documents sort by relative file path (Unicode code points), then position in the file. Mapping/list entries retain their source order.
- `files` counts regular YAML files found, even unread/oversized ones. `ignored` counts ignored kinds and non-licence resources. `documents` counts other documents read; skipped empties count nowhere.

## Identity and Backstage compatibility

Every checked document has `apiVersion`, `kind`, and `metadata.name`. A name is 1–63 ASCII letters/digits, dots, underscores or hyphens, with an alphanumeric first and last character. Names are unique within a kind ignoring case. Later duplicates get an error naming the earlier file; only the earlier identity is used by cross-document rules.

| Kind (case-sensitive) | Required apiVersion | Meaning |
| --- | --- | --- |
| `Component` | `backstage.io/v1alpha1` | Software item |
| `Resource` | `backstage.io/v1alpha1` | Licence when `spec.type` is exactly `licence` |
| `System` | `backstage.io/v1alpha1` | A product ([Products and families](#products-and-families)) |
| `Domain` | `backstage.io/v1alpha1` | A family of products |
| `Process` | `stackledger/v1alpha1` | How the team works, as flat steps ([Processes](#processes)) |
| `Line` | `stackledger/v1alpha1` | Ordered journey through components |
| `MapLayout` | `stackledger/v1alpha1` | Station positions and zones |
| `Settings` | `stackledger/v1alpha1` | The site's title, home page, colours and map backdrop, and the skills folders (the hidden-field list of the deprecated staff view too) |

Any other pair is an error, except `API`, `Group`, `User`, `Location` and `Template`: these are counted as ignored regardless of apiVersion, without checking names, fields or secrets. The one use of them is the [site](site.md#pages): it shows an owner such as `group:northwind` by the title of the `Group` or `User` document of that name, when that document has apiVersion `backstage.io/v1alpha1`, a valid name and nothing the secret scan rejects.

A Resource requires a non-empty string `spec.type`. Other types such as `database` are ignored after identity, but remain reference targets. `license` and non-exact case variants of `licence` also warn that they are not read as licences.

`System` and `Domain` were ignored kinds before the Products section. They are read now, so a `System` or `Domain` that lacks the `spec.owner` Backstage itself requires, or holds a secret-like key, makes `stackledger validate` fail where it used to count as ignored. Add the owner (or remove the secret) before you upgrade a pipeline that runs `validate`; see [Upgrading](#upgrading-from-ignored-systems-and-domains).

`metadata.namespace` is optional. Any value other than exactly `default` warns and is treated as `default`.

For each document, checks run in order: kind present; ignored kind (stop); supported pair; name; non-licence Resource (stop); kind fields; secret scan. An error stops the remaining stages. Cross-document checks run last on documents that passed identity, excluding later duplicates.

**Backstage location rules:** when Backstage reads the same folder, configure its location rules to allow only `Component` and `Resource`, or keep `Line`, `MapLayout` and `Settings` in a subfolder Backstage does not read. Their stackledger apiVersion is not a native Backstage kind.

## Components

| Field | Rule |
| --- | --- |
| `metadata.name` | Required identity name as above |
| `metadata.namespace` | Optional; non-default warns |
| `metadata.title`, `metadata.description` | Optional non-empty strings |
| `metadata.labels`, `metadata.annotations` | Optional mappings of string keys to string values |
| `metadata.tags` | Optional list of strings |
| `spec.type`, `spec.lifecycle`, `spec.owner` | Required non-empty strings; free text, e.g. `tool`, `active`, `user:alex` |
| `spec.dependsOn` | Optional list of entity references |
| `spec.system` | Optional reference to the product the component is a part of (`<name>`, `System:<name>` or `System:default/<name>`); one that matches no valid `System` warns and the component belongs to no product |
| `metadata.links` | Optional list of links ([Entity links](#entity-links)) |
| `metadata.labels["stackledger/zone"]` | Optional zone membership; must match a declared zone ignoring case |

Unlisted Component fields are accepted and ignored (for example `spec.providesApis` and other Backstage relations). They still participate in the secret scan.

A reference is `kind:name` or `kind:namespace/name`. Kinds and target names match ignoring case. Omitting the kind is an error. In `dependsOn`, component/resource targets must exist and have passed identity, including ignored non-licence resources. Other kinds and non-default namespaces warn that the reference is not checked. Only `default` is supported in stops and station keys; other namespaces there are errors.

## Discovery annotations

`stackledger drift` ([docs/discovery.md](discovery.md)) matches what is installed on a Mac to components only through these annotations, never through names or titles. Each key names one discovery source; its value is a list of identifiers separated by commas, with spaces around each one ignored.

| Key | Identifier | Compared |
| --- | --- | --- |
| `stackledger/brew` | Homebrew formula full name: `git`, or `northwind/tools/ledger` for a tap formula | Exactly |
| `stackledger/cask` | Homebrew cask full token | Exactly |
| `stackledger/mas` | App Store identifier (digits); quote it, or YAML reads a number and the field is an error | Exactly |
| `stackledger/app` | Bundle identifier (`CFBundleIdentifier`) | Ignoring ASCII case |
| `stackledger/launchd` | launchd job `Label` | Exactly |
| `stackledger/mise` | mise tool name | Exactly |
| `stackledger/npm` | Global npm package name | Exactly |
| `stackledger/pipx` | pipx package name | Lower case, each run of `-`, `_` and `.` read as one `-` |

Two more keys are not discovery sources. `stackledger/processes` names the [processes](#processes) a component follows. `stackledger/journeys` names the skill journeys a component follows, as a list of journey names (the `metadata.name` of a `Line` of the skills map file, compared ignoring ASCII case). `stackledger drift` never reads it. See [Projects and their journeys](skills.md#projects-and-their-journeys).

The other direction is declared in the skills, not here: a `SKILL.md` names the components it needs in `metadata.stackledger-software`, and `stackledger validate` warns about a name the catalogue lacks when it reads the skills. See [Skills and software](skills.md#skills-and-software).

```yaml
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: editor
  title: Northwind Editor
  annotations:
    stackledger/cask: northwind-editor
    stackledger/app: com.northwind.editor
    stackledger/launchd: com.northwind.sync, com.northwind.helper
    stackledger/mas: "1234567890"
spec:
  type: tool
  lifecycle: active
  owner: user:alex
```

These are **warnings**, never errors:

- A key that starts with `stackledger/` but is none of the nine above (the eight sources and `stackledger/journeys`), for example `stackledger/brews`. The warning is on the key and names the allowed keys. `stackledger/zone` is a label, not an annotation, and is not affected.
- An empty identifier in the list, such as `git,,gh`, a trailing comma or a blank value. The other identifiers are still read.
- A journey name written twice in `stackledger/journeys` (`change, Change`). Several components may follow one journey: that is never a warning.
- An identifier that an earlier component, in document order, already lists for the same source, compared as drift compares them. The later component gets the warning, naming the earlier one. The same identifier for two sources (`stackledger/brew: forge` and `stackledger/npm: forge`) is fine.

Only components that passed every check are read for discovery; annotations on other kinds are not. An identifier with a comma, a control character or white space at either end cannot be written here; drift lists such an item with the note `cannot be annotated`.

## Licences

A licence is a Resource with `spec.type: licence`. It accepts the same metadata types as a Component. A component uses it through `spec.dependsOn: [resource:<name>]`.

| Field | Rule |
| --- | --- |
| `spec.owner` | Required non-empty string |
| `spec.licence` | Required object; unlisted fields are errors |
| `spec.licence.vendor` | Required non-empty string |
| `spec.licence.status` | Exactly `active`, `to-confirm`, `to-buy`, `cancelled` or `expired` |
| `spec.licence.cycle` | Exactly `monthly`, `yearly`, `one-off`, `none` or `unknown` |
| `spec.licence.cost` | Required number ≥0, or `unknown`: the price of one cycle for the whole licence (all seats), as on the invoice |
| `spec.licence.currency` | Required three capital ASCII letters, or `unknown` |
| `spec.licence.renewsOn` | Required real calendar date `YYYY-MM-DD`, `not-applicable` or `unknown` |
| `spec.licence.seats` | Optional integer ≥1 |
| `spec.licence.paidBy`, `spec.licence.vaultItem`, `spec.licence.note` | Optional non-empty strings |

All Resource fields outside `spec.licence` accept Backstage extensions, including `spec.lifecycle` with no rule. Use camelCase `renewsOn`, not `renews_on`. Use `paidBy` for who pays; no `owner_scope` or licence `kind`. Use `cancelled`, not `retired`. A `vaultItem` names an item in a password manager; it never holds the credential itself.

`cost` is what one `cycle` costs for the whole licence: a `monthly` licence for 3 seats at 10 per seat has `cost: 30`, and `seats` never multiplies it. The [licence reports](reports.md) count `monthly` costs 12 times a year, `yearly` costs a twelfth a month, `none` as zero and `one-off` costs apart, one total per `currency` without conversion.

## Lines

See [the map guide](map.md) for routing, terminal badges and how journeys are drawn.

Unlisted fields anywhere in a Line are errors.

| Field | Rule |
| --- | --- |
| `metadata.name`, `metadata.namespace` | Identity and namespace rules above |
| `metadata.title` | Optional non-empty string |
| `spec.color` | Required `#` plus six hexadecimal digits (any case) |
| `spec.code` | Optional 1–3 ASCII letters/digits; unique among lines ignoring case |
| `spec.stops` | Required list of at least two component references; each target must exist |

A component may appear only once in a line, even under a different case or explicit default namespace. Two lines sharing a colour ignoring case warn on the later line. Shared codes are errors naming the earlier line. Circle lines are not supported.

## Map layout and zones

See [the map guide](map.md) for grid units, zone areas, conflicts and suggested positions.

At most one MapLayout without `spec.lines` (the software map) is allowed. A later one gets an error and none of its positions/zones is used. A MapLayout with `spec.lines` is a [named map](#named-maps). Unlisted fields anywhere in a MapLayout are errors.

| Field | Rule |
| --- | --- |
| `metadata.name`, `metadata.namespace` | Identity and namespace rules above |
| `spec.stations` | Required mapping of component references to `[column, row]`, exactly two non-negative integers |
| `spec.zones` | Optional list of zone objects |
| `spec.zones[n].name` | Required non-empty string, unique among zones ignoring case |
| `spec.zones[n].title` | Required non-empty string |
| `spec.zones[n].color` | Required `#` plus six hexadecimal digits |

Station references of the software map must match existing components. Two entries cannot occupy the same cell; the later entry gets an error naming the earlier one. A component on a line without a position warns once at its first stop: the map will place it. With no layout, each distinct stop still warns once. A positioned component not on any line warns at its station key: the map will not show it. Zone labels must name a zone in the earliest layout without `spec.lines`, compared ignoring case.

## Named maps

[ADR 12](adr/0012-several-named-maps-and-stations-of-any-kind.md): a catalogue holds more than one map, and a station may be software or a skill. A **named map** is a `MapLayout` with `spec.lines`, a list of one to 50 `Line` names:

```yml
apiVersion: stackledger/v1alpha1
kind: MapLayout
metadata:
  name: family          # the map's name, and its page /maps/family/
  title: Loomwork family  # optional; the name when absent
spec:
  lines: [tools, connectors]
  stations:
    "component:loomwork-cli": [0, 4]
    "skill:use-cli": [2, 4]            # a skill item, as in a skills map file
  zones:
    - { name: tools, title: Tools, color: "#F5A623", members: ["component:loomwork-cli", "skill:use-cli"] }
```

- A stop of a `Line`, and a station, is `component:<name>` or `skill:<name>` (also `playbook:<name>` and `agent:<name>`): the exact name after the first colon, qualified (`plugin:skill`) or plain, resolved as in a skills map file. A skill station on the software map is an error.
- A line a named map lists is drawn on named maps only, never on the software map or at `/journeys/`. One line may be on several named maps.
- A zone of a named map lists its `members` (references of its stations); a station may be in several zones. The label `stackledger/zone` is for the software map only.
- Positions and zones are the map's own, with the checks of the software map: a stop without a position and a position without a stop warn.
- `stackledger validate` checks skill references against the skill set: `--skills <folder>` (repeatable) or `spec.skills.folders` of the Settings. Without a set it warns, once per reference, that it did not check them; `stackledger build` draws a skill stop only when the set is read and has the item, and its report names every stop it did not draw.
- The skills map (`stackledger-skills.yaml`, `/skill-map/`) is separate: it does not take named maps, and a named map does not read it. `stackledger map` still draws the software map only; the `staff` view knows the software map only, and the MCP server lists every line, those of named maps included, with their stops as written.

See `examples/northwind-family/`.

## Settings and views

The site shows every field ([ADR 13](adr/0013-one-private-site-at-the-root.md), which supersedes [ADR 7](adr/0007-two-views-built-as-separate-sites.md)'s two sites), so the `Settings` document now sets the site's title, home page, colours and map. Two things in it are **deprecated** and still accepted, each with a warning: `spec.views.staff.hide` and `spec.sites`. They change nothing in the site. The `staff` view they belonged to stays in the code, used only by `stackledger mcp --view staff` and `stackledger map --view staff`, which are deprecated too (a line on stderr says so). One `Settings` document holds the settings. Keep it by convention in `stackledger.yaml` at the top of the catalogue; any file name works.

```yaml
apiVersion: stackledger/v1alpha1
kind: Settings
metadata:
  name: settings
spec:
  site:
    title: Northwind software
    colors:
      accent: '#E4002B'
```

| Field | Rule |
| --- | --- |
| `metadata.name`, `metadata.namespace` | Identity and namespace rules above |
| `metadata.title` | Optional non-empty string |
| `spec` | Required mapping; may be empty (`spec: {}`) |
| `spec.views.staff.hide` | **Deprecated** (a warning; the site shows every field). Optional list of licence field names without repeats, each one of `vendor`, `status`, `cycle`, `cost`, `currency`, `renewsOn`, `seats`, `paidBy`, `vaultItem` and `note` |
| `spec.site.title` | Optional title of the [site](site.md), a non-empty string of at most 60 characters; default `stackledger` (up to 0.3.0, `Software map`) |
| `spec.site.home.text` | Optional text of the home page's banner, a non-empty string of at most 200 characters |
| `spec.site.home.links` | Optional list of 1 to 20 links for the home page, each with `title` (at most 60 characters), `url` (`http://` or `https://`, with a host, no user name or password, at most 2,048 characters) optionally `description` (at most 200 characters) and optionally `icon` (`github`, `website`, `linkedin`, `email`, `stackledger` or `brunosouzas`: the design system's link icon, in the light or dark version). A link with `icon` is shown as that icon alone, in a row before the other links, named by its `title` and " (opens in a new tab)" for screen readers (`aria-label`, no tooltip); every link opens in a new tab, and its name for screen readers ends with " (opens in a new tab)" (hidden text after a text link's title); the `description` is not shown when `icon` is set, and is accepted without a warning. With the OpenStreetMap credit under a city map (`spec.map.backdrop`), the only links from the site to other sites |
| `spec.site.colors` | Optional mapping with any of `primary`, `accent`, `body` and `text`, each `#` and six hexadecimal digits (quote it: `#` starts a YAML comment). They replace the matching colours of the light theme only; the dark theme keeps its own |
| `spec.map.backdrop` | Optional backdrop of the software map, `neutral` (the default, a flat panel) or `london` (central London from OpenStreetMap data, with its credit). Any other value, or any other field under `spec.map`, is an error, and the map then draws `neutral`. `stackledger map --backdrop` overrides it. See [the map](map.md#backdrop) |
| `spec.skills.folders` | Optional list of 1 to 20 skills folders for `stackledger build` (and `stackledger validate`, which reads them to check the skill stops of named maps and the [software the skills declare](skills.md#skills-and-software): a folder that cannot be read is exit 2), without repeats, each relative to the catalogue folder (`..` allowed; no leading `/`, `\\` or `~`, and no drive letter such as `C:`). `--skills` replaces it. From 0.3.0; 0.2.0 reads it as an error: pin one version everywhere. See [Skills on the site](../README.md#skills-on-the-site) |
| `spec.skills.map` | Optional path, relative to the catalogue folder in the same way, of the [skills map file](skills.md#the-skills-map-file) of journeys and marketplace zones; its last part must be exactly `stackledger-skills.yaml`. Read first when a skill set is read. |
| `spec.sites` | **Deprecated** (a warning, ignored): `stackledger build` always writes the one site. Still checked as before: `[full]` or `[full, staff]` in any order, without repeats; `[staff]` alone, an empty list or any other value is an error |

Unlisted fields anywhere in a Settings document are errors, so `spec.view` instead of `spec.views` is reported, and so is `spec.site.logo`. While the Settings document has an error, the site uses the default title and colours, and the home page shows the default text and no links. When `hide` is given it replaces the default list entirely: `[cost]` hides only the cost, and `[]` hides nothing. Without `hide`, the default list applies.

**One site.** `stackledger build` writes one site at the root, whatever `spec.sites` says, and warns when it is set. See [docs/hosting.md](hosting.md) for the access setup.

At most one Settings document is allowed; the earliest is used. A later one with another name gets an error naming the earlier file; one with the same name gets only the duplicate-name error.

**Broken settings hide everything (the deprecated `staff` view only).** While any document whose kind is `Settings` in any case has an error, or any file named `stackledger.yaml` or `stackledger.yml` has an error, the `staff` view hides every licence field above, until it is fixed. A document that reads as `Settings` in a file with a YAML syntax error, or that cannot be expanded, counts too. A typo can never hide less than you asked for. Keep the document in `stackledger.yaml`: any error in that file, even one that stops it from being read at all (too large, unreadable), also hides everything, whereas a broken file of another name is recognised only on a best-effort reading of its `kind`, and a symbolic link is never followed.

In `staff`, components and licences are rebuilt from the fields this reference lists, so a field written in the wrong place (for example `spec.cost` next to `spec.licence`, or a `spec.licence` block on a component) never reaches staff. Free text is not filtered: **keep prices, renewal terms and payment details in licence fields**, not in `metadata.description`, annotations, tags or titles, which staff can read.

## Products and families

A `System` is a product and a `Domain` a family of products, with the meaning Backstage gives them. Where a component is software the team *uses*, a system is software the team *builds*: its parts are the components that name it in `spec.system`. Both are read as is; stackledger adds four annotations for what Backstage has no field for.

| Field | Rule |
| --- | --- |
| `metadata.name`, `metadata.title`, `metadata.description`, `metadata.labels`, `metadata.annotations`, `metadata.tags` | As for a component |
| `spec.owner` | Required non-empty string, as Backstage requires; not resolved to a `Group` or `User` |
| `spec.domain` (a `System`) | Optional reference to the family (`<name>`, `Domain:<name>` or `Domain:default/<name>`); one that matches no valid `Domain` warns and the product belongs to no family |
| `metadata.links` | Optional list of links ([Entity links](#entity-links)) |

Every other Backstage field (`spec.type`, `spec.providesApis`…) is accepted and ignored, and still goes through the secret scan. A reference to another document matches only a valid one, ignoring case; a `System` or `Domain` with an error is not a target.

| Annotation | On | Value |
| --- | --- | --- |
| `stackledger/channel` | `System` | Where the product ships: one to 10 distinct identifiers of lowercase letters, digits and hyphens, separated by commas (`npm, maven-central`); a repeated one counts once |
| `stackledger/spdx` | `System` | The licence it is published under, an SPDX expression of at most 100 characters: IDs of letters, digits, `.`, `-`, `+` and `:` (so `LicenseRef-Loom` fits), joined by upper-case `AND`, `OR` or `WITH`, with balanced parentheses. The IDs are not looked up in the SPDX list |
| `stackledger/marketplace` | `System` | The name of the Claude Code plugin marketplace it ships, in the form of a marketplace name (lowercase letters and digits with single hyphens; upper case accepted). It joins the product to the [skill set](skills.md): the product page lists the plugins and the skill pages say `Shipped by` |
| `stackledger/processes` | `System` (and `Component`) | The processes it follows; see [Processes](#processes) |
| `stackledger/map` | `Domain` | The family's [named map](#named-maps), ignoring case. It must exist and have `spec.lines` |

A malformed value is an **error** on the annotation, and so is a `stackledger/map` that names no named map. Any other `stackledger/` key on these kinds is a warning on the key, naming the keys its kind allows. When `validate` reads a skill set (`--skills` or `spec.skills.folders`), a `stackledger/marketplace` that names no marketplace of the set is one **warning**; without a skill set it is not checked. `stackledger build` with a skill set counts that warning too.

## Processes

A `Process` says how the team works as structure, not as prose: its steps, where a person decides, and the software and skills each step uses. The prose stays at its source, a skill or a page, and the kind has no body field ([ADR 15](adr/0015-processes-are-structure.md)).

```yaml
apiVersion: stackledger/v1alpha1
kind: Process
metadata:
  name: deliver-change
  title: Deliver a change
spec:
  owner: group:team-a
  lifecycle: active
  summary: How a change goes from an idea to production.
  source: https://wiki.example.com/handbook/change
  steps:
    - name: Build
    - name: Review
      gate: { role: group:team-a, decides: merge }
    - name: Release
      gate: { role: group:team-a, decides: production }
```

| Field | Rule |
| --- | --- |
| `metadata.name`, `metadata.title` | As for a component; a title is at most 60 characters |
| `spec.owner` | Required non-empty string, not resolved to a `Group` or `User` |
| `spec.lifecycle` | `active` or `deprecated` |
| `spec.summary` | Required, at most 300 characters |
| `spec.source` | Required: a skill reference (`skill:<plugin>:<name>`, `playbook:`, `agent:`) that matches an item of the skill set, or an `http://` or `https://` link with the rule of [Entity links](#entity-links). The link is shown only on the process's own page |
| `spec.steps` | 2 to 12 steps in order, flat (no branch, loop or parallel step); step names are distinct ignoring case |
| `steps[].name` | 1 to 40 characters |
| `steps[].gate` | Optional `{ role, decides }`: `role` 1 to 60 characters, `decides` one of `merge`, `release`, `production` |
| `steps[].uses` | Optional list of at most 10 distinct references: `component:<name>` or a skill, playbook or agent reference. One that matches nothing is an error and the process is not served |

Any other field is an error, and the document goes through the secret scan. A process with an error is not served: no page, no follower and no coverage line.

A follower declares the process with the annotation `stackledger/processes` on a `Component` or a `System`: one or more process names separated by commas, compared with each process's `metadata.name` ignoring ASCII case. An empty value, a repeated name or a name that matches no valid process is a **warning**. The annotation is read on those two kinds only.

The site computes **coverage** from them and does not store it: products that follow no process, active processes nobody follows, and followers of a deprecated process. It is labelled "Declared in the catalogue", because the catalogue says what is declared, not what happens. The `staff` view holds no process.

Upgrading: nothing changes for a catalogue without a `Process`. A catalogue that holds one needs this release: 0.20.0 and earlier reject the kind. `stackledger/processes` is read on a `Component` and a `System`, is a warning on a `Domain`, as any unknown `stackledger/` key is, and is not read on a `Resource`. Repeats in a step's `uses` are found on the resolved item, so with a skill set `skill:writer` and `skill:studio:writer` are the same entry.

## Entity links

`metadata.links` on a component, a licence, a `System` and a `Domain` is Backstage's list of links: a mapping per link with `url`, an optional `title` (1 to 60 characters) and an optional `icon` (any other key, such as `type`, is accepted and ignored). The URL follows the same rule as a [home link](#settings-and-views): `http://` or `https://`, a host, no user name or password, no space or control character, none of `<`, `>`, quotes or backticks, at most 2,048 characters.

An entry that breaks the rule, and a `metadata.links` that is not a list, is a **warning** and the link is not shown. The first 20 valid links of an item are shown; more get one warning on `metadata.links`. The site shows the links under `Links` on the item's page, each with its title (or its URL's host), with the icon when `icon` is one of the home link icons (`github`, `website`, `linkedin`, `email`, `stackledger`, `brunosouzas`), and opens them in a new tab. The `staff` view drops every `metadata.links`, `spec.system`, `System` and `Domain`.

Use addresses you are happy to show to everyone who can open the site; a link is not a place for a secret.

## Upgrading from ignored systems and domains

Before this change `System` and `Domain` documents were counted as ignored and never checked. Now:

- A `System` or `Domain` without `spec.owner`, with a secret-like key (`password`, `secret`, `token`, `apikey`, `privatekey`) or with a malformed `stackledger/` annotation fails `stackledger validate` with an error, as a component does.
- `documents` counts them and `ignored` no longer does.
- `spec.system` on a component and `spec.domain` on a system were accepted and ignored; one that matches no valid item is now a warning.
- A catalogue that has a valid `System` also gets the Products tab on the site.

Add `spec.owner` (Backstage requires it anyway) to the documents `validate` names, then upgrade.

## Secret and personal-data guard

After kind-field checks pass, every key/value in checked documents is scanned, including accepted Backstage extensions. These are **errors** (messages never include the detected value):

- A key, or the part after its last `/`, equal to `password`, `secret`, `token`, `apikey` or `privatekey`, ignoring case, `-` and `_`.
- Text containing `-----BEGIN` and then `PRIVATE KEY-----` on the same line.
- A run of 13–19 digits that passes Luhn, allowing single spaces/hyphens between digits but no adjacent digit, quoted or not. Invalid field types still fail their field check before the scan.

An e-mail address in a value is a **warning**, not an error: a vendor support address may be legitimate. The domain must end in a label of two or more letters, so a versioned Homebrew name such as `python@3.12` is not taken for an address. The address is not repeated in the message. Ignored documents are not scanned; `System` and `Domain` documents are.

This guard is not a guarantee. Also run a secret scanner such as **gitleaks in the catalogue repository**. Never commit real credentials or payment-card data; reference a password-manager item instead.

## Complete example

Each supported kind appears below. This is one self-contained catalogue; split it into files or retain the multi-document form.

```yaml
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: editor
  title: Northwind Editor
  labels:
    stackledger/zone: delivery
spec:
  type: tool
  lifecycle: active
  owner: user:alex
  dependsOn: [resource:licence-editor]
---
apiVersion: backstage.io/v1alpha1
kind: Component
metadata:
  name: forge
spec:
  type: service
  lifecycle: active
  owner: group:delivery
---
apiVersion: backstage.io/v1alpha1
kind: Resource
metadata:
  name: licence-editor
spec:
  type: licence
  owner: user:alex
  licence:
    vendor: Northwind Studio
    status: active
    cycle: yearly
    cost: 120
    currency: GBP
    renewsOn: 2027-06-30
    seats: 2
    paidBy: company
    vaultItem: Northwind Editor subscription
    note: Fictitious licence for the example
---
apiVersion: stackledger/v1alpha1
kind: Line
metadata:
  name: ship
  title: Ship a feature
spec:
  code: S
  color: '#4466FF'
  stops: [component:editor, component:forge]
---
apiVersion: stackledger/v1alpha1
kind: MapLayout
metadata:
  name: northwind
spec:
  stations:
    component:editor: [0, 0]
    component:forge: [2, 0]
  zones:
    - name: delivery
      title: Delivery
      color: '#4466FF'
```
