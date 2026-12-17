/** Discovery annotations on components: `stackledger/<source>: id, id, …` (catalogue spec).
 *
 * Why one module: `stackledger validate` warns about these annotations and `stackledger drift`
 * matches snapshot items through them, so both must read keys and identifiers the same way.
 * Pure functions, no I/O. The source names and their order are the snapshot's source order.
 */

/** Discovery sources in source order (mac-discovery spec, Sources). */
export const SOURCES = ['brew', 'cask', 'mas', 'app', 'launchd', 'mise', 'npm', 'pipx'] as const;
export type SourceName = typeof SOURCES[number];

/** Every annotation key starting with this prefix must be one of ANNOTATION_KEYS. */
export const ANNOTATION_PREFIX = 'stackledger/';
export const ANNOTATION_KEYS: readonly string[] = SOURCES.map(source => `${ANNOTATION_PREFIX}${source}`);

/** The annotation that names the skill journeys a component follows (project-journeys spec). Not a discovery
 * source: `stackledger drift` never reads it, and its names are compared ignoring ASCII case. */
export const JOURNEYS_KEY = `${ANNOTATION_PREFIX}journeys`;
/** The annotation that names the processes a component or a system follows (processes spec). Not a discovery
 * source either; its names are compared ignoring ASCII case. */
export const PROCESSES_KEY = `${ANNOTATION_PREFIX}processes`;
/** Every `stackledger/` annotation key a component may carry. */
export const ALLOWED_KEYS: readonly string[] = [...ANNOTATION_KEYS, JOURNEYS_KEY, PROCESSES_KEY];

/** The process names an item declares: its `stackledger/processes` list, each name once (ASCII case ignored, first spelling kept). */
export function declaredProcesses(annotations: Record<string, string> | undefined): { names: string[]; empty: boolean; repeated: boolean } {
  const { ids, empty } = identifiers(annotations?.[PROCESSES_KEY] ?? '');
  const seen = new Set<string>(), names: string[] = [];
  for (const id of ids) {
    const key = id.replace(/[A-Z]/g, letter => letter.toLowerCase());
    if (!seen.has(key)) { seen.add(key); names.push(id); }
  }
  return { names, empty, repeated: names.length < ids.length };
}

/** The journey names a component declares: its `stackledger/journeys` list, each name once (ASCII case ignored, first spelling kept). */
export function declaredJourneys(annotations: Record<string, string> | undefined): { names: string[]; empty: boolean; repeated: boolean } {
  const { ids, empty } = identifiers(annotations?.[JOURNEYS_KEY] ?? '');
  const seen = new Set<string>(), names: string[] = [];
  for (const id of ids) {
    const key = id.replace(/[A-Z]/g, letter => letter.toLowerCase());
    if (!seen.has(key)) { seen.add(key); names.push(id); }
  }
  return { names, empty, repeated: names.length < ids.length };
}

/** The source an annotation key names, or undefined for an unknown or non-discovery key. */
export function annotationSource(key: string): SourceName | undefined {
  if (!key.startsWith(ANNOTATION_PREFIX)) return undefined;
  const source = key.slice(ANNOTATION_PREFIX.length);
  return (SOURCES as readonly string[]).includes(source) ? source as SourceName : undefined;
}

/** The identifiers of an annotation value: comma-separated, spaces around each ignored.
 * `empty` is true when the list holds an empty identifier (`git,,gh`, a trailing comma, a blank value). */
export function identifiers(value: string): { ids: string[]; empty: boolean } {
  const parts = value.split(',').map(part => part.trim());
  return { ids: parts.filter(part => part !== ''), empty: parts.some(part => part === '') };
}

/** The form identifiers are compared in (drift-command spec, Matching through annotations):
 * exact, except `app` (ASCII case ignored) and `pipx` (lower case, runs of `-`, `_`, `.` read as `-`). */
export function normaliseId(source: SourceName, id: string): string {
  if (source === 'app') return id.replace(/[A-Z]/g, letter => letter.toLowerCase());
  if (source === 'pipx') return id.toLowerCase().replace(/[-_.]+/g, '-');
  return id;
}

export function sameIdentifier(source: SourceName, left: string, right: string): boolean {
  return normaliseId(source, left) === normaliseId(source, right);
}
