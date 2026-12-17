# The catalogue site

`stackledger build` turns a catalogue folder into one static website, at the root of the address. It shows everything, licences and their costs included, so it is meant to be served only behind sign-in, for people who may see all of it ([ADR 13](adr/0013-one-private-site-at-the-root.md), which replaces [ADR 7](adr/0007-two-views-built-as-separate-sites.md)'s two sites; [ADR 6](adr/0006-authentication-at-an-identity-aware-proxy.md) keeps sign-in out of stackledger). Addresses of the older two-site layout, `/full/...`, redirect to the same path at the root.

## Build

From this checkout, with Node.js 22.12 or later:

```sh
npm ci
npm run build
node dist/cli.js build examples/northwind --out ./public --date 2027-06-01
```

`stackledger build <folder> --out <dir> [--date YYYY-MM-DD] [--skills <folder>]...` writes the site into `<dir>`: `index.html`, `404.html` (the page a host answers unknown addresses with; [hosting](hosting.md#unknown-addresses)) and the page folders (`map/`, `software/`, `licences/`, `journeys/`, `reports/`, and with a skill set `skills/` and the rest), `renewals.ics`, `<dir>/_headers`, `<dir>/robots.txt`, `<dir>/_redirects` and the marker `<dir>/.stackledger-build`. A `full/` or `staff/` folder left by an earlier build is removed with the rest of that build. `_redirects` sends the old two-site addresses to the root, as `/full / 301` and `/full/* /:splat 301` (the Cloudflare Pages and Netlify format), `renewals.ics` included. `--date` sets the map date and the report date (renewals within 30 days are ringed on the map; the Reports page and `renewals.ics` cover the 90 days from it); the default is the machine's local date.

| Exit | When |
| --- | --- |
| 0 | The site is published. A catalogue with errors still builds from what the catalogue serves. |
| 1 | An internal failure. Nothing published changed: the previous build, if any, is still there byte for byte. The exceptions are a failed undo and a staging folder an earlier failed undo left behind: stderr names the staging folder, and [Restoring after a failed publication](#restoring-after-a-failed-publication) says what to do. |
| 2 | A usage or folder problem: `--help` aside, a missing folder or `--out`, an unknown option, an impossible date, more than one folder, a catalogue folder that is missing, not a folder or unreadable, an `--out` that is a file, or a `.stackledger-tmp-*` entry in it that is a symbolic link or a file. Nothing is created or changed. |

`stackledger preview <dir>` serves a finished build on `127.0.0.1` to look at it before it is published; see [using it locally](local.md).

The output folder is refused (exit 2) when, after resolving symbolic links, it is the catalogue folder, inside it, contains it, or is a non-empty folder without the marker of an earlier build. The marker counts only as a regular file (not a link or a folder) holding exactly the text stackledger writes. The folder is also refused when any of its entries, or the marker, is a symbolic link: the build never renames or removes through a link. A missing output folder is created. Building again into the same folder replaces the previous build completely.

stderr holds the report, in this order: the catalogue's error and warning counts with a hint to run `stackledger validate` (only when there is at least one), the map's suggested positions, unrouted hops and unused layout as [`stackledger map`](map.md) writes them, the skill set's lines (see [Skills](#skills)), one line with the site's folder and page count, and a reminder that the site shows everything and must be served only behind a sign-in for people who may see it all.

**What it writes.** Only inside `--out`. Astro runs from a copy of the site project in a staging folder `--out/.stackledger-tmp-*`, with every cache there too; nothing is written to the catalogue, the installed package, the system temporary folder or your home folder, and there is no telemetry. The build connects to no host; Astro's Fonts API opens a server during the build, which stackledger binds to loopback (127.0.0.1). You can check it with the Node.js permission model (Node 22.13 or later):

```sh
node --permission --allow-fs-read=/path/to/catalogue --allow-fs-read=/path/to/stackledger \
  --allow-fs-read=/path/to/out --allow-fs-write=/path/to/out \
  --allow-addons --allow-child-process --allow-worker \
  /path/to/stackledger/dist/cli.js build /path/to/catalogue --out /path/to/out
```

Create `/path/to/out` first and give real paths (without symbolic links): the build reads back what it writes in the staging folder, and the permission model checks paths as written.

From Node 25 (not 22 or 24), the permission model also restricts the network, so add `--allow-net` for that server. It allows every connection, so it no longer checks the network claim; stackledger's own tests add a trap that refuses any host other than loopback and reports any server bound elsewhere (`test/helpers/net-trap.mjs`).

**Atomic replace.** The site is fully built in the staging folder before anything published changes. The staging folder holds `site/` (every entry of the new site, `_headers`, `robots.txt` and `_redirects` included), `root/.stackledger-build` (the new marker) and `entries`, a file with one entry name per line. Then each name, in sorted order, is swapped by renames: the previous entry of that name in `--out` moves into the staging folder's `old/`, created just before the first rename, and the new one moves into place; the names are those of the new site and of the previous build, so a folder the new build no longer has (`full/` and `staff/` of the two-site layout) only moves into `old/`. The marker comes last, and its rename is the commit point. A failure before it undoes every rename, so the previous build stays as it was. After the commit the replaced entries and the staging folder are removed; a failure there is only a warning.

**Interrupted publication.** A staging folder without `old/` never touched a published entry (a build that crashed or failed before publishing): the next build removes it. A staging folder with `old/` may hold the only copy of the previous build, after a failed undo (for example a folder made read-only during the build) or a process killed during publication. stackledger never moves those entries back by itself: while such a folder exists, every build exits 1, names it and changes nothing, until you restore by hand as described below. Automatic recovery was tried and dropped, because trusting what a staging folder says about itself could move or delete the published site.

**Deterministic.** The same catalogue, skill files, `--date` and stackledger version produce byte-identical files, whatever the order of files and documents in the catalogue folder, and wherever the catalogue and skills folders are on disk.

### Skills

With a skill set, the site gets the Skills pages ([docs/skills.md](skills.md#skills-on-the-site)). The folders in use are the `--skills` folders, as given, when there is at least one; otherwise `spec.skills.folders` of a `Settings` without errors, each resolved from the catalogue folder; otherwise there is no skill set. The set is read as `stackledger skills validate` reads it.

| Exit | When |
| --- | --- |
| 0 | Built, also when the set has errors: the items that failed their own checks are left out, and the report says how many problems there are. |
| 1 | Nothing published changes: a `Settings` with an error that sets `spec.skills` (without `--skills`); a skills folder in which nothing is found; two items of one kind with the same page name (stderr names both files). |
| 2 | Nothing is created: an empty `--skills`; a skills folder in use that is missing, not a folder or unreadable (named as written, with `spec.skills.folders` when it comes from there); an output folder that is or contains a skills folder or any file the set was read from (the skills map file and ignore files included, through links too), or is inside a skill folder or a skills folder's top-level `agents/`. Elsewhere inside a skills folder is fine: `stackledger build catalog --skills . --out public` at the top of a repository works. |

All exit-2 checks come before the exit-1 ones, and all of them before anything is written. A `Settings` file that cannot be parsed at all gives no skill set and one report line, so a catalogue that built before still builds.

The report adds, after the map's lines: `Skills: <n> skills, <n> playbooks, <n> agents, <n> rules`; a line with the set's errors and warnings and a hint to run `stackledger skills validate`, when there are any; then the skills map's suggested positions and unrouted hops, each station written as the key to paste into `stackledger-skills.yaml` (`skill:writer: [2, 0]`); then one line for each journey a component declares in `stackledger/journeys` that the skills map does not draw, or, without a skill set, one line saying how many components declare journeys that nothing reads ([Projects and their journeys](skills.md#projects-and-their-journeys)). A skill that declares software the catalogue lacks gives a line too (`Software "ghost" of skill writer matches no component in the catalogue`); it never fails the build.

### Restoring after a failed publication

When a build says a staging folder `<out>/.stackledger-tmp-…` was kept, or refuses an output folder because of one, put the output folder back by hand. Nothing else runs meanwhile: each build refuses that output folder and changes nothing. Below, `<out>` is the output folder and `<staging>` the staging folder the message names.

1. Look for `<staging>/root/.stackledger-build`. If it is **not** there, the publication had reached its commit point: `<out>` already holds the new build, and `<staging>/old/` only the build it replaced. Go to step 4.
2. Otherwise the publication stopped before its commit point. Read the names in `<staging>/entries`, one per line. For each name whose new version is **no longer** in `<staging>/site/` (it was moved into `<out>`), the entry of that name in `<out>` belongs to the failed build: delete it.
3. Move every entry of `<staging>/old/` (`ls -A` shows `.stackledger-build` too) back into `<out>`, keeping its name, for example `mv "<staging>/old/index.html" "<out>/index.html"`.
4. Delete the staging folder: `rm -rf "<staging>"` (it removes symbolic links inside without following them).
5. Run the build again.

A staging folder kept by 0.10.1 or earlier has no `entries` file: it holds `site-full/`, `site-staff/`, `root/_headers`, `root/robots.txt`, `root/_redirects` and maybe `full-only`. For it, delete from `<out>` the entries that came from the failed build (`full`, `staff`, `_headers`, `robots.txt`, `_redirects`) unless their new version is still in `<staging>/` as named above, then do steps 3 to 5.

After step 3, `<out>` holds the previous build byte for byte; the build tests follow these steps to prove it (`test/manual-restore.ts`).

## Pages

The site has these pages, every field of the catalogue shown, with the Reports page and the calendar file always there. The header is a tab bar ([ADR 14](adr/0014-the-site-is-a-workbench.md)): stackledger's Signature and the site title (`spec.site.title`, default `stackledger`), which open the home page, then one tab per division that has data: **Overview** (the home), **Software** (the pages below, opening [`/overview/software/`](#the-overview-pages)) and, with a skill set, **Skills** ([its pages](skills.md#what-the-site-shows), opening `/overview/skills/`) and, when the catalogue has a valid `System`, **Products** ([its pages](#products)) and, when it has a valid `Process`, **Processes** ([its pages](#processes)), then the theme switch. The tab of the page's division is marked. Each division has its own menu under the bar: Overview, Map, Maps (only with a named map), List, Journeys and Reports for Software; Overview, Map (only when the skills map draws a line), List and Rules for Skills; Products and Processes have pages of their own and no menu.

| Page | Path | Shows |
| --- | --- | --- |
| Home | `/` | The workbench: a head with stackledger's Part, the site title and `spec.site.home.text` (default "Your software and skills, mapped."), then a grid of modules, each answering one question (see [The home](#the-home) below). The home has no sub-menu. Up to 0.3.0 the map was at `/`. |
| Software overview | `/overview/software/` | A grid of modules laid out as `/products/` is: who owns the cost, what would hurt most to remove, what is missing from the licences, and which journeys and maps there are (see [The overview pages](#the-overview-pages)). It is the Software tab's target and the first entry of the Software menu. |
| Map | `/map/` | The metro map in the page's theme, over the catalogue's `spec.map.backdrop` ([backdrop](map.md#backdrop); the skills map stays flat; over a city, the line "Map data © OpenStreetMap contributors" right under the frame, linking to the OpenStreetMap copyright page in a new tab, in the backdrop credit colour and at least 12 pixels high), never larger than drawn (one map unit per pixel; smaller when the page is narrower), in a frame as wide as the map and centred, with zoom in, zoom out, reset and drag to pan; a zone filter; the lines as buttons under the map (choose one to dim the others, choose it again to restore); the map symbols. Each station opens its item page by click, or by focus and Enter. |
| Maps | `/maps/` | Only with a [named map](catalogue-format.md#named-maps): the maps by title, with their number of lines and stations. Maps follows Map in the Software menu. |
| Named map | `/maps/<name>/` | One map of software and skills, in the page's theme, with the Map page's zoom, pan, line buttons and zone filter (zones may share a station), the symbols, and under **Journeys** each line with its stops as links, by title (a stop that is not a station is listed where it was written: a licence linking its page, another resource or an unknown name as text; a skill stop missing from the set is left out and named in the build report): a component opens `/software/<name>/`, a skill item its Skills page. No backdrop. A skill stop is drawn only when a skill set is read. |
| Software list | `/software/` | Every component and licence in one table: name, kind, type, lifecycle or status, owner, product (a column only when some component is a part of a product) and zone, sorted by reference. Search (any shown cell, ignoring case) and filters work on the table itself. Below 640 pixels each row is a block in which every value follows its column heading; the table keeps its roles for screen readers, as the skills list, the rules index and the report tables do. |
| Component | `/software/<name>/` | Title, name, description, type, lifecycle, owner, zone, the product it is a part of (a link to `/products/<name>/`, when `spec.system` names a valid system) and tags; its `metadata.links` under **Links**; its licences with their licence fields; the journeys that stop at it and the lines of named maps that do, each linking its map (the section is left out when there is none); a neighbourhood diagram (what it depends on, what depends on it) with the same items as text links; the impact of removing it; references that match nothing. With skills that declare software: **Skills that use it**, and **Skills affected** in the impact (licence pages too); see [Skills and software](skills.md#skills-and-software). |
| Licence | `/licences/<name>/` | Title, name, owner and the licence fields; its links; the components that use it; the impact of removing it. |
| Journeys | `/journeys/` | Every drawn line in line order, with badge, title and number of stops. |
| Journey | `/journeys/<name>/` | A strip diagram of the line's stops in order, with the badges of other lines at interchanges, and the same stops and lines as text links. |
| Reports | `/reports/` | Renewals in the next 90 days, overdue renewals and unknown dates; recurring cost per month and per year for each currency, with the number of incomplete licences; the same totals by owner, by payer and by zone; one-off costs, planned purchases and incomplete licences; a link to `renewals.ics`. Each licence links to its page. The rules are in [docs/reports.md](reports.md). |
| Processes | `/processes/` | Only with a valid `Process`: a grid of modules (processes, gates, coverage). |
| Process | `/processes/<name>/` | The title, lifecycle badge, owner, summary and source (a link in a new tab, or the skill's page); the path drawn as a flow, with the steps as a list under it; the gates; the software the steps use, with how many items depend on each; the skills they use; and the followers. |
| Products | `/products/` | Only with a valid `System`: a grid of modules (families, products, channels, published under) with the home's column counts, the last one spanning the rest of its row. |
| Product | `/products/<name>/` | The system's title, description and owner; its family, channels and `Published under`; its links; its parts (the components that name it in `spec.system`, with type and lifecycle); and, when it names a marketplace the skill set holds, the plugins with their skills, playbooks and agents, each linking its page. |
| Family | `/families/<name>/` | The domain's title, description, owner and links; its products with their channels; and, when `stackledger/map` names a named map, that map drawn as `/maps/<name>/` draws it, with a link to it. |
| Calendar | `/renewals.ics` | The renewals of the Reports page as an iCalendar file to download and import ([docs/reports.md](reports.md#the-calendar-file)). |

`<name>` is the item's `metadata.name` in lower case. The diagrams are SVG drawn by stackledger itself, in the map's style. Owners show by name when the catalogue has a `Group` or `User` document for them (its `metadata.title`, else `spec.profile.displayName`, else its name); otherwise the reference, such as `group:northwind`, is shown.

### The home

The home's modules sit in one grid: 4 columns from 1024 pixels, 2 from 640, 1 below, with the grid's gutter between them. A module without data is not drawn, and the modules fill whole rows (the build computes each module's place for each column count, stretching the last one of a short row). Each module is an `article` with the ink frame; its heading is the question it answers, then, when it has a state, a state badge (a disc in the state's colour beside the design system's state sign) and its word, never the colour alone, then its content and its links.

| Module | Shown when | Content and links |
| --- | --- | --- |
| What needs attention? | Always | Up to eight items, each with its badge, title and word, in this order: overdue renewals (failure), incomplete licences (blocked), renewals in the next 90 days (transitional) and deprecated components something still depends on directly (transitional); then the number left. The state is the first item's, or "Nothing needs attention" (healthy). Links `/reports/`. |
| What does it look like? | A drawn line | The software map in the page's theme, as `/map/` draws it but without its city backdrop, its zoom, line buttons, zone filter or legend, and without station links; 2 × 2 from two columns. Links `/map/`. |
| What does it cost? | A licence | The recurring cost per month and per year for each currency, never converted; its state is "Complete" (healthy) or "<n> incomplete" (blocked). Links `/reports/`. |
| What renews next? | A licence | Overdue renewals, then the next ones in 90 days, five at most, and the number left; its state is "Overdue", "Renews" or "Nothing renews". Links the calendar file. |
| What software is there? | Always | The numbers of components, licences and drawn journeys. Links Map, List, Journeys and Reports. |
| What skills are there? | A skill set | The numbers of skills, playbooks, agents and rules, then of journeys and marketplaces. Links Map (only when the skills map draws a line), List and Rules. |
| What do we build? | A valid `System` | The numbers of products and families and the first five products by name, each linking its page. Links `/products/`. |
| How do we work? | A valid `Process` | The numbers of processes and of gates and the first five processes by name; its state is "All declared" (healthy) or "<n> gaps" (transitional). Links `/processes/`. |
| Where else? | `spec.site.home.links` | The links with `icon` as a row of icons (no title text, no description), then the others as a list (title, description, URL), each group in the order given; every link opens in a new tab, and says so to screen readers (see the security rules below). |

Without JavaScript every page still works as a document: the whole map, both legends and the full, unfiltered table are shown; only zoom, filters and search need the page scripts.

### Products

The Products division reads the Backstage kinds `System` (a product) and `Domain` (a family), described in [the catalogue format](catalogue-format.md#products-and-families). With at least one valid system the site has the Products tab, `/products/`, a page per system under `/products/<name>/` and per domain under `/families/<name>/` (a domain and a system may share a name, so they have separate folders); without one, none of them exist, even if there is a domain. A product or family is shown by its `metadata.title`, else its name; products, families and parts are ordered by that name ignoring case, channels and licence expressions by number of products, then alphabetically. A line the catalogue does not give (family, channel, `Published under`, description) is left out.

The joins: a component page names its product; the software list gains a Product column when some component has one; a skill, playbook or agent page of a marketplace that a product ships says `Shipped by` with the product's title. The home gets a module, "What do we build?", with the numbers of products and families, the first five products and a link to `/products/`.

**Links on item pages.** `metadata.links` of a component, licence, product or family is shown under `Links` on its own page, each link with its title (or its URL's host) and, when its `icon` is one of the home link icons, that icon. Every link opens in a new tab with `rel="noopener noreferrer"`; its accessible name ends with " (opens in a new tab)". See the security rules below for what the build allows.

### The overview pages

The Software and Skills tabs open a grid of Workbench modules, laid out as `/products/` is (the home's column counts, one cell each, the last module closing its row), and each division's menu gains Overview as its first entry. The pages are under `/overview/` and not `/software/overview/`, so a component or skill named `overview` keeps its own page; `/overview/` itself has no page. Every earlier URL stays. A module with nothing to show is not drawn; with none drawn the page says `Nothing to show yet` and links the list. A list shows at most 5 entries, then `<n> more`; the cost groups, the missing fields and the marketplaces are not capped. Nothing is recomputed: the modules read the report, the removal impact, the journeys, the named maps, the skills data and the processes the build already has (`src/site/overview.ts`).

`/overview/software/`:

| Module | Shows | Links |
| --- | --- | --- |
| Who owns the cost? | The report's groups by owner and by zone, in the report's order, each with its recurring monthly amount per currency (never added across currencies), or `—`, and its number of incomplete licences when not zero. | `/reports/` |
| What would hurt most to remove? | The 5 components with the most dependants (direct and transitive, as their pages count them; `<n>+` when the list was cut), then `<n> more`. Not drawn when no component has a dependant. | `/software/` |
| What is missing from the licences? | Every incomplete licence of the report, uncapped, each with its unknown fields, the `blocked` badge and `<n> incomplete`. The home's attention module caps them at 8 and names no field. This is the one overview module with a state badge. | `/reports/` |
| Which journeys and maps are there? | The journeys in the order of `/journeys/` with their stops, then the named maps by title with their lines. | `/journeys/` and, with a named map, `/maps/` |

`/overview/skills/`, only with a skill set (even one with no item):

| Module | Shows | Links |
| --- | --- | --- |
| Where do the skills come from? | Each marketplace by the title the Skills list shows, with its plugins that hold an item, its items and the products that ship it; then `Loose` with its items. | `/skills/` |
| What software do the skills need? | The 5 catalogue components named in `stackledger-software` of skills and playbooks, by number of items, then `<n> more`. A name that matches no component is not counted. | `/software/` |
| Which skill journeys are there? | The journeys the skills map draws, each linking `/skill-map/#journey-<name>` with its stops and the components that follow it; 5, then `<n> more`. Not drawn when the map draws no line. | `/skill-map/` |
| Which skills do the processes use? | The 5 items used in valid process steps, by name, each with its steps as `<step> of <process>`. Not drawn without a process. | `/processes/` |

### Processes

The Processes division reads the `Process` kind ([the catalogue format](catalogue-format.md#processes)). With at least one valid process the site has the Processes tab, `/processes/` and a page per process under `/processes/<name>/`; without one, none exist. The tab has no menu under the bar.

`/processes/` is a grid of modules with the home's column counts: the processes (title, lifecycle, number of steps and of followers), the gates (each gate with its process, step and role, left out when there is none) and the coverage, "Declared in the catalogue": products that declare no process, active processes with no follower and followers of a deprecated process, or "Every product declares a process".

**The path** on a process page is a flow drawn by signwright from the steps: one lane, four steps to a row, a gate shown with the decision icon. Each process has four drawings (wide and standing, light and dark) and the page shows one by width (from 1024 pixels) and theme. A step name is drawn as text with its backticks replaced by quotes. A flow signwright refuses is replaced by the list of steps, and the build report says `Process <name>: drawn as a list: <problem>`.

The joins: component and product pages say `Follows` and name each process; component and skill pages say `Used in` with the step and the process. A process source link is allowed by the URL scan only on that process's own page.

### Look and settings

The look is the brunosouzas family's, written on its tokens alone ([ADR 14](adr/0014-the-site-is-a-workbench.md)): the palette, type scale, spacing scale and page grid come from the `site` tokens of `@brunosouzas/signwright`, which the build copies into the site, so no stylesheet is fetched. The site's own rules are one stylesheet, `site/src/styles/site.css`, whose margins, paddings and gaps are only `0`, `auto` or the package's `--ds-site-space-*` and `--ds-site-grid-*` variables (a unit test refuses any other value); the page is at most `--ds-site-grid-container` (1320 pixels) wide, with 16 pixels of side padding on a phone and 24 from 640 pixels. The accent, which is also the focus colour, is stackledger's own brand colour in the package (`--ds-brand-<theme>-stackledger-accent`: `#0019A8` light, `#5B7BFF` dark); `spec.site.colors.accent` overrides the light one only, in a generated `override.css` that comes last. Home modules, buttons, line chips and tag chips have the identity's ink frame: a 3px outline, ink (`#121212`) in light and the dark surface's muted colour (`#ADA79D`) in dark, with no shadow and no rim (the design system's shadow and rim width are 0). The text on a primary-coloured button is the page's body colour.

**Fonts.** IBM Plex Sans for text, labels, the map and the diagrams, IBM Plex Serif for headings and the site title, IBM Plex Mono for code, as in `@brunosouzas/signwright` 0.30.0. They are delivered by Astro's Fonts API with its local provider, which reads the `@fontsource/ibm-plex-sans`, `ibm-plex-serif` and `ibm-plex-mono` files (SIL Open Font License 1.1) shipped in the package, so the build makes no network call. The Fonts API names each family `<name>-<hash>` and defines `--font-primary`, `--font-secondary` and `--font-mono`; the site's CSS reads only those. It writes its CSS in inline `<style>` elements; the build moves that CSS, and only that (its `:root` font variables and `@font-face` rules), into one file `_astro/fonts.css`, which every page links where the first element was, so the pages keep the fixed policy below with no inline style. Any other `<style>`, font CSS that differs between two pages, a page without it or a missing font file fails the build before anything is published. Only IBM Plex Sans 400 and IBM Plex Serif 700 are preloaded; the other faces load when a page uses them. The map and the diagrams name the design system's plain family (`'IBM Plex Sans'`) in their SVG; a site rule points them at the shipped face, while `stackledger map` and the README images keep the plain name.

**Marks and art.** The header's site title is the wordmark: IBM Plex Serif, italic, 700. The favicon is the family mark of `@brunosouzas/signwright` (`scripts/favicon.json`, `brand: stackledger`): a cream tile with stackledger's lowercase blue `s` and the parent's moon, the same in both themes. Before the site title, the tab bar shows stackledger's Signature (`signature-light.svg` or `signature-dark.svg`, by theme), and the home head its Part (`part-light.svg` or `part-dark.svg`, 48 pixels wide), both the package's `symbol` and decorative (empty `alt`). The footer, after the stackledger version, shows the parent brand's endorsement: the package's `symbol` (`symbol-light.svg` or `symbol-dark.svg`, by theme, decorative) and "by Bruno Souza", not a link. A home link with `icon` is the package's link icon alone (`link-icons/<icon>-light.svg` or `-dark.svg`, by theme), 2rem (32 pixels on wide pages, about 26 under 768 pixels, where the root text is smaller), in a row of separate anchors before the other links; its title is the anchor's accessible name, not shown as text. These images are static files in `site/public/`, written by `scripts/site-art.mjs` from the package and checked by tests against it; none holds a `style` element. The map and the diagrams use the style of the site's illustrations (ink outlines and casings, see [the map](map.md#routes-and-themes)). A theme switch in the header follows the system's light or dark setting until the reader chooses, then remembers the choice in the browser for every page of that site; it shows the package's sun and moon icons. The zoom buttons of the maps and the renewal calendar button of the Reports page start with the package's interface icons (`uiIcon`), inlined in the page so they take the button's text colour, also on hover. `spec.site` in the `Settings` document sets the site title and up to four light-theme colours; see [the catalogue format](catalogue-format.md#settings-and-views).

**Known limitation:** a remembered theme is applied by a script file after the page starts to load (the policy forbids inline scripts), so a page can show the system theme for a moment before switching.

## Security

- One fixed Content Security Policy on every page, in a `meta` element and in `_headers`: `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'` (plus `frame-ancestors 'none'` in `_headers`). Pages have no inline script or style, no `style` attribute and no event-handler attribute. No page links another site except the home's **Links**, the **Links** of an item's own page and, over a city backdrop, the map page's OpenStreetMap credit (`https://www.openstreetmap.org/copyright`): the URLs of both kinds of link are checked by `stackledger validate` (`http://` or `https://`, a host, no user name or password), each such anchor opens in a new tab (`target="_blank"`) with `rel="noopener noreferrer"`, so the other page gets no handle on the site's tab, and its accessible name ends with " (opens in a new tab)" (in `aria-label` for an icon link, in visually hidden text otherwise, so nothing changes on screen; WCAG technique G201); every link inside the site opens in the same tab; `Referrer-Policy: no-referrer` keeps the site's address out of the other site's logs. The build fails if such a URL shows up anywhere else: a home link is allowed only in an `a` of the root page, an item's shown link only in an `a` of that item's page (`software/<name>/`, `licences/<name>/`, `products/<name>/` or `families/<name>/`), and a link that was not shown (it got a warning, or is past the 20th) nowhere.
- Every URL is relative and stays inside its site, so the same files work under any path prefix. The one exception is `404.html`: the host serves it at any unknown address, so its URLs start at the site root and stay inside the site, and it works only for a site at the root of its host ([hosting](hosting.md#unknown-addresses)). No font, script or image comes from another site; there are no analytics.
- `noindex, nofollow` on every page, `X-Robots-Tag` in `_headers`, and a `robots.txt` that disallows everything, at the root of the output.
- The site shows every field, so the access rule is the only protection: it is served only behind a sign-in for people who may see everything ([hosting](hosting.md)). The `staff` view stays in the code, deprecated and not built into any page.
- Catalogue text is escaped everywhere; titles such as `<img onerror=…>` show as text.
- The build writes only inside the output folder and never renames or removes through a symbolic link: entries are looked at with `lstat`, and a staging folder is removed only when it is a real folder. Node.js cannot hold a folder open, so the build works with paths: it records the output folder's real path and identity (device and inode) once the folder is checked, compares them again immediately before it creates the staging folder, before each rename (an undo's included) and before each removal, and stops with exit 1, changing nothing more, when they differ. **Trust assumption:** no other process renames or replaces the output folder or its parents during a build. A swap between a check and the change right after it, or while the sites are being prepared in the staging folder, is outside what the build can detect; this is the same trust you give any program you run as yourself.

## Publishing the output

The output folder holds more than the site while a build runs: the build prepares everything in a staging folder `.stackledger-tmp-*` inside it, and that staging folder holds a copy of the whole site, unfinished.

- Never serve the output folder while a build runs, and never serve the output folder itself.
- Publish only the site's files, and only after the command exits with code 0: every entry of the output folder except the `.stackledger-build` marker and any `.stackledger-tmp-*` folder, that is the pages, `renewals.ics`, `_headers`, `robots.txt` and `_redirects`. For example, copy them into a clean folder and deploy that, or let a CI job build into a fresh folder and upload everything in it but the marker.

### One host, one audience

Serve the site from one host, behind a sign-in that lets in only the people who may see everything, on the whole address: whoever passes sees all of it. There is no stricter path and no second audience. Without the proxy, anyone with the address can read the catalogue. The old two-site addresses redirect: `/full` and `/full/*` go to the same path at the root with 301, through `_redirects` on Cloudflare Pages and Netlify; on another host, add the same redirect there (the Caddy example does).

**Trailing slash.** Every page but `404.html` ([hosting](hosting.md#unknown-addresses)) is a folder with an `index.html`, and its links are relative, so a page must be served at its address with a trailing slash. The host must redirect a folder address without it (`/software/slack`) to the address with it (`/software/slack/`), and serve `index.html` for a folder. Cloudflare Pages, Netlify and most static hosts do both by default; for nginx, `try_files $uri $uri/ =404;` does.

**Calendar file.** Serve `renewals.ics` with the type `text/calendar` (check how your host types `.ics` files). It is for download and import only: calendar services fetch a subscribed feed from their own servers, without the reader's sign-in, so the proxy in front of the site refuses them and a subscription to it cannot work. Do not publish the file outside the proxy to make it subscribable; it holds costs.

**Hosting recipes.** [docs/hosting.md](hosting.md) covers Cloudflare Pages with Access on every project address, and a generic Caddy proxy in front of oauth2-proxy. Set up access control before the first deployment. The [catalogue repository template](../examples/catalogue-repository/) builds and deploys only the publishable entries.
