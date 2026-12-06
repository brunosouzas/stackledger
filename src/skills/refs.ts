/** Skill references outside the skills map file: the stops and stations of a catalogue's named maps
 * (catalogue spec: Named maps). A reference is `skill:`, `playbook:` or `agent:` and the exact name
 * after the first `:`, as in a skills map file, and resolves as skill-source says (Name resolution).
 * Pure: no I/O. Imports only types from lines.ts, so src/validate.ts can use it without a cycle.
 */
import type { ItemKind, SetItem } from './lines.js';
import { ambiguousMessage, indexNames, resolveName } from './resolve.js';
import type { SkillSet } from './source.js';

const KINDS: readonly string[] = ['skill', 'playbook', 'agent'];

/** A reference split as written: the kind before the first `:`, the name after it; undefined when it is not a skill reference. */
export function parseSkillRef(value: string): { kind: ItemKind; name: string } | undefined {
  const at = value.indexOf(':');
  if (at < 0) return;
  const kind = value.slice(0, at), name = value.slice(at + 1);
  return KINDS.includes(kind) && name ? { kind: kind as ItemKind, name } : undefined;
}

/** What a reference means in a set: the item, an ambiguity, an item of another kind, or nothing. */
export type SkillLookup = (ref: { kind: ItemKind; name: string }) => { item: SetItem } | { ambiguous: SetItem[] } | { wrong: ItemKind } | undefined;

export function lookupIn(items: readonly SetItem[]): SkillLookup {
  const skills = indexNames(items.filter(item => item.kind !== 'agent')), agents = indexNames(items.filter(item => item.kind === 'agent'));
  return ref => {
    const own = ref.kind === 'agent' ? agents : skills, others = ref.kind === 'agent' ? skills : agents;
    const hit = resolveName(own, ref.name);
    if (hit && 'ambiguous' in hit) return hit;
    if (hit && hit.item.kind === ref.kind) return hit;
    const found = hit ? hit.item : (() => { const other = resolveName(others, ref.name); return other && 'item' in other ? other.item : undefined; })();
    return found ? { wrong: found.kind } : undefined;
  };
}

/** The items of a skill set as the checks see them. */
export function itemsOf(set: Pick<SkillSet, 'skills' | 'agents'>): SetItem[] {
  return [...set.skills, ...set.agents].map(item => ({ name: item.name, plain: item.plain, kind: 'kind' in item ? item.kind : 'agent' as const,
    ...(item.plugin === undefined ? {} : { plugin: item.plugin, marketplace: item.marketplace ?? '' }) }));
}

/** The error message of a failed lookup, as the skills map file words it. */
export function lookupMessage(ref: { kind: ItemKind; name: string }, result: ReturnType<SkillLookup>): string {
  if (result && 'ambiguous' in result) return ambiguousMessage(ref.kind, ref.name, result.ambiguous);
  if (result && 'wrong' in result) return `No ${ref.kind} named ${ref.name}; ${ref.name} is ${result.wrong === 'agent' ? 'an' : 'a'} ${result.wrong}`;
  return `No ${ref.kind} named ${ref.name} in the set`;
}
