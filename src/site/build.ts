/** Build the one site of a catalogue into a staging folder: the internal building block of
 * `stackledger build` (design D1, D2, D8; ADR 13).
 *
 * What: prepareBuild(folder or loaded folder, staging, date) validates the catalogue, builds the site
 * from the `full` view (one SiteData, working copy and cache) and writes:
 *   <staging>/site/   the site's entries: pages, `_astro/`, `renewals.ics`, `_headers`, `robots.txt`, `_redirects`
 *   <staging>/root/.stackledger-build   the marker, published last
 *   <staging>/entries   the names of the entries of site/, one per line, for the manual restore
 * Nothing is written outside `staging`. The `staff` view is not built: no site comes from it.
 *
 * The command (src/site/command.ts) checks the options and the output folder, creates `staging` as
 * `<out>/.stackledger-tmp-*`, publishes the entries (src/site/publish.ts) and writes the report;
 * PreparedBuild carries the catalogue counts, the page counts and the full map's diagnostic lines.
 *
 * How Astro runs (proven by docs/spikes/2026-10-20-astro-build/): from a writable copy of the shipped
 * `site/` folder with the current directory set to it, `outDir` inside it, every dependency bundled
 * into the render step, packages resolved from this package through a Vite plugin, caches in staging
 * and telemetry off, and a server that names no host (the Fonts API's) bound to 127.0.0.1 while
 * Astro builds (loopback.ts). process.chdir makes this one build at a time per process.
 *
 * Fonts: Astro's Fonts API (local provider, files copied from the @fontsource packages) writes its CSS
 * in inline <style> elements; moveFontCss (relative.ts) moves exactly that CSS into `_astro/fonts.css`
 * before the scan, so the pages keep the fixed policy with no inline style.
 *
 * What can go wrong: an Astro or Vite upgrade that emits a URL form relative.ts does not handle, font
 * CSS outside what moveFontCss accepts, or inline code, fails the build before anything is published.
 */
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadFolder, type Loaded } from '../source.js';
import { validateLoaded, type Catalogue } from '../validate.js';
import { siteColorNames } from '../schema.js';
import { mapNotes } from '../map/command.js';
import { buildSiteData, CALENDAR_FILE, type SiteData } from './data.js';
import { ownerNames } from './owners.js';
import { HEADERS, MARKER, MARKER_NAME, POLICY, REDIRECTS, ROBOTS } from './policy.js';
import { ENTRIES_NAME, ROOT_NAME, SITE_NAME } from './staging.js';
import { listFiles, moveFontCss, relativise, scan } from './relative.js';
import { withLoopbackServers } from './loopback.js';
import { buildOverview } from './overview.js';
import { buildSkillsData } from './skills-data.js';
import { buildHome } from './home.js';
import { skillsReport } from './skills-build.js';
import { withProjectJourneys } from './project-journeys.js';
import { withSoftwareLinks } from './software-links.js';
import { buildNamedMaps, namedLinesByRef } from './named-maps.js';
import { buildProducts, itemLinkUrls, withProductOfComponents, withShippedBy } from './products.js';
import { buildProcesses, withProcessesOfComponents, withProcessesOfProducts, withUsedInOfSkills } from './processes.js';
import type { SkillSet } from '../skills/source.js';
import { itemsOf } from '../skills/refs.js';

const require = createRequire(import.meta.url);
const thisFile = fileURLToPath(import.meta.url);
const packageRoot = fileURLToPath(new URL('../../', import.meta.url));
const siteSource = join(packageRoot, 'site');

/** The families the site ships, delivered by Astro's Fonts API with its local provider (catalogue-site,
 * Font delivery; design §1), from the @fontsource packages (SIL Open Font License 1.1): IBM Plex Sans
 * for text, labels, the map and the diagrams, IBM Plex Serif for headings and the wordmark, IBM Plex
 * Mono for code. Each family sets one CSS variable the site's
 * CSS reads; site/src/layouts/Base.astro chooses the preloads. The fallbacks are the design system's
 * `site.font.*` generic families. */
