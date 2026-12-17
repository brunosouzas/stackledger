/** Validate document stages, then catalogue-wide relations. Used by the CLI and future site.
 * Invalid identity stops a document; cross-checks only use first identities, even if fields fail.
 * Run npm test for rule scenarios; validation only reads and never resolves remote references.
 */
import { z } from 'zod';
import { reference, type Reference } from './identity.js';
export { reference, type Reference } from './identity.js';
import { isMap, isScalar, type Node } from 'yaml';
import { name, schemas, type Entity, type Component, type Licence, type System, type Domain, type Process, type Line, type MapLayout, type Settings } from './schema.js';
import { CHANNEL_KEY, DOMAIN_KEYS, MAP_KEY, MARKETPLACE_KEY, SPDX_KEY, SYSTEM_KEYS, isSpdxExpression, lowerAscii, marketplaceName, parseChannels, targetName } from './product.js';
import { readLinks } from './links.js';
import { scanSecrets } from './secrets.js';
import { withoutControls } from './control.js';
import type { SetItem } from './skills/lines.js';
import { lookupIn, lookupMessage, parseSkillRef } from './skills/refs.js';
import { ALLOWED_KEYS, ANNOTATION_PREFIX, JOURNEYS_KEY, PROCESSES_KEY, annotationSource, declaredJourneys, declaredProcesses, identifiers, normaliseId } from './discovery/annotations.js';
import { compareText, loadFolder, problem, resolveNode, sourceNode, type Source, type Problem, type FieldPath, type Loaded } from './source.js';
export interface Summary { files: number; documents: number; ignored: number; errors: number; warnings: number }
export interface Result { problems: Problem[]; summary: Summary }
/** A non-licence resource is served by identity only: none of its other fields was checked or scanned. */
export interface OtherResource { ref: string; type?: string }
/** Documents that passed every document check, secret scan included, without later duplicates, in document order. */
export interface Served { components: Component[]; licences: Licence[]; resources: OtherResource[]; systems: System[]; domains: Domain[]; processes: Process[]; lines: Line[]; layouts: MapLayout[]; settings: Settings[] }
/** `entities` predates the secret scan and duplicate removal; consumers read `served`. */
export interface Catalogue extends Result { entities: Entity[]; served: Served; settingsBroken: boolean }
interface Identified { source: Source; kind: keyof typeof schemas; name: string; passed?: Entity; other?: OtherResource }
const ignoredKinds = new Set(['API', 'Group', 'User', 'Location', 'Template']);
const pairs: Record<string, string> = { Component: 'backstage.io/v1alpha1', Resource: 'backstage.io/v1alpha1', System: 'backstage.io/v1alpha1', Domain: 'backstage.io/v1alpha1', Line: 'stackledger/v1alpha1', MapLayout: 'stackledger/v1alpha1', Settings: 'stackledger/v1alpha1', Process: 'stackledger/v1alpha1' };
const typePattern = /^[A-Za-z0-9._-]{1,63}$/;
function object(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function spec(entity: Identified): Record<string, unknown> { return object(entity.source.value.spec); }
function metadata(entity: Identified): Record<string, unknown> { return object(entity.source.value.metadata); }
function strings(value: unknown): string[] { return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []; }
function identityKey(kind: string, entityName: string): string { return `${kind.toLowerCase()}:${entityName.toLowerCase()}`; }
export function schemaProblems(source: Source, issues: z.core.$ZodIssue[]): Problem[] {
  const seen = new Set<string>();
  return issues.flatMap(issue => {
    const path = issue.path.map(part => typeof part === 'number' ? part : String(part));
    // A type error and its refinements describe the same broken field, not separate problems.
    const signature = JSON.stringify(path);
    if (issue.code !== 'unrecognized_keys' && seen.has(signature)) return [];
    if (issue.code !== 'unrecognized_keys') seen.add(signature);
    if (issue.code === 'unrecognized_keys') return issue.keys.map(key => problem(source, [...path, key], 'Unlisted field', 'error', true));
    // Zod messages may include enum/input text; generate only known rule text or type names.
    let message = 'Invalid value';
    if (issue.code === 'invalid_type') message = `Expected ${issue.expected}`;
    else if (issue.code === 'invalid_value') message = `Allowed values: ${issue.values.map(String).join(', ')}`;
    else if (issue.code === 'too_small') message = `Must have minimum ${String(issue.minimum)}`;
    else if (issue.code === 'too_big') message = `Must have maximum ${String(issue.maximum)}`;
    else if (issue.code === 'custom' || issue.code === 'invalid_format') message = issue.message;
    // A station's position is one field: point to that entry rather than an invalid tuple index.
    const stationPath = path[0] === 'spec' && path[1] === 'stations' ? path.slice(0, 3) : path;
    return [problem(source, stationPath, message)];
  });
}
export function sortProblems(problems: Problem[]): Problem[] {
  return problems.sort((a, b) => compareText(a.path, b.path) || a.line - b.line || a.column - b.column
    || compareText(a.field ?? '', b.field ?? '') || (a.severity === b.severity ? 0 : a.severity === 'error' ? -1 : 1) || compareText(a.message, b.message));
}
/** The `stackledger/` annotations of a `System` or a `Domain`: a malformed value is an error on the annotation
 * (its value is never repeated), an unknown key a warning on the key. Whether a map or a marketplace exists is checked across documents. */
function productAnnotations(source: Source, kind: 'System' | 'Domain', annotations: Record<string, string>): Problem[] {
  const found: Problem[] = [], allowed = kind === 'System' ? SYSTEM_KEYS : DOMAIN_KEYS;
  for (const [key, value] of Object.entries(annotations)) {
    if (!key.startsWith('stackledger/')) continue;
    const path: FieldPath = ['metadata', 'annotations', key];
    if (!allowed.includes(key)) { found.push(problem(source, path, `Unknown ${kind === 'System' ? 'product' : 'family'} annotation; allowed keys: ${allowed.join(', ')}`, 'warning', true)); continue; }
    if (key === CHANNEL_KEY && !parseChannels(value)) found.push(problem(source, path, `Channels must be one to 10 distinct identifiers of lowercase letters, digits and hyphens, separated by commas`));
    else if (key === SPDX_KEY && !isSpdxExpression(value)) found.push(problem(source, path, 'Must be an SPDX licence expression of at most 100 characters, such as MIT or (Apache-2.0 OR MIT)'));
    else if (key === MARKETPLACE_KEY && !marketplaceName(value)) found.push(problem(source, path, 'Marketplace name must be lowercase letters and digits with hyphens between them'));
  }
  return found;
}
/** Warnings for settings the one-site build no longer uses (ADR 13): `spec.sites` is ignored and
 * `spec.views.staff.hide` no longer hides anything on the site. A key with an error of its own gets
 * the error only. */
function deprecatedSettings(source: Source, fieldProblems: readonly Problem[]): Problem[] {
  const spec = object(source.value.spec);
  const broken = (key: string) => fieldProblems.some(p => p.field === key || p.field?.startsWith(`${key}[`) || p.field?.startsWith(`${key}.`));
  const warnings: Problem[] = [];
  if (Object.hasOwn(spec, 'sites') && !broken('spec.sites')) {
    warnings.push(problem(source, ['spec', 'sites'], 'Ignored: stackledger build writes one site at the root, so spec.sites has no effect; remove it', 'warning'));
  }
  const hide = Object.hasOwn(object(object(spec.views).staff), 'hide');
  if (hide && !broken('spec.views.staff.hide')) {
    warnings.push(problem(source, ['spec', 'views', 'staff', 'hide'], 'Deprecated: the site shows every licence field, so this list hides nothing on it; only the deprecated staff view of stackledger mcp and map reads it', 'warning'));
  }
  return warnings;
}
/** `skillItems` is the skill set the stops and stations of named maps are checked against; undefined when no set is read. */
export function validateLoaded(loaded: Loaded, skillItems?: readonly SetItem[]): Catalogue {
  const problems = [...loaded.problems];
  const identities: Identified[] = [];
  const entities: Entity[] = [];
  let ignored = 0, settingsBroken = loaded.settingsUnread ?? false;
  // Any error on a document that looks like Settings must make the staff view fail closed.
  const settingsLike = (source: Source) => typeof source.value.kind === 'string' && source.value.kind.toLowerCase() === 'settings';
  function check(source: Source): void {
    const value = source.value;
    const kind = value.kind;
    if (typeof kind !== 'string' || !kind) { problems.push(problem(source, ['kind'], 'kind is required')); return; }
    if (ignoredKinds.has(kind)) { ignored++; return; }
    if (!Object.hasOwn(pairs, kind) || value.apiVersion !== pairs[kind]) {
      problems.push(problem(source, [Object.hasOwn(pairs, kind) ? 'apiVersion' : 'kind'],
        Object.hasOwn(pairs, kind) ? `Supported pair: ${pairs[kind]} ${kind}` : 'Supported kinds: Component, Resource, System, Domain, Line, MapLayout, Settings, Process')); return;
    }
    const entityName = object(value.metadata).name;
    const parsedName = name.safeParse(entityName);
    if (!parsedName.success) { problems.push(problem(source, ['metadata', 'name'], 'Name must be 1–63 ASCII letters, digits, dots, underscores or hyphens, with alphanumeric ends')); return; }
    const entity: Identified = { source, kind: kind as Identified['kind'], name: parsedName.data };
    identities.push(entity);
    const namespace = metadata(entity).namespace;
    if (namespace !== undefined && namespace !== 'default') problems.push(problem(source, ['metadata', 'namespace'], 'Namespaces are not supported; treated as default', 'warning'));
    if (kind === 'Resource') {
      const type = spec(entity).type;
      if (typeof type !== 'string' || !type) { problems.push(problem(source, ['spec', 'type'], 'spec.type is required')); return; }
      if (type !== 'licence') {
        ignored++;
        if (/^(licence|license)$/i.test(type)) problems.push(problem(source, ['spec', 'type'], 'Not read as a licence; use exactly licence', 'warning'));
        entity.other = typePattern.test(type) ? { ref: `resource:${entity.name}`, type } : { ref: `resource:${entity.name}` };
        return;
      }
    }
    const parsed = schemas[entity.kind].safeParse(value);
    const fieldProblems = parsed.success ? [] : schemaProblems(source, parsed.error.issues);
    if (kind === 'Component' || kind === 'Resource' || kind === 'System' || kind === 'Domain') {
      // JavaScript coerces mapping keys to strings; retain YAML's original key types for this rule.
      for (const field of ['labels', 'annotations']) {
        const mapping = resolveNode(source, sourceNode(source, ['metadata', field]));
        if (isMap(mapping)) for (const pair of mapping.items) {
          const key = resolveNode(source, pair.key as Node | null);
          if (!isScalar(key) || typeof key.value !== 'string') {
            fieldProblems.push(problem(source, ['metadata', field, String(key)], 'Mapping keys must be strings', 'error', true));
          }
        }
      }
    }
    if (parsed.success && (kind === 'System' || kind === 'Domain')) fieldProblems.push(...productAnnotations(source, kind, (parsed.data.metadata as { annotations?: Record<string, string> }).annotations ?? {}));
    // Links are warnings: an entry that breaks the rule is not shown, and never stops the document.
    if (parsed.success && (kind === 'Component' || kind === 'Resource' || kind === 'System' || kind === 'Domain')) {
      for (const link of readLinks((parsed.data.metadata as { links?: unknown }).links).problems) problems.push(problem(source, link.path, link.message, 'warning'));
    }
    // Deprecated settings (catalogue: Deprecated site settings, Deprecated staff hide list): a warning, never a silent change.
    if (kind === 'Settings') problems.push(...deprecatedSettings(source, fieldProblems));
    if (fieldProblems.some(p => p.severity === 'error') || !parsed.success) { problems.push(...fieldProblems); return; }
    problems.push(...fieldProblems);
    entities.push(parsed.data);
    const secrets = scanSecrets(source);
    problems.push(...secrets);
    if (!secrets.some(p => p.severity === 'error')) entity.passed = parsed.data;
  }
  for (const source of loaded.sources) {
    const before = problems.length;
    check(source);
    if (settingsLike(source) && problems.slice(before).some(p => p.severity === 'error')) settingsBroken = true;
  }
  // Duplicate identity has precedence over every cross-document use, regardless of field validity.
  const first = new Map<string, Identified>();
  const unique: Identified[] = [];
  for (const entity of identities) {
    const key = identityKey(entity.kind, entity.name), earlier = first.get(key);
    if (earlier) {
      problems.push(problem(entity.source, ['metadata', 'name'], `Duplicate name; earlier document is in ${earlier.source.path}`));
      if (entity.kind === 'Settings') settingsBroken = true;
    } else { first.set(key, entity); unique.push(entity); }
  }
  const failedProcesses = crossCheck(unique, first, problems, skillItems);
  // A process with a hole in its steps would mislead, so one with a cross-document error is not served (design 8).
  for (const entity of failedProcesses) delete entity.passed;
  processAnnotations(unique, problems);
  discoveryAnnotations(unique, problems);
  if (unique.filter(e => e.kind === 'Settings').length > 1) settingsBroken = true;
  sortProblems(problems);
  const served: Served = { components: [], licences: [], resources: [], systems: [], domains: [], processes: [], lines: [], layouts: [], settings: [] };
  for (const entity of unique) {
    if (entity.other) served.resources.push(entity.other);
    else if (entity.passed) {
      if (entity.kind === 'Component') served.components.push(entity.passed as Component);
      else if (entity.kind === 'Resource') served.licences.push(entity.passed as Licence);
      else if (entity.kind === 'System') served.systems.push(entity.passed as System);
      else if (entity.kind === 'Domain') served.domains.push(entity.passed as Domain);
      else if (entity.kind === 'Process') served.processes.push(entity.passed as Process);
      else if (entity.kind === 'Line') served.lines.push(entity.passed as Line);
      else if (entity.kind === 'MapLayout') served.layouts.push(entity.passed as MapLayout);
      else served.settings.push(entity.passed as Settings);
    }
  }
  // Valid non-mapping documents also count, although they have no Source to check.
  const documents = loaded.sources.length - ignored + loaded.problems.filter(p => p.message === 'Document must be a mapping' || p.message === 'Document cannot be expanded safely').length;
  return { entities, served, settingsBroken, problems, summary: { files: loaded.files, documents, ignored,
    errors: problems.filter(p => p.severity === 'error').length, warnings: problems.filter(p => p.severity === 'warning').length } };
}
/** What the named-map checks need of a skill set: undefined when none is read (skill references are only warned about). */
type SkillItems = readonly SetItem[] | undefined;
function crossCheck(unique: Identified[], first: Map<string, Identified>, problems: Problem[], skillItems: SkillItems): Set<Identified> {
  const failedProcesses = new Set<Identified>();
  function add(entity: Identified, path: FieldPath, message: string, severity: Problem['severity'] = 'error', key = false) {
    problems.push(problem(entity.source, path, message, severity, key));
    if (severity === 'error' && entity.kind === 'Process') failedProcesses.add(entity);
  }
  const lookup = skillItems ? lookupIn(skillItems) : undefined;
  /** A skill reference of a stop or station: its key `kind:name` as resolved, or undefined with a problem at it. */
  function skillTarget(entity: Identified, value: string, path: FieldPath, key: boolean): string | undefined {
    const ref = parseSkillRef(value);
    if (!ref) return;
    if (!lookup) { add(entity, path, 'Skill item not checked: no skill folders are read', 'warning', key); return `${ref.kind}:${ref.name}`; }
    const found = lookup(ref);
    if (found && 'item' in found) return `${ref.kind}:${found.item.name}`;
    add(entity, path, lookupMessage(ref, found), 'error', key);
    return undefined;
  }
  /** What a stop or station names: a component key, or a skill key when `skills` is true. */
  function target(entity: Identified, value: string, path: FieldPath, dependency = false, key = false, skills = false): string | undefined {
    if (!dependency && parseSkillRef(value)) {
      if (!skills) { add(entity, path, 'A skill station belongs on a named map', 'error', key); return; }
      return skillTarget(entity, value, path, key);
    }
    const ref = reference(value);
    if (!ref) { add(entity, path, 'Reference needs a kind: use kind:name or kind:default/name', 'error', key); return; }
    if (dependency && (ref.namespace !== 'default' || !['component', 'resource'].includes(ref.kind))) {
      add(entity, path, 'Reference is not checked (unsupported kind or namespace)', 'warning', key); return;
    }
    if (ref.namespace !== 'default') { add(entity, path, 'Reference namespace must be default', 'error', key); return; }
    if (!dependency && ref.kind !== 'component') { add(entity, path, skills ? 'Stops and stations must be components or skill items' : 'Stops and stations must be components', 'error', key); return; }
    if (!first.has(ref.key)) { add(entity, path, 'Reference target does not exist', 'error', key); return; }
    return ref.key;
  }
  const components = unique.filter(e => e.kind === 'Component');
  const lines = unique.filter(e => e.kind === 'Line');
  const layouts = unique.filter(e => e.kind === 'MapLayout');
  // A layout with spec.lines is a named map; the others are the software map, of which only the earliest counts.
  const isNamed = (layout: Identified) => spec(layout).lines !== undefined;
  const software = layouts.filter(layout => !isNamed(layout));
  const named = layouts.filter(isNamed);
  const layout = software[0];
  for (const later of software.slice(1)) add(later, [], `Only one MapLayout is allowed; earlier document is in ${layout!.source.path}`);
  const settings = unique.filter(e => e.kind === 'Settings');
  for (const later of settings.slice(1)) add(later, [], `Only one Settings is allowed; earlier document is in ${settings[0]!.source.path}`);
  for (const component of components) {
    const dependencies = spec(component).dependsOn;
    if (Array.isArray(dependencies)) dependencies.forEach((value, index) => { if (typeof value === 'string') target(component, value, ['spec', 'dependsOn', index], true); });
  }
  // Which named maps list each line (by lower-cased name), and what each named map's lines are.
  const claims = new Map<string, Identified[]>();
  const lineNames = new Map(lines.map(line => [line.name.toLowerCase(), line]));
  const mapLines = new Map<Identified, Identified[]>();
  for (const map of named) {
    const listed: Identified[] = [], seen = new Set<string>();
    const value = spec(map).lines;
    if (Array.isArray(value)) value.forEach((entry, index) => {
      if (typeof entry !== 'string') return;
      const path: FieldPath = ['spec', 'lines', index], key = entry.toLowerCase(), line = lineNames.get(key);
      if (seen.has(key)) { add(map, path, 'Line is already listed'); return; }
      seen.add(key);
      if (!line) { add(map, path, 'Reference target does not exist'); return; }
      listed.push(line);
      claims.set(key, [...(claims.get(key) ?? []), map]);
    });
    mapLines.set(map, listed);
  }
  const codes = new Map<string, Identified>(), colors = new Map<string, Identified>();
  /** The first stop of each key, per line. */
  const lineStops = new Map<Identified, Map<string, { path: FieldPath }>>();
  for (const line of lines) {
    for (const [field, seen, severity] of [['code', codes, 'error'], ['color', colors, 'warning']] as const) {
      const value = spec(line)[field];
      if (typeof value !== 'string') continue;
      const previous = seen.get(value.toLowerCase());
      if (previous) add(line, ['spec', field], `Shared ${field}; earlier line ${previous.name} is in ${previous.source.path}`, severity);
      else seen.set(value.toLowerCase(), line);
    }
    const seenStops = new Set<string>(), mine = new Map<string, { path: FieldPath }>();
    lineStops.set(line, mine);
    const stops = spec(line).stops;
    if (Array.isArray(stops)) stops.forEach((value, index) => {
      if (typeof value !== 'string') return;
      const path: FieldPath = ['spec', 'stops', index], key = target(line, value, path, false, false, true);
      if (!key) return;
      if (seenStops.has(key)) add(line, path, key.startsWith('component:') ? 'Component is visited more than once' : 'Item is visited more than once');
      seenStops.add(key);
      if (!mine.has(key)) mine.set(key, { path });
      // A skill that no named map draws is a mistake worth saying once.
      if (!key.startsWith('component:') && !claims.has(line.name.toLowerCase())) add(line, path, 'No named map lists this line, so no map draws this skill item', 'warning');
    });
  }
  /** The stations of one layout, keyed as the stops are, with the first entry of each. */
  function stationsOf(map: Identified, skills: boolean): Map<string, { entity: Identified; path: FieldPath }> {
    const stations = new Map<string, { entity: Identified; path: FieldPath }>();
    const positions = new Map<string, string>();
    for (const [name, position] of Object.entries(object(spec(map).stations))) {
      const path: FieldPath = ['spec', 'stations', name], key = target(map, name, path, false, true, skills);
      if (!key) continue;
      if (Array.isArray(position) && position.length === 2 && position.every(v => Number.isInteger(v) && v >= 0)) {
        const cell = position.join(',');
        const earlier = positions.get(cell);
        if (earlier) add(map, path, `Position already used by ${earlier}`, 'error', true);
        else positions.set(cell, name);
        if (!skills || !stations.has(key)) stations.set(key, { entity: map, path });
        else add(map, path, `Item is already placed by ${stations.get(key)!.path.join('.')}`, 'error', true);
      }
    }
    return stations;
  }
  /** Stops without a position and positions without a stop, for one map. */
  function agree(map: Identified | undefined, drawn: Identified[], stations: Map<string, { entity: Identified; path: FieldPath }>): void {
    const stops = new Map<string, { entity: Identified; path: FieldPath }>();
    for (const line of drawn) for (const [key, stop] of lineStops.get(line) ?? []) if (!stops.has(key)) stops.set(key, { entity: line, path: stop.path });
    const where = map && isNamed(map) ? ` on map ${map.name}` : '';
    // The software map never draws a skill item: the warning about the line says so already.
    for (const [key, stop] of stops) if (!stations.has(key) && (key.startsWith('component:') || (map && isNamed(map)))) add(stop.entity, stop.path, `No position${where}; the map will place this ` + (key.startsWith('component:') ? 'component' : 'item'), 'warning');
    if (map) for (const [key, station] of stations) if (!stops.has(key)) add(station.entity, station.path, 'No line stops here' + where + '; the map will not show this ' + (key.startsWith('component:') ? 'component' : 'item'), 'warning', true);
  }
  const zones = new Set<string>();
  const softStations = layout ? stationsOf(layout, false) : new Map<string, { entity: Identified; path: FieldPath }>();
  if (layout) {
    if (Array.isArray(spec(layout).zones)) (spec(layout).zones as unknown[]).forEach((zone, index) => {
      const value = object(zone).name;
      if (typeof value === 'string') {
        if (zones.has(value.toLowerCase())) add(layout, ['spec', 'zones', index, 'name'], 'Duplicate zone name');
        else zones.add(value.toLowerCase());
      }
      if (object(zone).members !== undefined) add(layout, ['spec', 'zones', index, 'members'], 'Only a named map lists zone members');
    });
  }
  // The software map draws the lines no named map lists; each named map its own.
  agree(layout, lines.filter(line => !claims.has(line.name.toLowerCase())), softStations);
  for (const map of named) {
    const stations = stationsOf(map, true);
    agree(map, mapLines.get(map) ?? [], stations);
    const names = new Set<string>();
    if (Array.isArray(spec(map).zones)) (spec(map).zones as unknown[]).forEach((zone, index) => {
      const value = object(zone).name;
      if (typeof value === 'string') {
        if (names.has(value.toLowerCase())) add(map, ['spec', 'zones', index, 'name'], 'Duplicate zone name');
        else names.add(value.toLowerCase());
      }
      const members = object(zone).members;
      if (Array.isArray(members)) members.forEach((member, at) => {
        if (typeof member !== 'string') return;
        const path: FieldPath = ['spec', 'zones', index, 'members', at], key = target(map, member, path, false, false, true);
        if (key && !stations.has(key)) add(map, path, 'Member is not a station of this map');
      });
    });
  }
  // Products and families (catalogue: Product and family references, Marketplace and family map): only valid documents are targets.
  const validNames = (kind: Identified['kind']) => new Set(unique.filter(e => e.kind === kind && e.passed).map(e => e.name.toLowerCase()));
  const domainNames = validNames('Domain'), systemNames = validNames('System');
  const annotationOf = (entity: Identified, key: string): string | undefined => {
    const value = object(metadata(entity).annotations)[key];
    return typeof value === 'string' ? value : undefined;
  };
  for (const system of unique.filter(e => e.kind === 'System' && e.passed)) {
    const domain = spec(system).domain;
    if (domain !== undefined) {
      const target = targetName(domain, 'domain');
      if (target === undefined || !domainNames.has(target)) add(system, ['spec', 'domain'], 'Family does not exist or is not a valid domain; this product belongs to no family', 'warning');
    }
  }
  for (const component of components) {
    const product = spec(component).system;
    if (product === undefined) continue;
    const target = targetName(product, 'system');
    if (target === undefined || !systemNames.has(target)) add(component, ['spec', 'system'], 'Product does not exist or is not a valid system; this component is a part of no product', 'warning');
  }
  const passedMaps = (wanted: (layout: Identified) => boolean) => new Set(layouts.filter(layout => layout.passed && wanted(layout)).map(layout => layout.name.toLowerCase()));
  const namedMaps = passedMaps(isNamed), softwareMaps = passedMaps(layout => !isNamed(layout));
  const markets = skillItems ? new Set(skillItems.flatMap(item => item.marketplace ? [lowerAscii(item.marketplace)] : [])) : undefined;
  for (const domain of unique.filter(e => e.kind === 'Domain' && e.passed)) {
    const map = annotationOf(domain, MAP_KEY);
    if (map === undefined) continue;
    const path: FieldPath = ['metadata', 'annotations', MAP_KEY];
    if (namedMaps.has(lowerAscii(map))) continue;
    add(domain, path, softwareMaps.has(lowerAscii(map)) ? 'Must name a named map, not the software map' : 'Reference target does not exist: no named map has this name');
  }
  for (const system of unique.filter(e => e.kind === 'System' && e.passed)) {
    const market = annotationOf(system, MARKETPLACE_KEY);
    if (market !== undefined && markets && !markets.has(lowerAscii(market))) add(system, ['metadata', 'annotations', MARKETPLACE_KEY], `Marketplace ${market} is not in the skill set`, 'warning');
  }
  for (const component of components) {
    const zone = object(metadata(component).labels)['stackledger/zone'];
    if (typeof zone === 'string' && !zones.has(zone.toLowerCase())) add(component, ['metadata', 'labels', 'stackledger/zone'], 'Zone is not declared in the layout');
  }
  // Processes (catalogue: Process source, What a step uses): the references of a source and of each step.
  for (const process of unique.filter(e => e.kind === 'Process')) {
    const source = spec(process).source;
    if (typeof source === 'string' && parseSkillRef(source)) skillTarget(process, source, ['spec', 'source'], false);
    const steps = spec(process).steps;
    if (Array.isArray(steps)) steps.forEach((step, at) => {
      const uses = object(step).uses;
      if (!Array.isArray(uses)) return;
      const seen = new Set<string>();
      uses.forEach((value, index) => {
        if (typeof value !== 'string') return;
        const path: FieldPath = ['spec', 'steps', at, 'uses', index];
        let key: string | undefined;
        if (parseSkillRef(value)) key = skillTarget(process, value, path, false);
        else {
          const ref = reference(value);
          if (!ref || ref.kind !== 'component' || ref.namespace !== 'default') { add(process, path, 'A step uses components and skill items: write component:<name>, skill:<name>, playbook:<name> or agent:<name>'); return; }
          if (!first.has(ref.key)) { add(process, path, 'Reference target does not exist'); return; }
          key = ref.key;
        }
        if (key === undefined) return;
        if (seen.has(key)) add(process, path, 'Item is already used by this step');
        seen.add(key);
      });
    });
  }
  return failedProcesses;
}
/** `stackledger/processes` of served components and systems (catalogue: Processes annotation): warnings only.
 * A name matches a valid process, ignoring ASCII case; a Resource's annotation is not read. */
function processAnnotations(unique: Identified[], problems: Problem[]): void {
  const valid = new Set(unique.filter(e => e.kind === 'Process' && e.passed).map(e => e.name.toLowerCase()));
  for (const entity of unique) {
    if ((entity.kind !== 'Component' && entity.kind !== 'System') || !entity.passed) continue;
    const annotations = (entity.passed as Component | System).metadata.annotations;
    if (annotations?.[PROCESSES_KEY] === undefined) continue;
    const path: FieldPath = ['metadata', 'annotations', PROCESSES_KEY];
    const declared = declaredProcesses(annotations);
    if (declared.empty) problems.push(problem(entity.source, path, 'Empty process name in the list', 'warning'));
    if (declared.repeated) problems.push(problem(entity.source, path, 'A process name is written twice in the list', 'warning'));
    for (const name of declared.names) {
      if (!valid.has(name.toLowerCase())) problems.push(problem(entity.source, path, `Process ${JSON.stringify(withoutControls(name))} does not exist or is not valid; this item follows no process by it`, 'warning'));
    }
  }
}
/** Discovery annotations of served components (design D8): all warnings, never errors.
 * Only components that passed every document check, secret scan included, are read, in document order,
 * so the earlier component of a claimed identifier is the one `stackledger drift` lists first too. */
function discoveryAnnotations(unique: Identified[], problems: Problem[]): void {
  const claimed = new Map<string, string>();
  for (const entity of unique) {
    if (entity.kind !== 'Component' || !entity.passed) continue;
    const annotations = (entity.passed as Component).metadata.annotations ?? {};
    const ref = `component:${entity.name}`;
    for (const [key, value] of Object.entries(annotations)) {
      if (!key.startsWith(ANNOTATION_PREFIX)) continue;
      const path: FieldPath = ['metadata', 'annotations', key];
      if (key === PROCESSES_KEY) continue;
      if (key === JOURNEYS_KEY) {
        const journeys = declaredJourneys(annotations);
        if (journeys.empty) problems.push(problem(entity.source, path, 'Empty journey name in the list', 'warning'));
        if (journeys.repeated) problems.push(problem(entity.source, path, 'A journey name is written twice in the list', 'warning'));
        continue;
      }
      const source = annotationSource(key);
      if (!source) { problems.push(problem(entity.source, path, `Unknown discovery annotation; allowed keys: ${ALLOWED_KEYS.join(', ')}`, 'warning', true)); continue; }
      const { ids, empty } = identifiers(value);
      if (empty) problems.push(problem(entity.source, path, 'Empty identifier in the list', 'warning'));
      for (const id of new Set(ids.map(id => normaliseId(source, id)))) {
        const earlier = claimed.get(`${source}\0${id}`);
        if (earlier === undefined) claimed.set(`${source}\0${id}`, ref);
        else if (earlier !== ref) problems.push(problem(entity.source, path, `Identifier already listed by ${earlier}`, 'warning'));
      }
    }
  }
}
export async function validateFolder(folder: string, skillItems?: readonly SetItem[]): Promise<Catalogue> { return validateLoaded(await loadFolder(folder), skillItems); }

/** In-memory entry point preserves exactly the same ordering and parser behavior as disk input. */
export function validateSources(sources: Source[], problems: Problem[] = [], files = new Set(sources.map(s => s.path)).size, settingsUnread = false): Catalogue {
  return validateLoaded({ sources: [...sources].sort((a, b) => compareText(a.path, b.path)), problems, files, settingsUnread });
}
