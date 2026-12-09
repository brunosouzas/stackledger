/** The skill standard stackledger checks (skill-standard-pin spec): the pinned version, the rules the
 * standard marks as checked by stackledger, and one violation per rule that must come back with the
 * rule's ID. Run npm test. The standard is read from the copy in test/fixtures/skill-standard/; fictitious
 * Northwind fixtures.
 */
import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { CHECKED_RULES, STANDARD_VERSION, type StandardRule } from '../../src/skills/standard.js';
import { readSkillSet } from '../../src/skills/source.js';
import { unknownSoftware } from '../../src/skills/software.js';
import { agent, playbook, rules, skill, skillSet } from '../skills-helpers.js';

const SPEC = readFileSync(new URL('../fixtures/skill-standard/SPEC.md', import.meta.url), 'utf8');
/** Every rule of the copy with its status line. */
const specRules = (() => {
  const found: { id: string; status: string }[] = [];
  const lines = SPEC.split('\n');
  for (const [index, line] of lines.entries()) {
    const id = /^- \*\*([A-Z]+-\d+)\*\*/.exec(line)?.[1];
    if (id) {
      const rest = lines.slice(index + 1), end = rest.findIndex(next => /^- \*\*[A-Z]+-\d+\*\*/.test(next)), own = end < 0 ? rest : rest.slice(0, end);
      found.push({ id, status: own.find(next => /^\s+Status: /.test(next))!.replace(/^\s+Status: /, '') });
    }
  }
  return found;
})();
/** The rules the standard says a stackledger release checks: marked `checked by stackledger`, or `not checked yet`
 * for the new relation keys but checked on the legacy keys (the REL rules, until a release reads `skill-standard-*`). */
const marked = specRules.filter(rule => rule.status.startsWith('checked by stackledger') || (rule.status.startsWith('not checked yet') && rule.status.includes('legacy'))).map(rule => rule.id);

test('Pinned version is the standard copy', () => {
  expect(/^Version: \*\*(.+)\*\*/m.exec(SPEC)?.[1]).toBe(STANDARD_VERSION);
  expect(specRules).toHaveLength(48);
});

test('Rules checked are the rules the standard marks as checked', () => {
  expect([...CHECKED_RULES].sort()).toEqual([...marked].sort());
});

const BIG = 'x'.repeat(1024 * 1024 + 1);
const manifest = (plugins: unknown[], name = 'northwind') => JSON.stringify({ name, plugins });
const MANIFEST = '.claude-plugin/marketplace.json';
const withPlugin = (extra: Record<string, string> = {}, entries: unknown[] = [{ name: 'w', source: './plugins/w' }]) =>
  ({ [MANIFEST]: manifest(entries), 'plugins/w/skills/draft/SKILL.md': skill('draft'), ...extra });

/** A set that breaks the rule, and the check to run on what is read. */
const VIOLATIONS: Record<StandardRule, () => Record<string, string>> = {
  'FM-1': () => ({ 'a/SKILL.md': '# a\n' }),
  'FM-2': () => ({ 'a/SKILL.md': '---\nname: a\ndescription: Use when: it helps\n---\n' }),
  'FM-3': () => ({ 'a/SKILL.md': '---\nname: a\n---\n' }),
  'FM-4': () => ({ 'a/SKILL.md': skill('a', { extra: 'version: 1.0.0\n' }) }),
  'FM-5': () => ({ 'a/SKILL.md': skill('a', { extra: 'metadata:\n  count: 3\n' }) }),
  'FM-6': () => ({ 'a/SKILL.md': skill('a', { extra: 'compatibility: ""\n' }) }),
  'NAME-1': () => ({ 'A/SKILL.md': skill('A') }),
  'NAME-2': () => ({ 'a/SKILL.md': skill('b') }),
  'NAME-3': () => ({ 'x/a/SKILL.md': skill('a'), 'y/a/SKILL.md': skill('a') }),
  'NAME-4': () => ({ [MANIFEST]: manifest([], 'Bad Name') }),
  'DESC-1': () => ({ 'a/SKILL.md': skill('a', { description: 'x'.repeat(1025) }) }),
  'REL-1': () => ({ 'a/SKILL.md': skill('a', { metadata: { 'stackledger-kind': 'wizard' } }) }),
  'REL-2': () => ({ 'a/SKILL.md': playbook('a', 'missing') }),
  'REL-3': () => ({
    [MANIFEST]: manifest([{ name: 'p', source: './plugins/p' }, { name: 'q', source: './plugins/q' }, { name: 'r', source: './plugins/r' }]),
    'plugins/p/skills/draft/SKILL.md': skill('draft'), 'plugins/q/skills/draft/SKILL.md': skill('draft'),
    'plugins/r/skills/release/SKILL.md': playbook('release', 'draft'),
  }),
  'REL-4': () => ({ 'a/SKILL.md': skill('a'), 'b/SKILL.md': playbook('b', 'a a') }),
  'REL-5': () => ({ 'a/SKILL.md': skill('a', { metadata: { 'stackledger-skill': 'a' } }) }),
  'REL-6': () => ({ 'a/SKILL.md': skill('a', { metadata: { 'stackledger-software': 'ghost' } }) }),
  'REL-7': () => ({ 'agents/r.md': agent('r', 'skills: [ghost]\n') }),
  'RUL-3': () => ({ 'a/SKILL.md': skill('a'), 'a/rules.md': rules('- **DOC-1** One.', '- **DOC-1** Two.') }),
  'AGT-1': () => ({ 'agents/r.md': 'You are r.\n' }),
  'MKT-1': () => ({ [MANIFEST]: 'not json' }),
  'MKT-2': () => withPlugin({}, [{ name: 'w', source: 'plugins/w' }]),
  'MKT-3': () => withPlugin({ 'plugins/w/.claude-plugin/plugin.json': JSON.stringify({ name: 'other' }) }),
  'MKT-5': () => ({ [MANIFEST]: manifest([{ name: 'w', source: './plugins/w' }]), 'plugins/w/README.md': 'Empty.\n' }),
  'MKT-6': () => withPlugin({}, [{ name: 'w', source: './plugins/w' }, { name: 'w', source: './plugins/w' }]),
  'STR-4': () => ({ 'a/SKILL.md': skill('a', { body: BIG }) }),
  'STR-5': () => ({ 'a/SKILL.md': skill('a', { body: 'Card 4111111111111111\n' }) }),
};

test.each(CHECKED_RULES)('%s is reported with its ID', async id => {
  const root = skillSet(VIOLATIONS[id]());
  const set = await readSkillSet([], { cwd: root });
  const problems = id === 'REL-6' ? unknownSoftware(set, []) : set.problems;
  const own = problems.filter(problem => problem.rule === id);
  expect(own.length).toBeGreaterThan(0);
  // A mark that names one severity, `(error)` or `(warning)`, is held to it.
  const severity = /^checked by stackledger [\d.]+ \((error|warning)[,)]/.exec(specRules.find(rule => rule.id === id)!.status)?.[1];
  if (severity && !/\bwarning\b.*\berror\b|\berror\b.*\bwarning\b/.test(specRules.find(rule => rule.id === id)!.status)) expect(own.map(problem => problem.severity)).toContain(severity);
});