interface FontFamily {
  name: string;
  cssVariable: '--font-primary' | '--font-secondary' | '--font-mono';
  pkg: string;
  /** The file names' prefix in the package's files/ folder. */
  slug: string;
  faces: readonly (readonly [number, 'normal' | 'italic'])[];
  fallback: 'sans-serif' | 'serif' | 'monospace';
}
const FONT_FAMILIES: readonly FontFamily[] = [
  { name: 'IBM Plex Sans', cssVariable: '--font-primary', pkg: '@fontsource/ibm-plex-sans', slug: 'ibm-plex-sans',
    faces: [[400, 'normal'], [600, 'normal'], [700, 'normal']], fallback: 'sans-serif' },
  { name: 'IBM Plex Serif', cssVariable: '--font-secondary', pkg: '@fontsource/ibm-plex-serif', slug: 'ibm-plex-serif',
    faces: [[700, 'normal'], [700, 'italic']], fallback: 'serif' },
  { name: 'IBM Plex Mono', cssVariable: '--font-mono', pkg: '@fontsource/ibm-plex-mono', slug: 'ibm-plex-mono',
    faces: [[400, 'normal']], fallback: 'monospace' },
];
const fontFile = (family: FontFamily, [weight, style]: readonly [number, string]) => `${family.slug}-latin-${weight}-${style}.woff2`;
/** Every font file the fonts configuration names, as [package, file in its files/ folder]. */
export const FONT_FILES: readonly [string, string][] = FONT_FAMILIES.flatMap(family => family.faces.map(face => [family.pkg, fontFile(family, face)] as [string, string]));

/** Test seams of one build, passed only by test/integration/build-with-faults.mjs; src/cli.ts passes
 * none. `fontFile` gives the installed path of a font file (default: resolved from this package);
 * `afterAstro` sees each site folder right after Astro wrote it, before the font CSS is moved. */
export interface BuildHooks {
  fontFile?(pkg: string, file: string): string;
  afterAstro?(siteDir: string): void;
}

/** The installed path of one font file; a missing file fails the build naming it (Missing font file). */
function fontSource(pkg: string, file: string, hooks: BuildHooks): string {
  let path: string | undefined;
  try {
    path = hooks.fontFile ? hooks.fontFile(pkg, file) : require.resolve(`${pkg}/files/${file}`);
  } catch {
    path = undefined;
  }
  if (path === undefined || !existsSync(path)) throw new Error(`Font file ${pkg}/files/${file} is missing from the installed packages`);
  return path;
}

const HEX_COLOUR = /^#[0-9a-fA-F]{6}$/;

/** Every Astro preference a build reads, answered in the working copy (see prepareWorkingCopy). */
const ASTRO_PREFERENCES = { devToolbar: { enabled: false } };

export interface BuiltSite { dir: string; pages: number }
/** `notes` are the map's diagnostic lines, as `stackledger map` writes them. */
export interface PreparedBuild { catalogue: Catalogue; site: BuiltSite; root: string; notes: string[] }

export function packageVersion(): string {
  return (JSON.parse(readFileSync(join(packageRoot, 'package.json'), 'utf8')) as { version: string }).version;
}

/** The light-theme overrides from spec.site.colors; only #RRGGBB values reach the stylesheet. */
export function overrideCss(colors: SiteData['colors']): string {
  const lines = siteColorNames.flatMap(name => {
    const value = colors[name];
    if (value === undefined) return [];
    if (!HEX_COLOUR.test(value)) throw new Error('Site colours must be #RRGGBB');
    return [`  --color-${name}: ${value};`];
  });
  const header = '/* Generated by stackledger from spec.site.colors: light theme only. */\n';
  return lines.length ? `${header}:root {\n${lines.join('\n')}\n}\n` : header;
}

/** cpSync keeps the modes of a read-only install; Astro must write .astro/ and staging must be removable. */
function makeWritable(dir: string): void {
  chmodSync(dir, 0o755);
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) makeWritable(full);
    else if (entry.isFile()) chmodSync(full, 0o644);
  }
}

function prepareWorkingCopy(staging: string, data: SiteData, hooks: BuildHooks): string {
  const work = join(staging, 'work');
  cpSync(siteSource, work, { recursive: true });
  makeWritable(work);
  mkdirSync(join(work, 'src', 'data'), { recursive: true });
  writeFileSync(join(work, 'src', 'data', 'site.json'), JSON.stringify(data) + '\n');
  writeFileSync(join(work, 'src', 'data', 'policy.json'), JSON.stringify(POLICY) + '\n');
  writeFileSync(join(work, 'src', 'styles', 'override.css'), overrideCss(data.colors));
  // Astro reads its preferences from the project's .astro/settings.json before the user's home
  // folder; answering here keeps the build from touching $HOME (refused under the permission model).
  mkdirSync(join(work, '.astro'), { recursive: true });
  writeFileSync(join(work, '.astro', 'settings.json'), JSON.stringify(ASTRO_PREFERENCES) + '\n');
  mkdirSync(join(work, 'src', 'fonts'), { recursive: true });
  // The Fonts API reads them by paths relative to the project root (astroConfig), so the family names it
  // generates, the font CSS and the pages do not depend on where the working copy is.
  for (const [pkg, file] of FONT_FILES) cpSync(fontSource(pkg, file, hooks), join(work, 'src', 'fonts', file));
  // The design system's variables (--ds-*), read by tokens.css.
  cpSync(require.resolve('@brunosouzas/signwright/tokens.css'), join(work, 'src', 'styles', 'ds-tokens.css'));
  return work;
}

