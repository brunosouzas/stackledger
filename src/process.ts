/** The `Process` kind's limits and field rules (catalogue spec: Process fields, Process source, Process steps,
 * What a step uses). Pure functions, no I/O: the schema (src/schema.ts), `stackledger validate` and the site's
 * processes join read a process the same way.
 */
import { parseSkillRef } from './skills/refs.js';

export const MIN_STEPS = 2;
export const MAX_STEPS = 12;
export const MAX_STEP_NAME = 40;
export const MAX_ROLE = 60;
export const MAX_USES = 10;
export const MAX_SUMMARY = 300;
export const MAX_PROCESS_TITLE = 60;
export const LIFECYCLES = ['active', 'deprecated'] as const;
export const DECISIONS = ['merge', 'release', 'production'] as const;
export type Lifecycle = typeof LIFECYCLES[number];
export type Decision = typeof DECISIONS[number];

/** Text of a step name or a role: 1 to `max` characters, with something visible and no control character. */
export function isShortText(value: string, max: number): boolean {
  const length = Array.from(value).length;
  return length >= 1 && length <= max && !/\p{Cc}/u.test(value) && value.replace(/[\p{Cc}\p{Cf}\s]/gu, '') !== '';
}

/** Whether a `spec.source` is a skill reference (`skill:`, `playbook:` or `agent:` and a name). */
export const isSkillSource = (value: string): boolean => parseSkillRef(value) !== undefined;
