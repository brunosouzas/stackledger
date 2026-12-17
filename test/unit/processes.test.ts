/** The Process kind and its annotation (catalogue spec: Supported kinds, Process fields, Process source, Process
 * steps, What a step uses, Processes annotation, Processes are scanned, Fields outside the format, Discovery
 * annotations; validate-command: Skills for named maps). Run npm test. Fictitious Loomwork data.
 */
import { describe, expect, test } from 'vitest';
import { stringify } from 'yaml';
import { parseSource } from '../../src/source.js';
import { validateLoaded } from '../../src/validate.js';
import type { SetItem } from '../../src/skills/lines.js';
import { check, component, errors, licence, process, set, settings, system } from './helpers.js';

const ITEMS: SetItem[] = [{ name: 'change-flow', plain: 'change-flow', kind: 'skill' }, { name: 'reviewer', plain: 'reviewer', kind: 'agent' }];
/** Validate with a skill set, as `stackledger validate --skills` does. */
function checkWith(items: readonly SetItem[] | undefined, ...documents: unknown[]) {
  const parsed = documents.map((doc, i) => parseSource(`${String(i).padStart(3, '0')}.yaml`, stringify(doc)));
  return validateLoaded({ sources: parsed.flatMap(p => p.sources), problems: parsed.flatMap(p => p.problems), files: parsed.length }, items);
}
const warnings = (...documents: unknown[]) => check(...documents).problems.filter(p => p.severity === 'warning');
const steps = (value: unknown, list: unknown[]) => set(value, 'spec.steps', list);
const note = (value: unknown, text: string) => set(value, 'metadata.annotations', { 'stackledger/processes': text });

describe('Supported kinds', () => {
  test('Unsupported pair', () => { expect(errors(set(component(), 'apiVersion', 'stackledger/v1alpha1'))).toMatchObject([{ field: 'apiVersion' }]); });
  test('Kind in the wrong case', () => {
    const result = errors(set(component(), 'kind', 'component'));
    expect(result).toHaveLength(1);
    for (const kind of ['Settings', 'System', 'Domain', 'Process']) expect(result[0]!.message).toContain(kind);
  });
  test('Settings is a supported kind', () => { expect(check(settings('settings', {})).problems).toEqual([]); });
  test('System in the wrong apiVersion', () => { expect(errors(set(system(), 'apiVersion', 'stackledger/v1alpha1'))).toMatchObject([{ field: 'apiVersion', message: 'Supported pair: backstage.io/v1alpha1 System' }]); });
  test('Process in the wrong apiVersion', () => { expect(errors(set(process(), 'apiVersion', 'backstage.io/v1alpha1'))).toMatchObject([{ field: 'apiVersion', message: 'Supported pair: stackledger/v1alpha1 Process' }]); });
});

describe('Process fields', () => {
  test('Minimal process', () => { expect(check(process()).problems).toEqual([]); });
  test('Unknown lifecycle', () => { expect(errors(set(process(), 'spec.lifecycle', 'retired'))).toMatchObject([{ field: 'spec.lifecycle' }]); });
  test('Body field', () => { expect(errors(set(process(), 'spec.body', 'The prose.'))).toMatchObject([{ field: 'spec.body' }]); });
  test('Long title', () => {
    expect(errors(set(process(), 'metadata.title', 'x'.repeat(61)))).toMatchObject([{ field: 'metadata.title' }]);
    expect(check(set(process(), 'metadata.title', 'x'.repeat(60))).problems).toEqual([]);
  });
  test('Description on a process', () => { expect(errors(set(process(), 'metadata.description', 'text'))).toMatchObject([{ field: 'metadata.description' }]); });
  test('Long summary', () => {
    expect(errors(set(process(), 'spec.summary', 'x'.repeat(301)))).toMatchObject([{ field: 'spec.summary' }]);
    expect(check(set(process(), 'spec.summary', 'x'.repeat(300))).problems).toEqual([]);
  });
  test('Owner is required', () => { expect(errors(set(process(), 'spec.owner', undefined))).toMatchObject([{ field: 'spec.owner' }]); });
});

