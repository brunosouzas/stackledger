/** The software that skills declare, through the built CLI (skills-software-links: validate-command and
 * build-command specs). Build first with npm run build. Fictitious catalogue and skill in temporary folders.
 */
import { afterAll, expect, test } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { component, licence } from '../unit/helpers.js';
import { yaml } from './mcp-helpers.js';
import { run } from './helpers.js';

const base = mkdtempSync(join(tmpdir(), 'stackledger-software-'));
afterAll(() => rmSync(base, { recursive: true, force: true }));
function write(files: Record<string, string>): void {
  for (const [file, text] of Object.entries(files)) { mkdirSync(dirname(join(base, file)), { recursive: true }); writeFileSync(join(base, file), text); }
}
const declaring = (software: string) => `---\nname: writer\ndescription: Writes.\nmetadata:\n  stackledger-software: ${software}\n---\n`;

test('Missing component warns in validate and is reported by build; no skill set gives nothing', () => {
  write({ 'catalogue/catalog-info.yaml': yaml(component('wiki'), licence('editor-licence')), 'kit/writer/SKILL.md': declaring('wiki ghost editor-licence') });
  const checked = run(['validate', 'catalogue', '--skills', 'kit'], base);
  expect(checked.status).toBe(0);
  expect(checked.stdout).toContain('kit/writer/SKILL.md:5:25 warning metadata.stackledger-software No valid component named ghost in the catalogue');
  expect(checked.stdout).toContain('No valid component named ghost in the catalogue [REL-6]');
  expect(JSON.parse(run(['validate', 'catalogue', '--skills', 'kit', '--json'], base).stdout).problems[0].rule).toBe('REL-6');
  expect(checked.stdout).toContain('No valid component named editor-licence');
  expect(checked.stdout).not.toContain('named wiki');
  expect(checked.stdout).toContain('errors: 0, warnings: 2');
  expect(run(['validate', 'catalogue'], base).stdout).not.toContain('stackledger-software');

  const built = run(['build', 'catalogue', '--out', 'out', '--skills', 'kit', '--date', '2027-06-01'], base);
  expect(built.status).toBe(0);
  expect(built.stderr).toContain('Software "ghost" of skill writer matches no component in the catalogue');
  const html = (page: string) => readFileSync(join(base, 'out', page, 'index.html'), 'utf8');
  expect(html('skills/writer')).toContain('(not in the catalogue)');
  expect(html('software/wiki')).toContain('Skills that use it');
  expect(html('licences/editor-licence')).toContain('No skill is affected.');
}, 180_000);
test('Everything matches', () => {
  write({ 'good/catalog-info.yaml': yaml(component('wiki')), 'goodkit/writer/SKILL.md': declaring('wiki') });
  const built = run(['build', 'good', '--out', 'goodout', '--skills', 'goodkit', '--date', '2027-06-01'], base);
  expect(built.status).toBe(0);
  expect(built.stderr).not.toContain('matches no component');
  write({ 'plain/catalog-info.yaml': yaml(component('wiki')), 'plainkit/writer/SKILL.md': '---\nname: writer\ndescription: Writes.\n---\n' });
  expect(run(['build', 'plain', '--out', 'plainout', '--skills', 'plainkit', '--date', '2027-06-01'], base).status).toBe(0);
  for (const page of ['skills/writer', 'software/wiki']) {
    const html = readFileSync(join(base, 'plainout', page, 'index.html'), 'utf8');
    for (const heading of ['Software it uses', 'Skills that use it', 'Skills affected']) expect(html).not.toContain(heading);
  }
}, 180_000);
