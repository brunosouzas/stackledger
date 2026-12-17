/** The Skills section of the built sites (skills-site spec; catalogue-site, Layout: Skills link). Build
 * first with npm run build. Each build runs the real CLI in a child process into one temporary folder,
 * removed after the file. Catalogues and skill sets are fictitious Northwind ones.
 */
import { afterAll, beforeAll, expect, test } from 'vitest';
import { execFile } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { component, licence, line, process as processDocument, set, settings, system } from '../unit/helpers.js';
import { yaml } from './mcp-helpers.js';
import { cli, root } from './helpers.js';
import { agent, playbook, skill } from '../skills-helpers.js';
import { siteIcons } from '../../src/site/ui-icons.js';

const DATE = '2027-06-01';
interface Result { status: number; stderr: string }
const run = (args: string[], cwd = root): Promise<Result> => new Promise(resolve => {
  execFile(process.execPath, [cli, 'build', ...args], { cwd, env: { ...process.env, NODE_OPTIONS: '' }, timeout: 180_000, maxBuffer: 64 * 1024 * 1024 },
    (error, _stdout, stderr) => resolve({ status: error ? (typeof error.code === 'number' ? error.code : -1) : 0, stderr }));
});
function writeFolder(path: string, files: Record<string, string>): string {
  mkdirSync(path, { recursive: true });
  for (const [file, content] of Object.entries(files)) { mkdirSync(dirname(join(path, file)), { recursive: true }); writeFileSync(join(path, file), content); }
  return path;
}
/** Every file below `dir`, relative, `/`-separated. */
const files = (dir: string) => readdirSync(dir, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile())
  .map(entry => join(entry.parentPath, entry.name).slice(dir.length + 1).split('\\').join('/'));
const html = (out: string, path: string) => readFileSync(join(out, path, 'index.html'), 'utf8');
const main = (text: string) => /<main[\s\S]*<\/main>/.exec(text)![0];
const stops = (name: string, names: string[]) => set(line(name), 'spec.stops', names.map(item => `component:${item}`));
const catalogueFiles = (extra: unknown[] = []) => ({ 'catalog-info.yaml': yaml(component('editor'), component('forge'), stops('ship', ['editor', 'forge']), ...extra) });

const RLO = '\u202E';
const HOSTILE_HTML = '<img src=x onerror=alert(1)>';
const HOSTILE_SCRIPT = '</script><script>alert(1)</script>';
let base = '';
let catalogue = '';
let out = '';
let plain = '';

beforeAll(async () => {
  base = realpathSync(mkdtempSync(join(tmpdir(), 'stackledger-site-skills-')));
  catalogue = writeFolder(join(base, 'catalogue'), catalogueFiles());
  // A skills folder under a home-like path, as a tool folder would be (skills-site, Tool folder in the home folder).
  const kit = writeFolder(join(base, 'home', 'northwind', '.claude', 'skills'), {
    'writer/SKILL.md': skill('writer', { description: `Writes. ${HOSTILE_HTML} ${HOSTILE_SCRIPT} ${RLO}` }),
    'writer/rules.md': `# Rules\n\n## Writing ${RLO}(WR)\n\n- **WR-1** Short ${HOSTILE_SCRIPT} sentences ${RLO}.\n`,
    'developer/SKILL.md': skill('developer'), 'developer/rules.md': '# Rules\n\n## Docs (DOC)\n\n- **DOC-1** Code docs.\n',
    'documentation/SKILL.md': skill('documentation'), 'documentation/rules.md': '# Rules\n\n## Docs (DOC)\n\n- **DOC-1** Docs.\n',
    'reviewer/SKILL.md': skill('reviewer'), 'agents/reviewer.md': agent('reviewer'),
    [`w${RLO}r/SKILL.md`]: skill(`w${RLO}r`),
    'release/SKILL.md': playbook('release', 'writer ghost', 'reviewer'), 'release/rules.md': '# Rules\n\n## Release (REL)\n\n- **REL-1** Review first.\n',
    'stackledger-skills.yaml': `apiVersion: stackledger/v1alpha1\nkind: Line\nmetadata:\n  name: publish\n  title: "Pub${RLO}lish"\nspec:\n  color: "#E4002B"\n  stops: ["playbook:release", "skill:writer", "agent:reviewer"]\n---\napiVersion: stackledger/v1alpha1\nkind: Line\nmetadata:\n  name: solo\n  title: Solo\nspec:\n  color: "#00A651"\n  stops: ["skill:writer", "skill:ghost"]\n---\napiVersion: stackledger/v1alpha1\nkind: Line\nmetadata:\n  name: review\nspec:\n  color: "#0072CE"\n  stops: ["skill:writer", "skill:developer"]\n`,
  });
  out = join(base, 'public');
  plain = join(base, 'plain');
  const [one, two] = await Promise.all([run([catalogue, '--out', out, '--date', DATE, '--skills', kit]), run([catalogue, '--out', plain, '--date', DATE])]);
  expect(one.status, one.stderr).toBe(0); expect(two.status, two.stderr).toBe(0);
}, 240_000);
afterAll(() => { if (base) rmSync(base, { recursive: true, force: true }); });