describe('Process source', () => {
  test('Link source', () => { expect(check(set(process(), 'spec.source', 'https://wiki.example.com/handbook/change')).problems).toEqual([]); });
  test('Skill source without a skill set', () => {
    const result = check(set(process(), 'spec.source', 'skill:change-flow'));
    expect(result.problems).toMatchObject([{ severity: 'warning', field: 'spec.source', message: 'Skill item not checked: no skill folders are read' }]);
  });
  test('Skill source with a skill set', () => {
    expect(checkWith(ITEMS, set(process(), 'spec.source', 'skill:change-flow')).problems).toEqual([]);
    expect(checkWith(ITEMS, set(process(), 'spec.source', 'skill:ghost')).problems).toMatchObject([{ severity: 'error', field: 'spec.source' }]);
  });
  test('Neither', () => {
    expect(errors(set(process(), 'spec.source', 'the handbook'))).toMatchObject([{ field: 'spec.source' }]);
    expect(errors(set(process(), 'spec.source', 'https://user:pw@wiki.example.com/'))).toMatchObject([{ field: 'spec.source' }]);
  });
});

describe('Process steps', () => {
  test('Step with a gate', () => { expect(check(steps(process(), [{ name: 'Review', gate: { role: 'group:loomwork', decides: 'merge' } }, { name: 'Ship' }])).problems).toEqual([]); });
  test('One step', () => { expect(errors(steps(process(), [{ name: 'Only' }]))).toMatchObject([{ field: 'spec.steps' }]); });
  test('Thirteen steps', () => {
    const many = (count: number) => Array.from({ length: count }, (_, i) => ({ name: `Step ${i}` }));
    expect(errors(steps(process(), many(13)))).toMatchObject([{ field: 'spec.steps' }]);
    expect(check(steps(process(), many(12))).problems).toEqual([]);
  });
  test('Same step name twice', () => { expect(errors(steps(process(), [{ name: 'Review' }, { name: 'Build' }, { name: 'review' }]))).toMatchObject([{ field: 'spec.steps[2].name' }]); });
  test('Step name past the limits', () => {
    const result = errors(steps(process(), [{ name: 'x'.repeat(41) }, { name: '   ' }, { name: 'a\u001bb' }]));
    expect(result.map(p => p.field)).toEqual(['spec.steps[0].name', 'spec.steps[1].name', 'spec.steps[2].name']);
    expect(check(steps(process(), [{ name: 'x'.repeat(40) }, { name: 'Two' }])).problems).toEqual([]);
  });
  test('Long role', () => {
    expect(errors(steps(process(), [{ name: 'A', gate: { role: 'x'.repeat(61), decides: 'merge' } }, { name: 'B' }]))).toMatchObject([{ field: 'spec.steps[0].gate.role' }]);
  });
  test('Gate that decides something else', () => {
    expect(errors(steps(process(), [{ name: 'A', gate: { role: 'group:loomwork', decides: 'deploy' } }, { name: 'B' }]))).toMatchObject([{ field: 'spec.steps[0].gate.decides' }]);
  });
  test('Branches', () => { expect(errors(steps(process(), [{ name: 'A', next: ['B'] }, { name: 'B' }]))).toMatchObject([{ field: 'spec.steps[0].next' }]); });
});

describe('What a step uses', () => {
  const using = (...uses: string[]) => steps(process(), [{ name: 'Review', uses }, { name: 'Ship' }]);
  test('Component and skill', () => {
    expect(checkWith(ITEMS, using('component:github', 'agent:reviewer'), component('github')).problems).toEqual([]);
  });
  test('Component that does not exist', () => { expect(errors(using('component:ghost'))).toMatchObject([{ field: 'spec.steps[0].uses[0]' }]); });
  test('Eleven uses and a repeat', () => {
    const eleven = Array.from({ length: 11 }, (_, i) => `component:c${i}`);
    const found = check(steps(process(), [{ name: 'A', uses: eleven }, { name: 'B', uses: ['component:github', 'component:GitHub'] }]), component('github'), ...eleven.map(name => component(name.slice(10))))
      .problems.filter(p => p.severity === 'error');
    expect(found.map(p => p.field)).toEqual(['spec.steps[0].uses', 'spec.steps[1].uses[1]']);
  });
  test('Licence in uses', () => {
    const found = errors(using('resource:licence-editor'), licence('licence-editor'));
    expect(found).toMatchObject([{ field: 'spec.steps[0].uses[0]' }]);
    expect(found[0]!.message).toContain('components and skill items');
  });
  test('A process with a missing reference is not served', () => {
    const result = check(using('component:ghost'));
    expect(result.served.processes).toEqual([]);
    expect(check(process()).served.processes).toHaveLength(1);
  });
});