/** Resolve a bare import that fails from the working copy as if this module imported it (no node_modules link). */
function packageResolver() {
  return {
    name: 'stackledger:package-resolver',
    enforce: 'pre' as const,
    async resolveId(this: { resolve: (source: string, importer: string | undefined, options: object) => Promise<unknown> }, source: string, importer: string | undefined, options: object) {
      if (source.startsWith('.') || source.startsWith('/') || source.startsWith('\0') || source.includes(':')) return null;
      const own = await this.resolve(source, importer, { ...options, skipSelf: true });
      return own ?? this.resolve(source, thisFile, { ...options, skipSelf: true });
    },
  };
}

/** One family of the fonts configuration, as astroConfig gives it to Astro's Fonts API. */
export interface FontConfig {
  name: string;
  cssVariable: string;
  provider: { name: string };
  fallbacks: string[];
  options: { variants: { weight: number; style: string; src: string[] }[] };
}

/** The Astro configuration of one build. Exported for test/unit/site-fonts.test.ts: the fonts use only
 * the local provider and root-relative paths, so the build makes no network call for them. Astro's
 * own `security.csp` stays off: the site writes its own policy meta, and the scan requires one. */
export async function astroConfig(staging: string, work: string): Promise<{ fonts: FontConfig[] } & Record<string, unknown>> {
  const { fontProviders } = await import('astro/config');
  const fonts = FONT_FAMILIES.map((family): FontConfig => ({
    name: family.name,
    cssVariable: family.cssVariable,
    provider: fontProviders.local(),
    fallbacks: [family.fallback],
    options: { variants: family.faces.map(face => ({ weight: face[0], style: face[1], src: [`./src/fonts/${fontFile(family, face)}`] })) },
  }));
  return {
    root: work,
    configFile: false as const,
    mode: 'production',
    logLevel: 'error' as const,
    output: 'static' as const,
    trailingSlash: 'always' as const,
    outDir: join(work, 'dist'),
    cacheDir: join(staging, 'cache', 'astro'),
    integrations: [],
    fonts,
    devToolbar: { enabled: false },
    prefetch: false,
    build: { format: 'directory' as const, inlineStylesheets: 'never' as const },
    vite: {
      cacheDir: join(staging, 'cache', 'vite'),
      build: { assetsInlineLimit: 0, modulePreload: false },
      // Bundle every dependency into the render step, so a package of the same name hoisted
      // elsewhere in the tree (cookie 0.7 from the MCP SDK) is never picked up instead of Astro's.
      ssr: { noExternal: true },
      environments: { prerender: { resolve: { noExternal: true } } },
      plugins: [packageResolver()],
    },
  };
}

/** Build the site; `calendar` is written as renewals.ics before the scan, so it is checked and
 * published with the pages. */
async function buildSite(staging: string, data: SiteData, hooks: BuildHooks, calendar: string): Promise<BuiltSite> {
  const work = prepareWorkingCopy(staging, data, hooks);
  // Telemetry must be off before Astro is first loaded.
  process.env.ASTRO_TELEMETRY_DISABLED = '1';
  const config = await astroConfig(staging, work);
  const { build } = await import('astro');
  // Astro writes its prerender bundle inside outDir only when outDir is inside the current directory.
  const previous = process.cwd();
  process.chdir(work);
  try {
    // The Fonts API's prerender server names no host: bind it to 127.0.0.1, not every interface.
    await withLoopbackServers(() => build(config as unknown as Parameters<typeof build>[0]));
  } finally {
    process.chdir(previous);
  }
  const dir = join(staging, SITE_NAME);
  renameSync(join(work, 'dist'), dir);
  writeFileSync(join(dir, CALENDAR_FILE), calendar);
  hooks.afterAstro?.(dir);
  // The Fonts API's inline <style> elements become one stylesheet file, so no page holds inline style.
  const fontProblems = moveFontCss(dir);
  if (fontProblems.length) throw new Error(`The site has style the build does not allow: ${fontProblems.join('; ')}`);
  relativise(dir);
  // The staging folder's absolute path and random name, and the working copy, must not leak into a file.
  const problems = scan(dir, [staging, work, basename(staging)], data.home.links.map(link => link.url), data.map.credit, itemLinkUrls(data));
  if (problems.length) throw new Error(`The site has URL forms or inline code the build does not allow: ${problems.join('; ')}`);
  writeFileSync(join(dir, '_headers'), HEADERS);
  writeFileSync(join(dir, 'robots.txt'), ROBOTS);
  writeFileSync(join(dir, '_redirects'), REDIRECTS);
  return { dir, pages: listFiles(dir).filter(file => file.endsWith('.html')).length };
}