// catalogue-site, Internal links in the same tab, "Only external anchors open a new tab": the Skills
// pages link only inside the site, so none of their anchors has a target or a new-tab note.
test('Only external anchors open a new tab (Skills pages)', () => {
  {
    const htmlFiles = files(out).filter(file => file.endsWith('.html'));
    expect(htmlFiles.filter(file => file.startsWith('skills/')).length).toBeGreaterThan(0);
    for (const file of htmlFiles) {
      const text = readFileSync(join(out, file), 'utf8');
      for (const [anchor] of text.matchAll(/<a\b(?:"[^"]*"|'[^']*'|[^>"'])*>/g)) expect(anchor, file).not.toMatch(/\starget\s*=/);
      expect(text, file).not.toContain('opens in a new tab');
    }
  }
});

/** The tab bar's tabs of a page: title, target and whether it is marked. */
const tabs = (text: string) => [...(/<ul class="tabs">([\s\S]*?)<\/ul>/.exec(text)![1]!).matchAll(/<a class="tab" href="([^"]*)"( aria-current="page")?>\s*([^<]*?)\s*<\/a>/g)]
  .map(match => `${match[3]} ${match[1]}${match[2] ? ' *' : ''}`);
test('Skills link', () => {
  {
    for (const page of ['', 'software/editor', 'skills', 'skills/writer']) {
      const header = /<header[\s\S]*?<\/header>/.exec(html(out, page))![0];
      expect(header, page).toMatch(/href="(?:\.\.\/)*overview\/skills\/"[^>]*>\s*Skills\s*</);
    }
    expect(html(plain, '')).not.toMatch(/skills\//);
    expect(tabs(html(plain, 'map')).map(tab => tab.split(' ')[0])).toEqual(['Overview', 'Software']);
  }
});
// catalogue-site "Tab bar".
test('Tabs with a skill set', () => {
  expect(tabs(html(out, 'software/editor'))).toEqual(['Overview ../../', 'Software ../../overview/software/ *', 'Skills ../../overview/skills/']);
  expect(tabs(html(out, 'rules'))).toEqual(['Overview ../', 'Software ../overview/software/', 'Skills ../overview/skills/ *']);
  for (const page of ['', 'map', 'skills', 'rules']) for (const tab of tabs(html(out, page))) expect(tab, page).not.toMatch(/^(?:Products|Processes) /);
});
// catalogue-site, Layout and Home page, with a skill set.
test('Default title (Skills pages)', () => {
  {
    for (const page of ['skills', 'skill-map', 'rules', 'skills/writer']) {
      const text = html(out, page);
      expect(text, page).toMatch(/<title>[^<]* \| stackledger<\/title>/);
      expect(text, page).toMatch(/<a class="wordmark" href="[^"]*"><img class="themed-light" src="(?:\.\.\/)*signature-light\.svg" alt="" width="28" height="28"><img class="themed-dark" src="(?:\.\.\/)*signature-dark\.svg" alt="" width="28" height="28">stackledger<\/a>/);
    }
  }
});
test('Title opens the home', () => {
  {
    expect(html(out, 'skills')).toContain('<a class="wordmark" href="../">');
    expect(html(out, 'software/editor')).toContain('<a class="wordmark" href="../../">');
    expect(html(out, '')).toContain('<a class="wordmark" href="./">');
  }
});
test('Home without skills', () => {
  {
    const home = main(html(plain, ''));
    expect(home).not.toContain('>Skills<'); expect(home).not.toMatch(/skills\//);
  }
});
test.concurrent('Home counts and links', async () => {
  const counted = writeFolder(join(base, 'home-catalogue'), { 'catalog-info.yaml': yaml(
    set(component('editor'), 'spec.dependsOn', ['resource:licence-editor', 'resource:licence-forge']), component('forge'), component('vault'),
    licence('licence-editor'), licence('licence-forge'), stops('ship', ['editor', 'forge'])) });
  const kit = writeFolder(join(base, 'home-kit'), {
    '.claude-plugin/marketplace.json': JSON.stringify({ name: 'northwind-skills', plugins: [{ name: 'main', source: './plugins/main' }] }),
    'plugins/main/skills/writer/SKILL.md': skill('writer'), 'plugins/main/skills/writer/rules.md': '# Rules\n\n## Writing (WR)\n\n- **WR-1** One.\n- **WR-2** Two.\n- **WR-3** Three.\n',
    'plugins/main/skills/editor/SKILL.md': skill('editor'), 'plugins/main/skills/release/SKILL.md': playbook('release', 'writer editor', 'reviewer'),
    'plugins/main/skills/release/rules.md': '# Rules\n\n## Release (REL)\n\n- **REL-1** Review first.\n', 'plugins/main/agents/reviewer.md': agent('reviewer'),
    'stackledger-skills.yaml': ['draft', 'ship'].map(name => `apiVersion: stackledger/v1alpha1\nkind: Line\nmetadata:\n  name: ${name}\nspec:\n  color: "#E4002B"\n  stops: ["skill:writer", "skill:editor"]\n`).join('---\n'),
  });
  const target = join(base, 'home-out');
  const result = await run([counted, '--out', target, '--date', DATE, '--skills', kit]);
  expect(result.status, result.stderr).toBe(0);
  {
    const home = main(html(target, ''));
    expect(home).toMatch(/3 components, 2 licences and 1 journey\./);
    expect(home).toMatch(/2 skills, 1 playbook, 1 agent and 4 rules; 2 journeys and 1 marketplace\./);
    for (const path of ['map/', 'skills/', 'skill-map/', 'rules/']) expect(home, path).toContain(`href="${path}"`);
    expect(home).toContain('href="reports/"');
    expect(home).toContain('Your software and skills, mapped.');
    // catalogue-site "Workbench module": Module without a state, the skills module.
    const skills = /<article class="module[^"]*" data-module="skills"[\s\S]*?<\/article>/.exec(home)![0];
    expect(skills).not.toContain('state-badge');
    expect(skills).not.toContain('module-state');
  }
}, 180_000);
test('Item pages', () => {
  for (const page of ['skills/writer', 'playbooks/release', 'agents/reviewer']) expect(existsSync(join(out, page, 'index.html'))).toBe(true);
});
// Its own set: `writer` and `Writer` are one folder on a case-insensitive file system (macOS, Windows).
test.concurrent('Name that is not a file name', async () => {
  const kit = writeFolder(join(base, 'upper-kit'), { 'Writer/SKILL.md': skill('Writer') });
  const target = join(base, 'upper-out');
  const result = await run([catalogue, '--out', target, '--date', DATE, '--skills', kit]);
  expect(result.status, result.stderr).toBe(0);
  expect(html(target, 'skills/_577269746572')).toContain('<h1>Writer</h1>');
}, 180_000);
test('Skill and agent with one name', () => {
  expect(existsSync(join(out, 'skills', 'reviewer', 'index.html'))).toBe(true); expect(existsSync(join(out, 'agents', 'reviewer', 'index.html'))).toBe(true);
});
test('No skill set', () => {
  {
    for (const folder of ['skills', 'skill-map', 'rules', 'playbooks', 'agents']) expect(existsSync(join(plain, folder))).toBe(false);
    for (const file of files(plain).filter(file => file.endsWith('.html'))) {
      expect(readFileSync(join(plain, file), 'utf8'), file).not.toMatch(/href="[^"]*(?:skills|skill-map|rules|playbooks|agents)\//);
    }
  }
});
test('Rules page', () => {
  const nav = /<nav class="sub-nav[^"]*" aria-label="Skills">[\s\S]*?<\/nav>/.exec(html(out, 'rules'))![0];
  expect([...nav.matchAll(/<a class="sub-link" href="([^"]*)"[^>]*>\s*([^<]+?)\s*</g)].map(match => `${match[2]} ${match[1]}`)).toEqual(['Overview ../overview/skills/', 'Map ../skill-map/', 'List ../skills/', 'Rules ../rules/']);
  expect([...nav.matchAll(/aria-current="page"[^>]*>\s*([^<]+?)\s*</g)].map(match => match[1])).toEqual(['Rules']);
});
test.concurrent('Relative skills folder', async () => {
  const top = join(base, 'relative');
  writeFolder(join(top, 'northwind-kit'), { 'skills/writer/SKILL.md': skill('writer') });
  writeFolder(join(top, 'work'), {});
  const target = join(base, 'relative-out');
  const result = await run([catalogue, '--out', target, '--date', DATE, '--skills', '../northwind-kit'], join(top, 'work'));
  expect(result.status, result.stderr).toBe(0);
  expect(html(target, 'skills/writer')).toContain('<code>skills/writer/SKILL.md</code>');
  for (const file of files(target)) expect(readFileSync(join(target, file), 'utf8'), file).not.toContain('northwind-kit');
}, 180_000);
/** The page without the site's own images (catalogue-site "Family mark", "Parent brand endorsement"): class, empty alt, the only allowed attributes and a site art src. */
// The not-found page's URLs start at the site root (site-security, Not-found page URLs); every other page's are relative.
const siteImage = (file: string, root = file === '404.html' ? '\\/' : '(?:\\.\\.\\/)*') => new RegExp(`<img class="(?:themed-(?:light|dark)|symbol-mark themed-(?:light|dark)|link-icon themed-(?:light|dark))" src="${root}(?:signature-(?:light|dark)\\.svg|part-(?:light|dark)\\.svg|symbol-(?:light|dark)\\.svg|link-icons\\/(?:github|website|linkedin|email|stackledger)-(?:light|dark)\\.svg)" alt="" width="\\d+" height="\\d+">`, 'g');
const withoutSiteImages = (html: string, file: string) => html.replace(siteImage(file), '');

test('Description with HTML', () => {
  for (const file of files(out).filter(file => file.endsWith('.html'))) expect(withoutSiteImages(readFileSync(join(out, file), 'utf8'), file), file).not.toMatch(/<img\b/);
  expect(html(out, 'skills/writer')).toContain('&lt;img src=x onerror=alert(1)&gt;');
});
test('Hostile script text', () => {
  for (const file of files(out).filter(file => file.endsWith('.html'))) {
    for (const script of readFileSync(join(out, file), 'utf8').match(/<script\b[^>]*>/g) ?? []) expect(script, file).toMatch(/src="[^"]+\.js"/);
  }
});
test('Bidirectional override', () => {
  for (const file of files(out)) expect(readFileSync(join(out, file), 'utf8'), file).not.toContain(RLO);
  expect(existsSync(join(out, 'skills', 'writer', 'index.html'))).toBe(true);
  // The skill named with U+202E has its page at its page file name, and its name and source path lose the character.
  expect(html(out, `skills/_${Buffer.from(`w${RLO}r`).toString('hex')}`)).toContain('<h1>wr</h1>');
});
test('Tool folder in the home folder', () => {
  expect(html(out, 'skills/writer')).toContain('<code>writer/SKILL.md</code>');
  for (const file of files(out)) expect(readFileSync(join(out, file), 'utf8'), file).not.toContain('/home/northwind');
});
test('Shared rule ID', () => {
  const rules = html(out, 'rules');
  const developer = rules.indexOf('href="../skills/developer/"'), documentation = rules.indexOf('href="../skills/documentation/"');
  expect(developer).toBeGreaterThan(-1); expect(documentation).toBeGreaterThan(developer);
  expect(rules.match(/<code>DOC-1<\/code>/g)).toHaveLength(2);
});
test('Rule of a playbook', () => {
  expect(html(out, 'rules')).toMatch(/<code>REL-1<\/code>[\s\S]*?href="\.\.\/playbooks\/release\/"/);
});
// metro-map "Legend of a skills map", as the site shows it: the symbols are listed under the map.
test('Legend of a skills map on the site', () => {
  const symbols = /<ul class="map-symbols">([\s\S]*?)<\/ul>/.exec(html(out, 'skill-map'))![1]!;
  const labels = ['Interchange', 'Number of rules', 'Suggested position'];
  for (const label of labels) expect(symbols).toContain(label);
  expect(labels.map(label => symbols.indexOf(label))).toEqual([...labels.map(label => symbols.indexOf(label))].sort((a, b) => a - b));
  expect(symbols).not.toContain('Licence');
});
// skills-site "Skill line links".
test('Line link with its anchor', () => {
  const lines = /<ul class="line-chips" data-lines>([\s\S]*?)<\/ul>/.exec(html(out, 'skills/writer'))![1]!;
  for (const name of ['publish', 'review']) {
    expect(lines).toContain(`href="../../skill-map/#journey-${name}"`);
    expect(html(out, 'skill-map')).toContain(`<h3 id="journey-${name}">`);
  }
});
test('Line not drawn', () => {
  const lines = /<ul class="line-chips" data-lines>([\s\S]*?)<\/ul>/.exec(html(out, 'skills/writer'))![1]!;
  expect(lines).toContain('<li data-undrawn><span class="muted">Solo (not drawn)</span></li>');
  expect(lines).not.toMatch(/<a [^>]*>[^<]*Solo/);
});
// skills-site "Skills list": No marketplace filter for loose skills.
test('No marketplace filter for loose skills', () => {
  const list = html(out, 'skills');
  expect(list).not.toContain('data-filter="marketplace"');
});
test('Relation error keeps the page', () => {
  expect(html(out, 'skills')).toContain('href="../playbooks/release/"'); expect(html(out, 'playbooks/release')).not.toContain('ghost');
});
test.concurrent('No rules and no skill lines', async () => {
  const kit = writeFolder(join(base, 'bare-kit'), { 'notes/SKILL.md': skill('notes') });
  const target = join(base, 'bare-out');
  const result = await run([catalogue, '--out', target, '--date', DATE, '--skills', kit]);
  expect(result.status, result.stderr).toBe(0);
  expect(html(target, 'rules')).toContain('No rules');
  const map = html(target, 'skill-map');
  expect(map).toContain('No skill lines yet'); expect(map).toContain('stackledger-skills.yaml');
  // skills-site "Skills map page", No skill lines: no controls, chips or legend, and the Settings key named.
  for (const absent of ['data-map-tools', 'map-symbols', 'data-zone-filter', 'line-chips', 'data-zoom']) expect(map, absent).not.toContain(absent);
  expect(map).toContain('spec.skills.map');
  // catalogue-site "Tab bar", Skills tab without skill lines; skills-site "Skills sub-navigation", No Map without lines.
  expect(tabs(html(target, 'skills'))).toContain('Skills ../overview/skills/ *');
  const nav = /<nav class="sub-nav[^"]*" aria-label="Skills">[\s\S]*?<\/nav>/.exec(html(target, 'skills'))![0];
  expect([...nav.matchAll(/<a class="sub-link" href="([^"]*)"/g)].map(match => match[1])).toEqual(['../overview/skills/', '../skills/', '../rules/']);
  // catalogue-site "Home module links", Skills module without lines.
  const module = /<article class="module[^"]*" data-module="skills"[\s\S]*?<\/article>/.exec(html(target, ''))![0];
  expect(module).not.toContain('skill-map/'); expect(module).toContain('href="skills/"'); expect(module).toContain('href="rules/"');
  expect(module).toContain('0 journeys');
}, 180_000);
test.concurrent('Every item rejected', async () => {
  const kit = writeFolder(join(base, 'rejected-kit'), { 'notes/SKILL.md': '# no frontmatter\n', 'agents/reviewer.md': '---\nname: reviewer\n---\n' });
  const target = join(base, 'rejected-out');
  const result = await run([catalogue, '--out', target, '--date', DATE, '--skills', kit]);
  expect(result.status, result.stderr).toBe(0);
  expect(html(target, 'skills')).toContain('No skills');
  expect(html(target, 'skill-map')).toContain('No skill lines yet'); expect(html(target, 'rules')).toContain('No rules');
  // catalogue-site "Tab bar", Skill set with no item.
  expect(tabs(html(target, 'map'))).toEqual(['Overview ../', 'Software ../overview/software/ *', 'Skills ../overview/skills/']);
}, 180_000);

// catalogue-site "Interface icons": the skills map page's zoom buttons carry the same icons as the map page.
test('Zoom buttons with icons (skills map)', () => {
  const icons = siteIcons();
  {
    const page = html(out, 'skill-map');
    for (const [zoom, icon] of [['in', icons.zoomIn], ['out', icons.zoomOut], ['reset', icons.reset]] as const) {
      const button = new RegExp(`<button[^>]*data-zoom="${zoom}"[^>]*>([\\s\\S]*?)</button>`).exec(page)![1]!;
      expect(button, zoom).toContain(icon);
    }
    expect(page).toMatch(/<button[^>]*data-zoom="in"[^>]*aria-label="Zoom in"/);
  }
});

// skills-site "Product that ships a skill".
test.concurrent('Product that ships a skill', async () => {
  const shipping = writeFolder(join(base, 'shipping-catalogue'), { 'catalog-info.yaml': yaml(component('editor'),
    set(set(system('loomwork-skills'), 'metadata.title', 'Loomwork skills'), 'metadata.annotations', { 'stackledger/marketplace': 'Loomwork-Skills' })) });
  const market = join(base, 'shipping-market'), loose = writeFolder(join(base, 'shipping-loose'), { 'writer/SKILL.md': skill('writer') });
  cpSync(join(root, 'examples/northwind-family/skills'), market, { recursive: true });
  const target = join(base, 'shipping-out');
  const result = await run([shipping, '--out', target, '--date', DATE, '--skills', market, '--skills', loose]);
  expect(result.status, result.stderr).toBe(0);
  // Skill of a product marketplace
  for (const item of ['skills/loom--build-connector', 'agents/loom--connector-reviewer']) {
    expect(main(html(target, item)), item).toContain('Shipped by <a href="../../products/loomwork-skills/">Loomwork skills</a>');
  }
  // Loose skill
  expect(main(html(target, 'skills/writer'))).not.toContain('Shipped by');
});

// skills-site "Steps that use a skill".
test.concurrent('Agent at a gate', async () => {
  const review = set(set(set(processDocument('deliver-change'), 'metadata.title', 'Deliver a change'), 'spec.steps', [
    { name: 'Write' }, { name: 'Review', gate: { role: 'group:loomwork', decides: 'merge' }, uses: ['agent:reviewer'] }]), 'spec.source', 'https://wiki.example.com/handbook/change');
  const used = writeFolder(join(base, 'used-catalogue'), { 'catalog-info.yaml': yaml(component('editor'), review) });
  const set_ = writeFolder(join(base, 'used-kit'), { 'writer/SKILL.md': skill('writer'), 'agents/reviewer.md': agent('reviewer') });
  const target = join(base, 'used-out');
  const result = await run([used, '--out', target, '--date', DATE, '--skills', set_]);
  expect(result.status, result.stderr).toBe(0);
  // The agent's page shows where it is used, linking the process; the skill no step uses shows none.
  const found = /<section aria-labelledby="used-in" data-used-in>[\s\S]*?<\/section>/.exec(main(html(target, 'agents/reviewer')))![0];
  expect(found).toContain('<h2 id="used-in">Used in</h2>');
  expect(found).toContain('<li>Review of <a href="../../processes/deliver-change/">Deliver a change</a></li>');
  // Unused skill
  expect(main(html(target, 'skills/writer'))).not.toContain('Used in');
});