describe('Skills for named maps', () => {
  test('Process use not found', () => {
    const result = checkWith(ITEMS, steps(process(), [{ name: 'Review', uses: ['agent:ghost'] }, { name: 'Ship' }]));
    expect(result.problems).toMatchObject([{ path: '000.yaml', severity: 'error', field: 'spec.steps[0].uses[0]', line: expect.any(Number) }]);
  });
});

describe('Processes annotation', () => {
  test('Product follows a process', () => {
    const result = check(note(system('loomwork-cli'), 'Deliver-Change'), process('deliver-change'));
    expect(result.problems).toEqual([]);
  });
  test('Component follows a process', () => {
    const result = warnings(note(component('forge'), 'deliver-change, deliver-change'), process());
    expect(result).toMatchObject([{ field: 'metadata.annotations["stackledger/processes"]', message: expect.stringContaining('twice') }]);
  });
  test('Process that does not exist', () => {
    const result = check(note(component('forge'), 'ghost'));
    expect(result.summary.errors).toBe(0);
    expect(result.problems).toMatchObject([{ severity: 'warning', field: 'metadata.annotations["stackledger/processes"]', message: expect.stringContaining('"ghost"') }]);
  });
  test('A name matches ignoring ASCII case only', () => {
    // U+212A KELVIN SIGN is not an ASCII letter, so it does not match `keep`.
    expect(warnings(note(component('forge'), '\u212Aeep'), process('keep'))).toHaveLength(1);
  });
  test('A process with an error is not a target', () => {
    expect(warnings(note(component('forge'), 'deliver-change'), set(process(), 'spec.owner', undefined))).toHaveLength(1);
  });
  test('Empty name', () => { expect(warnings(note(component('forge'), 'deliver-change,,'), process())).toMatchObject([{ message: expect.stringContaining('Empty') }]); });
  test('A resource is not read', () => { expect(check(set(licence(), 'metadata.annotations', { 'stackledger/processes': 'ghost' })).problems).toEqual([]); });
});

describe('Processes are scanned', () => {
  test('Card number in a step', () => {
    const result = check(steps(process(), [{ name: '4111 1111 1111 1111' }, { name: 'Two' }]));
    expect(result.problems).toMatchObject([{ severity: 'error', field: 'spec.steps[0].name' }]);
    expect(result.problems[0]!.message).not.toContain('4111');
    expect(result.served.processes).toEqual([]);
  });
});

describe('Fields outside the format', () => {
  test('Typo in a process', () => {
    const result = errors(set(set(process(), 'spec.steps', undefined), 'spec.step', [{ name: 'A' }, { name: 'B' }]));
    expect(result.map(p => p.field).sort()).toEqual(['spec.step', 'spec.steps']);
  });
  test('Backstage fields stay accepted on a component and a system', () => {
    expect(check(set(component(), 'spec.providesApis', ['x']), set(system(), 'spec.type', 'product')).problems).toEqual([]);
  });
});

describe('Discovery annotations', () => {
  const annotated = (annotations: Record<string, string>) => set(component('editor'), 'metadata.annotations', annotations);
  test('Valid discovery annotations', () => { expect(check(annotated({ 'stackledger/brew': 'git, gh', 'stackledger/app': 'com.northwind.editor' })).problems).toEqual([]); });
  test('Unknown discovery source', () => {
    const result = check(annotated({ 'stackledger/brews': 'git' }));
    expect(result.problems).toMatchObject([{ severity: 'warning', field: 'metadata.annotations["stackledger/brews"]' }]);
    for (const key of ['stackledger/journeys', 'stackledger/processes']) expect(result.problems[0]!.message).toContain(key);
  });
  test('Empty identifier', () => { expect(check(annotated({ 'stackledger/brew': 'git,,gh' })).problems).toMatchObject([{ severity: 'warning' }]); });
  test('Other annotations untouched', () => { expect(check(annotated({ 'backstage.io/source-location': 'url:https://example.com/editor' })).problems).toEqual([]); });
});
