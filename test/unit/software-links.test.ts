/** Skills and the software they declare (skills-software-links: skill-source, validate-command, skills-site and
 * build-command specs). Run npm test. Fictitious Northwind skills in temporary folders; pages in memory.
 */
import { expect, test } from 'vitest';
import { buildSiteData } from '../../src/site/data.js';
import { buildSkillsData } from '../../src/site/skills-data.js';
import { CUT_NOTE, withSoftwareLinks } from '../../src/site/software-links.js';
import { readSkillSet } from '../../src/skills/source.js';
import { unknownSoftware } from '../../src/skills/software.js';
import { skill, playbook, skillSet } from '../skills-helpers.js';
import { check, component, licence, set } from './helpers.js';

const declaring = (name: string, software: string, extra = '') => `---\nname: ${name}\ndescription: Does ${name}.\nmetadata:\n  stackledger-software: ${software}\n${extra}---\n`;
const read = (files: Record<string, string>) => { const root = skillSet(files); return readSkillSet([root], { cwd: root }); };
const depends = (name: string, on: string[]) => set(component(name), 'spec.dependsOn', on);

async function linked(files: Record<string, string>, ...documents: unknown[]) {
  const skills = await read(files);
  const site = buildSiteData(check(...documents), 'full', '0.0.0', '2027-06-01').data;
  return withSoftwareLinks(site, buildSkillsData(skills).data);
}
const page = <T extends { slug: string }>(pages: T[], slug: string) => pages.find(entry => entry.slug === slug)!;
const affectedOf = (skills: { name: string; uses: { ref: string }[]; through?: { name: string } }[] | undefined) =>
  skills?.map(item => [item.name, item.through ? `through ${item.through.name}` : item.uses.map(used => used.ref).join(' ')]);

test('Software declared, name no catalogue holds', async () => {
  const set = await read({ 'ship/SKILL.md': declaring('ship', 'build-runner ghost') });
  expect(set.problems).toEqual([]);
  expect(set.skills[0]!.software?.names).toEqual(['build-runner', 'ghost']);
});
test('Software written twice, blank and as a list', async () => {
  const twice = await read({ 'ship/SKILL.md': declaring('ship', 'wiki Wiki') });
  expect(twice.problems.map(p => [p.severity, p.field])).toEqual([['warning', 'metadata.stackledger-software']]);
  expect(twice.skills[0]!.software?.names).toEqual(['wiki']);
  const blank = await read({ 'ship/SKILL.md': declaring('ship', '"  "') });
  expect(blank.skills[0]!.software).toBeUndefined();
  const list = await read({ 'ship/SKILL.md': declaring('ship', '[wiki]') });
  expect(list.problems.map(p => [p.severity, p.field, p.message])).toEqual([['error', 'metadata.stackledger-software', 'stackledger-software must be a string of names separated by spaces']]);
});
test('Hidden characters in a name', async () => {
  const set = await read({ 'ship/SKILL.md': declaring('ship', '"wiki wi\\u200Bki gh\\u202Eost"') });
  expect(set.skills[0]!.software?.names).toEqual(['wiki', 'ghost']);
  expect(set.problems.map(p => p.message)).toEqual(['wiki is listed more than once']);
  expect(unknownSoftware(set, ['wiki']).map(p => p.message)).toEqual(['No valid component named ghost in the catalogue']);
});
test('Missing component, a licence is not a component', async () => {
  const set = await read({ 'ship/SKILL.md': declaring('ship', 'Wiki ghost editor-licence') });
  const warnings = unknownSoftware(set, ['wiki']);
  expect(warnings.map(p => p.message)).toEqual(['No valid component named ghost in the catalogue', 'No valid component named editor-licence in the catalogue']);
  expect(warnings[0]).toMatchObject({ severity: 'warning', line: 5, field: 'metadata.stackledger-software' });
  expect(warnings[0]!.path).toMatch(/ship\/SKILL\.md$/);
});
test('Linked software, name not in the catalogue, nothing declared and the report', async () => {
  const out = await linked({ 'publish/SKILL.md': declaring('publish', 'Wiki ghost'), 'notes/SKILL.md': skill('notes') }, component('wiki'), component('portal'));
  const item = (name: string) => out.skills!.items.find(entry => entry.name === name)!;
  expect(item('publish').software).toEqual([{ name: 'wiki', href: 'software/wiki/' }, { name: 'ghost' }]);
  expect(item('notes').software).toBeUndefined();
  expect(page(out.site.components, 'wiki').skillsUsing?.map(user => user.name)).toEqual(['publish']);
  expect(page(out.site.components, 'portal').skillsUsing).toBeUndefined();
  expect(page(out.site.components, 'portal').impact.skills).toEqual([]);
  expect(out.notes).toEqual(['Software "ghost" of skill publish matches no component in the catalogue']);
});
test('Two skills, through a dependency, through a relation and the licence page', async () => {
  const out = await linked({
    'ship/SKILL.md': declaring('ship', 'build-runner'), 'munit/SKILL.md': declaring('munit', 'build-runner orders'),
    'release/SKILL.md': playbook('release', 'ship'),
  }, depends('build-runner', ['resource:licence-ci']), depends('orders', ['component:gateway']), component('gateway'), licence('licence-ci'));
  expect(page(out.site.components, 'build-runner').skillsUsing?.map(user => [user.name, user.kind])).toEqual([['munit', 'skill'], ['ship', 'skill']]);
  expect(affectedOf(page(out.site.components, 'gateway').impact.skills)).toEqual([['munit', 'component:orders']]);
  const all = [['munit', 'component:build-runner'], ['ship', 'component:build-runner'], ['release', 'through ship']];
  expect(affectedOf(page(out.site.components, 'build-runner').impact.skills)).toEqual(all);
  expect(affectedOf(page(out.site.licences, 'licence-ci').impact.skills)).toEqual(all);
  expect(out.notes).toEqual([]);
});
test('Cycle', async () => {
  const out = await linked({
    'one/SKILL.md': declaring('one', 'wiki', '  stackledger-skills: two\n'),
    'two/SKILL.md': '---\nname: two\ndescription: Does two.\nmetadata:\n  stackledger-skills: one\n---\n',
  }, component('wiki'));
  expect(affectedOf(page(out.site.components, 'wiki').impact.skills)).toEqual([['one', 'component:wiki'], ['two', 'through one']]);
});
test('Cut at the limit', async () => {
  const skills = buildSkillsData(await read({ 'ship/SKILL.md': declaring('ship', 'wiki') })).data;
  const site = buildSiteData(check(component('wiki')), 'full', '0.0.0', '2027-06-01').data;
  expect(page(withSoftwareLinks(site, skills).site.components, 'wiki').impact.skillsNote).toBeUndefined();
  const cut = { ...site, components: site.components.map(entry => ({ ...entry, impact: { ...entry.impact, truncated: true } })) };
  expect(page(withSoftwareLinks(cut, skills).site.components, 'wiki').impact.skillsNote).toBe(CUT_NOTE);
});
test('Nobody declares software', async () => {
  const out = await linked({ 'notes/SKILL.md': skill('notes') }, component('wiki'));
  expect(page(out.site.components, 'wiki').impact.skills).toBeUndefined();
  expect(out.notes).toEqual([]);
});
