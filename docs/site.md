# The catalogue site

> **Planned, not built:** [ADR 13](adr/0013-one-private-site-at-the-root.md) replaces the two sites below with one private site at the root, where whoever has access sees everything, and `/full/` links redirect to it (change `single-site`). This page describes what the build does today.

`stackledger build` turns a catalogue folder into two static websites: `full/` for the people allowed to see costs and contracts (owners and finance), and `staff/` for everyone else. In the personal mode (`spec.sites: [full]` in the [Settings document](catalogue-format.md#settings-and-views)), when you are the only reader, it builds only `full/`. Each is a complete site built only from its view ([ADR 7](adr/0007-two-views-built-as-separate-sites.md)), meant to be served behind an identity-aware proxy ([ADR 6](adr/0006-authentication-at-an-identity-aware-proxy.md)).

## Build

From this checkout, with Node.js 22.12 or later:

```sh
npm ci
npm run build
node dist/cli.js build examples/northwind --out ./public --date 2027-06-01
```

`stackledger build <folder> --out <dir> [--date YYYY-MM-DD] [--skills <folder>]...` writes `<dir>/full/`, `<dir>/staff/`, `<dir>/_headers`, `<dir>/robots.txt`, `<dir>/_redirects` and the marker `<dir>/.stackledger-build`. In the personal mode there is no `staff/`, and one left by an earlier build is removed with the rest of that build. `_redirects` sends `/` to `/staff/`, or to `/full/` in the personal mode, as `/ /staff/ 302` (the Cloudflare Pages and Netlify format). `--date` sets the map date and the report date of the `full` site (renewals within 30 days are ringed on the map; the Reports page and `renewals.ics` cover the 90 days from it); the default is the machine's local date. The `staff` site never depends on the date.

| Exit | When |
| --- | --- |
| 0 | The sites are published. A catalogue with errors still builds from what the views serve. |
| 1 | An internal failure. Nothing published changed: the previous build, if any, is still there byte for byte. The exceptions are a failed undo and a staging folder an earlier failed undo left behind: stderr names the staging folder, and [Restoring after a failed publication](#restoring-after-a-failed-publication) says what to do. |
| 2 | A usage or folder problem: `--help` aside, a missing folder or `--out`, an unknown option, an impossible date, more than one folder, a catalogue folder that is missing, not a folder or unreadable, an `--out` that is a file, or a `.stackledger-tmp-*` entry in it that is a symbolic link or a file. Nothing is created or changed. |

The output folder is refused (exit 2) when, after resolving symbolic links, it is the catalogue folder, inside it, contains it, or is a non-empty folder without the marker of an earlier build. The marker counts only as a regular file (not a link or a folder) holding exactly the text stackledger writes. The folder is also refused when `full`, `staff`, `_headers`, `robots.txt`, `_redirects` or the marker is a symbolic link: the build never renames or removes through a link. A missing output folder is created. Building again into the same folder replaces the previous build completely.

stderr holds the report, in this order: the catalogue's error and warning counts with a hint to run `stackledger validate` (only when there is at least one), the map's suggested positions, unrouted hops and unused layout as [`stackledger map`](map.md) writes them for the `full` view, the skill set's lines (see [Skills](#skills)), one line per site built with its folder and page count, and a reminder that the folders must be served behind an identity-aware proxy.

**What it writes.** Only inside `--out`. Astro runs from a copy of the site project in a staging folder `--out/.stackledger-tmp-*`, with every cache there too; nothing is written to the catalogue, the installed package, the system temporary folder or your home folder, and there is no telemetry. The build connects to no host; Astro's Fonts API opens a server during the build, which stackledger binds to loopback (127.0.0.1). You can check it with the Node.js permission model (Node 22.13 or later):

```sh
node --permission --allow-fs-read=/path/to/catalogue --allow-fs-read=/path/to/stackledger \
  --allow-fs-read=/path/to/out --allow-fs-write=/path/to/out \
  --allow-addons --allow-child-process --allow-worker \
  /path/to/stackledger/dist/cli.js build /path/to/catalogue --out /path/to/out
```

Create `/path/to/out` first and give real paths (without symbolic links): the build reads back what it writes in the staging folder, and the permission model checks paths as written.

From Node 25 (not 22 or 24), the permission model also restricts the network, so add `--allow-net` for that server. It allows every connection, so it no longer checks the network claim; stackledger's own tests add a trap that refuses any host other than loopback and reports any server bound elsewhere (`test/helpers/net-trap.mjs`).

**Atomic replace.** Both sites are fully built in the staging folder before anything published changes. Then each entry (`staff`, `full`, `_headers`, `robots.txt`, `_redirects`, `.stackledger-build`) is swapped by renames: the previous entry moves into the staging folder's `old/`, created just before the first rename, and the new one moves into place. A personal build has no new `staff`: it writes an empty `full-only` file in the staging folder, and an earlier `staff` only moves into `old/`. The rename of the marker is the commit point. A failure before it undoes every rename, so the previous build stays as it was. After the commit the replaced entries and the staging folder are removed; a failure there is only a warning.

**Interrupted publication.** A staging folder without `old/` never touched a published entry (a build that crashed or failed before publishing): the next build removes it. A staging folder with `old/` may hold the only copy of the previous build, after a failed undo (for example a folder made read-only during the build) or a process killed during publication. stackledger never moves those entries back by itself: while such a folder exists, every build exits 1, names it and changes nothing, until you restore by hand as described below. Automatic recovery was tried and dropped, because trusting what a staging folder says about itself could move or delete the published site.

**Deterministic.** The same catalogue, skill files, `--date` and stackledger version produce byte-identical files, whatever the order of files and documents in the catalogue folder, and wherever the catalogue and skills folders are on disk.

### Skills

With a skill set, both sites get the Skills pages ([docs/skills.md](skills.md#skills-on-the-site)). The folders in use are the `--skills` folders, as given, when there is at least one; otherwise `spec.skills.folders` of a `Settings` without errors, each resolved from the catalogue folder; otherwise there is no skill set. The set is read as `stackledger skills validate` reads it.

| Exit | When |
| --- | --- |
| 0 | Built, also when the set has errors: the items that failed their own checks are left out, and the report says how many problems there are. |
| 1 | Nothing published changes: a `Settings` with an error that sets `spec.skills` (without `--skills`); a skills folder in which nothing is found; two items of one kind with the same page name (stderr names both files). |
| 2 | Nothing is created: an empty `--skills`; a skills folder in use that is missing, not a folder or unreadable (named as written, with `spec.skills.folders` when it comes from there); an output folder that is or contains a skills folder or any file the set was read from (the skills map file and ignore files included, through links too), or is inside a skill folder or a skills folder's top-level `agents/`. Elsewhere inside a skills folder is fine: `stackledger build catalog --skills . --out public` at the top of a repository works. |

All exit-2 checks come before the exit-1 ones, and all of them before anything is written. A `Settings` file that cannot be parsed at all gives no skill set and one report line, so a catalogue that built before still builds.

The report adds, after the map's lines: `Skills: <n> skills, <n> playbooks, <n> agents, <n> rules`; a line with the set's errors and warnings and a hint to run `stackledger skills validate`, when there are any; then the skills map's suggested positions and unrouted hops, each station written as the key to paste into `stackledger-skills.yaml` (`skill:writer: [2, 0]`).

### Restoring after a failed publication

When a build says a staging folder `<out>/.stackledger-tmp-…` was kept, or refuses an output folder because of one, put the output folder back by hand. Nothing else runs meanwhile: each build refuses that output folder and changes nothing. Below, `<out>` is the output folder and `<staging>` the staging folder the message names.

1. Look for `<staging>/root/.stackledger-build`. If it is **not** there, the publication had reached its commit point: `<out>` already holds the new build, and `<staging>/old/` only the build it replaced. Go to step 4.
2. Otherwise the publication stopped before its commit point. For each entry below whose new version is **no longer** in the staging folder, the entry of that name in `<out>` belongs to the failed build: delete it.

   | Entry in `<out>` | Its new version in the staging folder |
   | --- | --- |
   | `staff` | `<staging>/site-staff` |
   | `full` | `<staging>/site-full` |
   | `_headers` | `<staging>/root/_headers` |
   | `robots.txt` | `<staging>/root/robots.txt` |
   | `_redirects` | `<staging>/root/_redirects` |

   When `<staging>/full-only` exists, the failed build was a personal one and never had a staff site: skip the `staff` row, and keep any `staff` in `<out>`.

3. Move every entry of `<staging>/old/` (`ls -A` shows `.stackledger-build` too) back into `<out>`, keeping its name, for example `mv "<staging>/old/full" "<out>/full"`.
4. Delete the staging folder: `rm -rf "<staging>"` (it removes symbolic links inside without following them).
5. Run the build again.

After step 3, `<out>` holds the previous build byte for byte; the build tests follow these steps to prove it (`test/manual-restore.ts`).

## Pages

Each site has the same pages, filled from its own view; the `full` site also has the Reports page and the calendar file. The site title in the header (`spec.site.title`, default `stackledger`) opens the home page. The header links two divisions: **Software** (the pages below) and, with a skill set, **Skills** ([its pages](skills.md#what-the-site-shows), the same in both sites). Each division has its own menu under the header: Map, List, Journeys and Reports for Software; List, Map and Rules for Skills.

| Page | Path | Shows |
| --- | --- | --- |
| Home | `/` | A banner with the site title and `spec.site.home.text` (default "Your software and skills, mapped."); a Software card with the view's numbers of components, licences and journeys and links to Map, List, Journeys and, in `full`, Reports; with a skill set, a Skills card with its counts and links; then, when `spec.site.home.links` is set, **Links**: the links with `icon` as a row of icons (no title text, no description), then the others as a list (title, description, URL), each group in the order given; every link opens in a new tab, and says so to screen readers (see the security rules below). The home has no sub-menu. Up to 0.3.0 the map was at `/`. |
| Map | `/map/` | The metro map in the page's theme, over the catalogue's `spec.map.backdrop` ([backdrop](map.md#backdrop); the skills map stays flat; over a city, the line "Map data © OpenStreetMap contributors" right under the frame, linking to the OpenStreetMap copyright page in a new tab, in the backdrop credit colour and at least 12 pixels high), never larger than drawn (one map unit per pixel; smaller when the page is narrower), in a frame as wide as the map and centred, with zoom in, zoom out, reset and drag to pan; a zone filter; the lines as buttons under the map (choose one to dim the others, choose it again to restore); the map symbols. Each station opens its item page by click, or by focus and Enter. |
| Software list | `/software/` | Every component and licence in one table: name, kind, type, lifecycle or status, owner and zone, sorted by reference. Search (any shown cell, ignoring case) and filters work on the table itself. |
| Component | `/software/<name>/` | Title, name, description, type, lifecycle, owner, zone and tags; its licences with the licence fields of the view; the journeys that stop at it; a neighbourhood diagram (what it depends on, what depends on it) with the same items as text links; the impact of removing it; references that match nothing. |
| Licence | `/licences/<name>/` | Title, name, owner and the licence fields of the view; the components that use it; the impact of removing it. |
| Journeys | `/journeys/` | Every drawn line in line order, with badge, title and number of stops. |
| Journey | `/journeys/<name>/` | A strip diagram of the line's stops in order, with the badges of other lines at interchanges, and the same stops and lines as text links. |
| Reports (`full` only) | `/reports/` | Renewals in the next 90 days, overdue renewals and unknown dates; recurring cost per month and per year for each currency, with the number of incomplete licences; the same totals by owner, by payer and by zone; one-off costs, planned purchases and incomplete licences; a link to `renewals.ics`. Each licence links to its page. The rules are in [docs/reports.md](reports.md). |
| Calendar (`full` only) | `/renewals.ics` | The renewals of the Reports page as an iCalendar file to download and import ([docs/reports.md](reports.md#the-calendar-file)). |

`<name>` is the item's `metadata.name` in lower case. The diagrams are SVG drawn by stackledger itself, in the map's style. Owners show by name when the catalogue has a `Group` or `User` document for them (its `metadata.title`, else `spec.profile.displayName`, else its name); otherwise the reference, such as `group:northwind`, is shown.

Without JavaScript every page still works as a document: the whole map, both legends and the full, unfiltered table are shown; only zoom, filters and search need the page scripts.

### Look and settings

The look follows brunosouzas.com (based on the Astroplate theme, MIT). Its palette and type scale come from the `site` tokens of `@brunosouzas/signwright`: the build copies the package's `tokens.css` into each site, so no stylesheet is fetched. The accent, which is also the focus colour, is stackledger's own brand colour in the package (`--ds-brand-<theme>-stackledger-accent`: `#3B5BDB` light, `#7D8CFF` dark); `spec.site.colors.accent` overrides the light one only. Cards, buttons, line chips and tag chips have the identity's ink frame: a 3px outline, ink (`#121212`) in light and the dark surface's muted colour (`#ADA79D`) in dark, with no shadow and no rim (the design system's shadow and rim width are 0). The text on a primary-coloured button is the page's body colour.

**Fonts.** Source Sans 3 for text, labels, the map and the diagrams, Source Serif 4 for headings and the site title, Source Code Pro for code, as on brunosouzas.com. They are delivered by Astro's Fonts API with its local provider, which reads the `@fontsource/source-sans-3`, `source-serif-4` and `source-code-pro` files (SIL Open Font License 1.1) shipped in the package, so the build makes no network call. The Fonts API names each family `<name>-<hash>` and defines `--font-primary`, `--font-secondary` and `--font-mono`; the site's CSS reads only those. It writes its CSS in inline `<style>` elements; the build moves that CSS, and only that (its `:root` font variables and `@font-face` rules), into one file `_astro/fonts.css`, which every page links where the first element was, so the pages keep the fixed policy below with no inline style. Any other `<style>`, font CSS that differs between two pages, a page without it or a missing font file fails the build before anything is published. Only Source Sans 3 400 and Source Serif 4 700 are preloaded; the other faces load when a page uses them (about 73 KB of fonts on the home, up to about 103 KB on the map page). The map and the diagrams name the design system's plain family (`'Source Sans 3'`) in their SVG; a site rule points them at the shipped face, while `stackledger map` and the README images keep the plain name.

**Marks and art.** The header's site title is the wordmark: Source Serif 4, italic, 700. The favicon is the family mark of `@brunosouzas/signwright` (`scripts/favicon.json`, `brand: stackledger`): a cream tile with stackledger's lowercase blue `s` and the parent's orange moon, the same in both themes. The mark beside the site title in the header is that same file, decorative (empty `alt`). The ledger page (`ledgerMark`) stays only in the home banner and the maps. The footer, after the view and the stackledger version, shows the parent brand's endorsement: the package's `symbol` (`symbol-light.svg` or `symbol-dark.svg`, by theme, decorative) and "by Bruno Souza", not a link. Below its title and text, the home shows the package's banner, "From the ledger to the map": stackledger's mark on the left, three of its rows leaving it as orange, blue and ink metro lines that cross at an interchange and run to Sinal at the end of the line, on the cream page, with no words and no motion, the same in both themes (`site/public/home-banner.svg`). A home link with `icon` is the package's link icon alone (`link-icons/<icon>-light.svg` or `-dark.svg`, by theme), 2rem (32 pixels on wide pages, about 26 under 768 pixels, where the root text is smaller), in a row of separate anchors before the other links; its title is the anchor's accessible name, not shown as text. These images are static files in `site/public/`, written by `scripts/site-art.mjs` from the package and checked by tests against it; none holds a `style` element. The map and the diagrams use the style of the site's illustrations (ink outlines and casings, see [the map](map.md#routes-and-themes)). A theme switch in the header follows the system's light or dark setting until the reader chooses, then remembers the choice in the browser for every page of that site; it shows the package's sun and moon icons. The zoom buttons of the maps and the renewal calendar button of the Reports page start with the package's interface icons (`uiIcon`), inlined in the page so they take the button's text colour, also on hover. `spec.site` in the `Settings` document sets the site title and up to four light-theme colours; see [the catalogue format](catalogue-format.md#settings-and-views).

**Known limitation:** a remembered theme is applied by a script file after the page starts to load (the policy forbids inline scripts), so a page can show the system theme for a moment before switching.

## Security

- One fixed Content Security Policy on every page, in a `meta` element and in `_headers`: `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'` (plus `frame-ancestors 'none'` in `_headers`). Pages have no inline script or style, no `style` attribute and no event-handler attribute. No page links another site except the home's **Links** and, over a city backdrop, the map page's OpenStreetMap credit (`https://www.openstreetmap.org/copyright`): the home links' URLs are checked by `stackledger validate` (`http://` or `https://`, a host, no user name or password), each such anchor opens in a new tab (`target="_blank"`) with `rel="noopener noreferrer"`, so the other page gets no handle on the site's tab, and its accessible name ends with " (opens in a new tab)" (in `aria-label` for an icon link, in visually hidden text otherwise, so nothing changes on screen; WCAG technique G201); every link inside the site opens in the same tab; `Referrer-Policy: no-referrer` keeps the site's address out of the other site's logs. The build fails if such a URL shows up anywhere else.
- Every URL is relative and stays inside its site, so the same files work under any path prefix. No font, script or image comes from another site; there are no analytics.
- `noindex, nofollow` on every page, `X-Robots-Tag` in `_headers`, and a `robots.txt` that disallows everything, at the root of the output and in each site.
- The `staff` site is built first, from the staff view only: no file of it contains a hidden field's value. It has no Reports page, no calendar file and no link to either.
- Catalogue text is escaped everywhere; titles such as `<img onerror=…>` show as text.
- The build writes only inside the output folder and never renames or removes through a symbolic link: entries are looked at with `lstat`, and a staging folder is removed only when it is a real folder. Node.js cannot hold a folder open, so the build works with paths: it records the output folder's real path and identity (device and inode) once the folder is checked, compares them again immediately before it creates the staging folder, before each rename (an undo's included) and before each removal, and stops with exit 1, changing nothing more, when they differ. **Trust assumption:** no other process renames or replaces the output folder or its parents during a build. A swap between a check and the change right after it, or while the sites are being prepared in the staging folder, is outside what the build can detect; this is the same trust you give any program you run as yourself.

## Publishing the output

The output folder holds more than the two sites while a build runs: the build prepares everything in a staging folder `.stackledger-tmp-*` inside it, and that staging folder holds `full` view files outside the protected `/full/` path.

- Never serve the output folder while a build runs, and never serve the output folder itself.
- Publish only these entries of the output folder: `full/`, `staff/` (not in the personal mode), `_headers`, `robots.txt` and `_redirects`, and only after the command exits with code 0. For example, copy them into a clean folder and deploy that, or let a CI job build into a fresh folder and upload only those entries.

### One host, two audiences

In the corporate mode, serve both sites from one host, with a stricter rule on `/full/`:

| Path | Who | Site |
| --- | --- | --- |
| `/full/*` | Owners and finance | the `full` view: costs, renewals, payers, seats, password-manager references, notes |
| `/staff/*` (and the rest of the host) | Everyone in the company | the `staff` view |

In the personal mode there is only `/full/*`, for you. Without the proxy, anyone with the address can read the catalogue. The host has no page at `/`: Cloudflare Pages and Netlify follow `_redirects` to `/staff/` (or `/full/`); on another host, add the same redirect there.

**Trailing slash.** Every page is a folder with an `index.html`, and its links are relative, so a page must be served at its address with a trailing slash. The host must redirect a folder address without it (`/staff/software/slack`) to the address with it (`/staff/software/slack/`), and serve `index.html` for a folder. Cloudflare Pages, Netlify and most static hosts do both by default; for nginx, `try_files $uri $uri/ =404;` does.

**Calendar file.** Serve `renewals.ics` with the type `text/calendar` (check how your host types `.ics` files). It is for download and import only: calendar services fetch a subscribed feed from their own servers, without the reader's sign-in, so the proxy in front of `/full/` refuses them and a subscription to it cannot work. Do not publish the file outside the proxy to make it subscribable; it holds costs.

**Hosting recipes.** [docs/hosting.md](hosting.md) covers Cloudflare Pages with Access on every project address, and a generic Caddy proxy in front of oauth2-proxy. Set up access control before the first deployment. The [catalogue repository template](../examples/catalogue-repository/) builds and deploys only the publishable entries.
