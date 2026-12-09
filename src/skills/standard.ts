/** The skill standard this release checks (skill-standard-pin spec). The standard is a public format for
 * agent skills, https://github.com/brunosouzas/skill-standard; `stackledger skills validate` is its
 * reference checker. Used by src/skills/frontmatter.ts, marketplace.ts, read.ts, software.ts and
 * source.ts, which tag each diagnostic with the rule's ID, and by src/skills/command.ts, which prints
 * the version. Pure: no I/O.
 *
 * `CHECKED_RULES` is the rules whose violations this release reports with their ID. The standard marks
 * the same rules `checked by stackledger`; `test/unit/skills-standard.test.ts` compares both against a
 * copy of the standard's SPEC.md kept in `test/fixtures/skill-standard/`, so changing the pinned version
 * means replacing that copy and fixing what the test then names.
 */
import type { Problem } from '../source.js';

/** The version of the standard these checks follow. */
export const STANDARD_VERSION = '0.1.0';

/** The rules a diagnostic can name, in the standard's order. */
export const CHECKED_RULES = [
  'FM-1', 'FM-2', 'FM-3', 'FM-4', 'FM-5', 'FM-6',
  'NAME-1', 'NAME-2', 'NAME-3', 'NAME-4',
  'DESC-1',
  'REL-1', 'REL-2', 'REL-3', 'REL-4', 'REL-5', 'REL-6', 'REL-7',
  'RUL-3',
  'AGT-1',
  'MKT-1', 'MKT-2', 'MKT-3', 'MKT-5', 'MKT-6',
  'STR-4', 'STR-5',
] as const;
export type StandardRule = typeof CHECKED_RULES[number];

/** The problem, named after the rule of the standard it breaks. */
export function ruled(rule: StandardRule, problem: Problem): Problem {
  return { ...problem, rule };
}
