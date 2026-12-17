/** The Processes division's data (catalogue-site spec: Process coverage, The path, Process names and order,
 * Processes module; build-command spec: Processes build report). Pure data tests of src/site/processes.ts
 * and src/site/home.ts on in-memory catalogues; Fictitious Loomwork data. Run npm test.
 */
import { describe, expect, test } from 'vitest';
import { buildProcesses, drawPath, flowSpec, type ProcessesData } from '../../src/site/processes.js';
import { processesModule } from '../../src/site/home.js';
import { check, component, process, set, system } from './helpers.js';

const note = (value: unknown, text: string) => set(value, 'metadata.annotations', { 'stackledger/processes': text });
const named = (name: string, lifecycle = 'active', title?: string) => set(set(process(name), 'spec.lifecycle', lifecycle), 'metadata.title', title);
const build = (...documents: unknown[]) => {
  const catalogue = check(...documents);
  expect(catalogue.summary.errors, JSON.stringify(catalogue.problems)).toBe(0);
  return buildProcesses({ catalogue, owners: new Map(), components: [] });
};
const data = (...documents: unknown[]): ProcessesData => build(...documents)!.data;

describe('Process coverage', () => {
  const gapped = () => data(
    note(system('loomwork-cli'), 'deliver-change'), system('loomwork-skills'),
    process('deliver-change'), process('audit'), named('release', 'deprecated'), note(component('forge'), 'release'));
  test('Gaps', () => {
    const found = gapped();
    expect(found.coverage.map(entry => entry.kind)).toEqual(['product', 'process', 'follower']);
    expect(found.coverage[0]).toMatchObject({ item: { title: 'loomwork-skills', href: 'products/loomwork-skills/' } });
    expect(found.coverage[1]).toMatchObject({ process: { title: 'audit', href: 'processes/audit/' } });
    expect(found.coverage[2]).toMatchObject({ item: { title: 'forge', href: 'software/forge/' }, process: { title: 'release', href: 'processes/release/' } });
    expect(processesModule(found)).toMatchObject({ word: '3 gaps', state: 'transitional' });
  });
  test('No gap', () => {
    const found = data(note(system('loomwork-cli'), 'deliver-change'), process('deliver-change'));
    expect(found.coverage).toEqual([]);
    expect(processesModule(found)).toMatchObject({ word: 'All declared', state: 'healthy' });
  });
  test('One gap is singular', () => { expect(processesModule(data(system('loomwork-cli'), process('deliver-change'), note(component('forge'), 'deliver-change')))).toMatchObject({ word: '1 gap' }); });
  test('Parts do not cover a product', () => {
    const found = data(system('loomwork-cli'), set(note(component('loomwork-cli'), 'deliver-change'), 'spec.system', 'loomwork-cli'), process('deliver-change'));
    expect(found.coverage).toMatchObject([{ kind: 'product', item: { href: 'products/loomwork-cli/' } }]);
    expect(found.processes[0]!.followers).toEqual([{ title: 'loomwork-cli', href: 'software/loomwork-cli/' }]);
  });
  test('No product', () => {
    expect(data(process('deliver-change'), note(component('forge'), 'deliver-change')).coverage).toEqual([]);
  });
});

describe('The path', () => {
  const stepsOf = (names: string[], gates = true) => names.map(name => ({ name, gate: gates ? { role: 'group:loomwork', decides: 'merge' } : undefined }));
  test('Twelve steps', () => {
    const names = ['Write the proposal', 'Review the spec', 'Implement the change', 'Open a draft pull request', 'Independent review', 'Mark ready for review',
      'Approve and merge', 'Verify after merge', 'Release the package', 'Deploy to production', 'Announce the release', 'Close the card'];
    const spec = flowSpec('Deliver a change', stepsOf(names).map(step => ({ name: step.name, gate: true }))) as { nodes: { row: number; col: number; icon: string }[]; id: string };
    expect(spec.id).toBe('process-path');
    expect(spec.nodes.map(node => node.row)).toEqual([0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2]);
    expect(spec.nodes.every(node => node.icon === 'decision')).toBe(true);
    const found = build(...[set(process('deliver-change'), 'spec.steps', stepsOf(names))]);
    expect(found!.notes).toEqual([]);
    expect(found!.data.processes[0]!.path).toBeDefined();
  });
  test('Path that does not fit', () => {
    const found = build(set(process('deliver-change'), 'spec.steps', [{ name: 'x'.repeat(40) }, { name: 'Merge' }]))!;
    expect(found.data.processes[0]!.path).toBeUndefined();
    expect(found.data.processes[0]!.steps).toHaveLength(2);
    expect(found.notes).toHaveLength(1);
    expect(found.notes[0]).toMatch(/^Process deliver-change: drawn as a list: .+/);
  });
  test('Backticks drawn as quotes and control characters left out', () => {
    const spec = flowSpec('Run `x`\u001b', [{ name: 'Run `npm test`', gate: false }, { name: 'Two', gate: false }]) as { title: string; description: string; nodes: { name: string }[] };
    expect(spec.title).toBe("Run 'x'");
    expect(spec.nodes[0]!.name).toBe("Run 'npm test'");
    expect(spec.description).not.toContain('`');
    expect(drawPath(spec as Record<string, unknown>)).toHaveProperty('path');
  });
  test('Four drawings', () => {
    const found = data(process('deliver-change')).processes[0]!.path!;
    expect(found.wide.light).toContain('process-path-title');
    expect(found.wide.dark).toContain('process-path-dark-title');
    expect(found.standing.light).toContain('process-path-standing-title');
    expect(found.standing.dark).toContain('process-path-standing-dark-title');
  });
});

