/** Resolve the names an author writes to the items of a skill set (skill-source spec: Name resolution,
 * Resolved relations, Ambiguous names). Used by src/skills/source.ts (relations, preloads),
 * src/skills/lines.ts and src/skills/metro.ts (skills map file references and zones). Pure: no I/O.
 *
 * An item's `name` is its identity: `plugin:plain` for an item of a plugin, the plain name for a loose
 * one. A name written in a file resolves, in this order:
 * 1. when the writer belongs to a plugin, that plugin's item with that plain name;
 * 2. the item whose name equals the text exactly (a loose item, or a qualified name);
 * 3. the only plugin item with that plain name; two or more is ambiguous and resolves to nothing.
 * So a set of loose folders resolves exactly as it did before plugins were read.
 */
import { compareText } from '../identity.js';

/** What resolution needs of an item; `plain` defaults to `name` for items that predate plugins. */
export interface Resolvable { name: string; plain?: string; plugin?: string }
export type Resolution<T> = { item: T } | { ambiguous: T[] } | undefined;

export interface NameIndex<T extends Resolvable> {
  exact: Map<string, T>;
  /** Items of plugins by plain name, in the order given. */
  byPlain: Map<string, T[]>;
}

/** The index of the items of one namespace (skills and playbooks, or agents). The first item with a name wins. */
export function indexNames<T extends Resolvable>(items: readonly T[]): NameIndex<T> {
  const exact = new Map<string, T>(), byPlain = new Map<string, T[]>();
  for (const item of items) {
    if (!exact.has(item.name)) exact.set(item.name, item);
    if (item.plugin === undefined) continue;
    const plain = item.plain ?? item.name;
    byPlain.set(plain, [...(byPlain.get(plain) ?? []), item]);
  }
  return { exact, byPlain };
}

/** The item a written name means, as seen from an item of `from` (a plugin name), or what it is ambiguous between. */
export function resolveName<T extends Resolvable>(index: NameIndex<T>, written: string, from?: string): Resolution<T> {
  if (from !== undefined) {
    const own = index.exact.get(`${from}:${written}`);
    if (own) return { item: own };
  }
  const exact = index.exact.get(written);
  if (exact) return { item: exact };
  const matches = index.byPlain.get(written) ?? [];
  if (matches.length === 1) return { item: matches[0]! };
  if (matches.length > 1) return { ambiguous: [...matches].sort((one, two) => compareText(one.name, two.name)) };
  return undefined;
}

/** The message of an ambiguous name, naming every match. */
export function ambiguousMessage(noun: string, written: string, matches: readonly Resolvable[]): string {
  return `${noun} ${written} is ambiguous: it matches ${matches.map(item => item.name).join(', ')}; use the qualified name`;
}