/** Build the site and the marker into `staging`, which must exist and be empty. */
export async function prepareBuild(folder: string | Loaded, stagingPath: string, date: string, version = packageVersion(), skillSet?: SkillSet, hooks: BuildHooks = {}): Promise<PreparedBuild> {
  // Astro compares module paths with process.cwd(), which is always the real path (on macOS the
  // temporary folder /var is a link to /private/var), so the working copy uses the real path too.
  const staging = realpathSync(stagingPath);
  const loaded = typeof folder === 'string' ? await loadFolder(folder) : folder;
  // Skill stops of named maps are checked against the set when one is read (catalogue, Named maps).
  const catalogue = validateLoaded(loaded, skillSet ? itemsOf(skillSet) : undefined);
  const owners = ownerNames(loaded.sources);
  const skills = skillSet ? buildSkillsData(skillSet) : undefined;
  // The site comes from the `full` view only (site-security, One site from the full view).
  const siteData = buildSiteData(catalogue, 'full', version, date, owners);
  // The per-project view needs both the catalogue and the skill set, so it is joined here (project-journeys spec).
  const joined = withProjectJourneys(siteData.data, skills?.data, catalogue.served.components);
  // So do the links between skills and software (skills-software-links).
  const linked = withSoftwareLinks(joined.site, joined.skills);
  // Named maps need both too: a station may be a component or a skill item.
  const named = buildNamedMaps(catalogue, date, skillSet);
  // Item pages list the named-map lines that stop at them (catalogue-site, Named map lines on item pages).
  const namedLines = namedLinesByRef(named.pages);
  const withLines = <T extends { ref: string }>(page: T): T => { const lines = namedLines.get(page.ref.toLowerCase()); return lines ? { ...page, namedLines: lines } : page; };
  // Products and families join the catalogue with the skill set and the named maps (catalogue-site, Products division pages).
  const products = buildProducts(catalogue, owners, named.pages, skillSet, linked.skills);
  const lined = withProductOfComponents({ ...linked.site, components: linked.site.components.map(withLines) }, products);
  const skillsWithLines = withShippedBy(linked.skills ? { ...linked.skills, items: linked.skills.items.map(withLines) } : undefined, products, skillSet);
  // Processes join the catalogue with the skill set (what a step uses) and the products (who follows), so they come last (catalogue-site, Processes division pages).
  const built = buildProcesses({ catalogue, owners, ...(skillSet ? { items: itemsOf(skillSet) } : {}), ...(skillsWithLines ? { skills: skillsWithLines } : {}), components: lined.components });
  const processes = built?.data;
  const withProcesses = withProcessesOfComponents(lined, processes);
  const productsFollowing = withProcessesOfProducts(products, processes);
  const skillsUsed = withUsedInOfSkills(skillsWithLines, processes);
  const joinedData = { ...withProcesses, ...(skillsUsed ? { skills: skillsUsed } : {}), ...(named.pages.length ? { maps: named.pages } : {}), ...(productsFollowing ? { products: productsFollowing } : {}), ...(processes ? { processes } : {}) } as SiteData & { view: 'full' };
  // The home's modules need the report, the map and the skill set (catalogue-site, Home page content).
  const workbench = buildHome({
    report: joinedData.report, deprecated: joinedData.deprecatedUsed, map: joinedData.journeys.length > 0,
    software: { components: joinedData.components.length, licences: joinedData.licences.length, journeys: joinedData.journeys.length },
    licences: joinedData.licences.length, ...(joinedData.skills ? { skills: joinedData.skills } : {}), ...(productsFollowing ? { products: productsFollowing } : {}), ...(processes ? { processes } : {}), links: joinedData.home.links,
  });
  // The overview pages read what every join added (catalogue-site, Software overview page; skills-site, Skills overview page).
  const overview = buildOverview(joinedData);
  const data: SiteData = { ...joinedData, workbench, overview };
  const site = await buildSite(staging, data, hooks, siteData.calendar!);
  writeFileSync(join(staging, ENTRIES_NAME), readdirSync(site.dir).sort().join('\n') + '\n');
  const root = join(staging, ROOT_NAME);
  mkdirSync(root);
  writeFileSync(join(root, MARKER_NAME), MARKER);
  const notes = [...mapNotes(loaded, catalogue, siteData.geometry), ...(skills && skillSet ? skillsReport(skillSet, skills.geometry) : []), ...joined.notes, ...linked.notes, ...named.notes, ...(built?.notes ?? [])];
  return { catalogue, site, root, notes };
}
