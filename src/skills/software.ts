/** The components that skills declare (`stackledger-software`) checked against a catalogue
 * (validate-command spec: Software that skills declare). Pure: no I/O.
 *
 * Why here and a warning only: `skills validate` has no catalogue, and one skill set can serve several
 * catalogues, so a name this catalogue lacks never fails its pipeline. `stackledger validate` adds these
 * warnings (src/cli.ts); `stackledger build` reports the same names (src/site/software-links.ts).
 */
import type { Problem } from '../source.js';
import { ruled } from './standard.js';
import { SOFTWARE_KEY } from './frontmatter.js';
import type { SkillSet } from './source.js';

const asciiLower = (text: string) => text.replace(/[A-Z]/g, letter => letter.toLowerCase());

/** One warning per declared name that matches no component name, at the value in the skill's file. */
export function unknownSoftware(set: Pick<SkillSet, 'skills'>, components: readonly string[]): Problem[] {
  const known = new Set(components.map(asciiLower));
  return set.skills.flatMap(skill => {
    const declared = skill.software;
    if (!declared) return [];
    return declared.names.filter(name => !known.has(asciiLower(name))).map((name): Problem => ruled('REL-6', {
      path: declared.path, line: declared.line, column: declared.column, severity: 'warning',
      field: `metadata.${SOFTWARE_KEY}`, message: `No valid component named ${name} in the catalogue`,
    }));
  });
}