describe('Process names and order', () => {
  test('Name without a title', () => { expect(data(process('release')).processes[0]).toMatchObject({ title: 'release', href: 'processes/release/' }); });
  test('Processes by shown name, ignoring case, then name', () => {
    const found = data(named('p1', 'active', 'beta'), named('p2', 'active', 'Alpha'), named('p3', 'active', 'gamma'), named('p4', 'active', 'alpha'));
    expect(found.list.map(row => row.title)).toEqual(['Alpha', 'alpha', 'beta', 'gamma']);
    expect(found.processes.map(page => page.name)).toEqual(['p2', 'p4', 'p1', 'p3']);
  });
  test('Gates in order', () => {
    const gate = { role: 'group:loomwork', decides: 'merge' };
    const found = data(
      set(process('deliver-change'), 'spec.steps', [{ name: 'A' }, { name: 'B', gate }, { name: 'C' }, { name: 'D', gate }]),
      set(process('audit'), 'spec.steps', [{ name: 'Look', gate }, { name: 'Report' }]));
    expect(found.gates.map(row => `${row.process.title} ${row.step}`)).toEqual(['audit 1', 'deliver-change 2', 'deliver-change 4']);
  });
  test('Software and skills by shown name, followers by shown name', () => {
    const found = data(set(component('zed'), 'metadata.title', 'Zed'), set(component('abe'), 'metadata.title', 'Abe'),
      set(process('deliver-change'), 'spec.steps', [{ name: 'A', uses: ['component:zed', 'component:abe'] }, { name: 'B', uses: ['component:zed'] }]),
      note(set(component('f2'), 'metadata.title', 'Second'), 'deliver-change'), note(set(component('f1'), 'metadata.title', 'First'), 'deliver-change'));
    const page = found.processes[0]!;
    expect(page.software.map(item => item.title)).toEqual(['Abe', 'Zed']);
    expect(page.followers.map(item => item.title)).toEqual(['First', 'Second']);
  });
});

describe('Processes annotation, on the site', () => {
  test('Component follows a process: once, though written twice', () => {
    const found = data(note(component('forge'), 'deliver-change, deliver-change'), process('deliver-change'));
    expect(found.processes[0]!.followers).toEqual([{ title: 'forge', href: 'software/forge/' }]);
  });
  test('Process that does not exist: no follower', () => {
    const found = data(note(component('forge'), 'ghost'), process('deliver-change'));
    expect(found.processes[0]!.followers).toEqual([]);
  });
  test('A name matches ignoring ASCII case only', () => {
    // U+212A KELVIN SIGN lowers to "k" in Unicode but is not an ASCII letter.
    const found = data(note(component('forge'), '\u212Aeep'), process('keep'));
    expect(found.processes[0]!.followers).toEqual([]);
  });
});

describe('Process names and order, ties', () => {
  test('Same shown name ignoring case: by name', () => {
    const found = data(set(process('p2'), 'metadata.title', 'Alpha'), set(process('p1'), 'metadata.title', 'alpha'));
    expect(found.processes.map(page => page.href)).toEqual(['processes/p1/', 'processes/p2/']);
  });
});

describe('Process coverage, order of followers', () => {
  test('Followers of deprecated processes by item, then process', () => {
    const found = data(named('beta', 'deprecated', 'beta'), named('alpha', 'deprecated', 'Alpha'),
      note(set(component('zed'), 'metadata.title', 'Zed'), 'beta, alpha'), note(set(component('abe'), 'metadata.title', 'Abe'), 'beta, alpha'));
    expect(found.coverage.filter(entry => entry.kind === 'follower').map(entry => entry.kind === 'follower' ? `${entry.item.title} ${entry.process.title}` : ''))
      .toEqual(['Abe Alpha', 'Abe beta', 'Zed Alpha', 'Zed beta']);
  });
});

describe('Process page content, impact', () => {
  test('A truncated impact is marked', () => {
    const catalogue = check(component('github'), set(process('deliver-change'), 'spec.steps', [{ name: 'A', uses: ['component:github'] }, { name: 'B' }]));
    const dependants = Array.from({ length: 500 }, (_, i) => ({ ref: `component:default/c${i}`, depth: 1 }));
    const built = buildProcesses({ catalogue, owners: new Map(), components: [{ slug: 'github', impact: { dependants, lines: [], truncated: true } }] as never });
    expect(built!.data.processes[0]!.software[0]).toMatchObject({ impact: 500, truncated: true });
  });
});

