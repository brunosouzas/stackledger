/** Discovery annotations on components (catalogue spec, mac-discovery change). Run npm test.
 * The validate stage reads `stackledger/<source>` annotations of served components and warns about
 * unknown keys, empty identifiers and identifiers claimed by two components. Fictitious Northwind data.
 */
import { test, expect } from 'vitest';
import { component, check, licence, set } from './helpers.js';
import { identifiers, sameIdentifier } from '../../src/discovery/annotations.js';

const annotated = (name: string, annotations: Record<string, string>) => set(component(name), 'metadata.annotations', annotations);

test('Valid discovery annotations', () => {
  const result = check(annotated('editor', { 'stackledger/brew': 'git, gh', 'stackledger/app': 'com.northwind.editor' }));
  expect(result.problems).toEqual([]);
  expect(identifiers('git, gh')).toEqual({ ids: ['git', 'gh'], empty: false });
});

test('Unknown discovery source', () => {
  const result = check(annotated('editor', { 'stackledger/brews': 'git' }));
  expect(result.problems).toHaveLength(1);
  expect(result.problems[0]).toMatchObject({ severity: 'warning', field: 'metadata.annotations["stackledger/brews"]' });
  for (const key of ['brew', 'cask', 'mas', 'app', 'launchd', 'mise', 'npm', 'pipx']) expect(result.problems[0]!.message).toContain(`stackledger/${key}`);
});

test('Empty identifier', () => {
  const result = check(annotated('editor', { 'stackledger/brew': 'git,,gh' }));
  expect(result.problems).toMatchObject([{ severity: 'warning', field: 'metadata.annotations["stackledger/brew"]' }]);
  expect(identifiers('git,,gh')).toEqual({ ids: ['git', 'gh'], empty: true });
});

test('Other annotations untouched', () => {
  const result = check(annotated('editor', { 'backstage.io/source-location': 'url:https://example.com/editor' }));
  expect(result.problems).toEqual([]);
});

test('Identifier claimed twice', () => {
  const result = check(annotated('editor', { 'stackledger/cask': 'northwind-editor' }), annotated('editor-beta', { 'stackledger/cask': 'northwind-editor' }));
  expect(result.problems).toHaveLength(1);
  expect(result.problems[0]).toMatchObject({ path: '001.yaml', severity: 'warning', field: 'metadata.annotations["stackledger/cask"]' });
  expect(result.problems[0]!.message).toContain('component:editor');
  // Compared as drift compares them: app ignores ASCII case, pipx folds separators.
  expect(sameIdentifier('app', 'COM.Northwind.Editor', 'com.northwind.editor')).toBe(true);
  expect(sameIdentifier('pipx', 'Northwind_Docs', 'northwind-docs')).toBe(true);
  expect(sameIdentifier('brew', 'Forge', 'forge')).toBe(false);
});

test('Same identifier for two sources', () => {
  const result = check(annotated('forge', { 'stackledger/brew': 'forge' }), annotated('forge-cli', { 'stackledger/npm': 'forge' }));
  expect(result.problems).toEqual([]);
});

test('Journeys annotation', () => {
  expect(check(annotated('editor', { 'stackledger/journeys': 'change, publish' })).problems).toEqual([]);
  // Several components may follow one journey.
  expect(check(annotated('editor', { 'stackledger/journeys': 'change' }), annotated('forge', { 'stackledger/journeys': 'change' })).problems).toEqual([]);
});

test('Empty and repeated journey names', () => {
  expect(check(annotated('editor', { 'stackledger/journeys': 'change,,publish' })).problems).toMatchObject([{ severity: 'warning', field: 'metadata.annotations["stackledger/journeys"]' }]);
  const repeated = check(annotated('editor', { 'stackledger/journeys': 'change, Change' })).problems;
  expect(repeated).toMatchObject([{ severity: 'warning', field: 'metadata.annotations["stackledger/journeys"]' }]);
  expect(repeated[0]!.message).toContain('twice');
});

test('The unknown-key warning names the journeys key; a licence is not read', () => {
  const unknown = check(annotated('editor', { 'stackledger/brews': 'git' })).problems;
  expect(unknown[0]!.message).toContain('stackledger/journeys');
  const onLicence = check(set(licence(), 'metadata.annotations', { 'stackledger/journeys': 'change,,x' })).problems;
  expect(onLicence).toEqual([]);
});
