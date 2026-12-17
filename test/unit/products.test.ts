/** Products and families: Domain and System, their annotations, references and entity links. Run npm test. */
import { test, expect } from 'vitest';
import { validateSources } from '../../src/validate.js';
import { parseSource } from '../../src/source.js';
import { stringify } from 'yaml';
import { component, licence, system, domain, layout, line, check, errors, set } from './helpers.js';

const note = (value: unknown, key: string, text: string) => set(value, 'metadata.annotations', { [key]: text });
const warnings = (...documents: unknown[]) => check(...documents).problems.filter(p => p.severity === 'warning');
const named = (name: string) => ({ ...layout(name), spec: { stations: { 'component:a': [0, 0], 'component:b': [1, 0] }, lines: ['ship'] } });

// Domain and System fields
test('Minimal system', () => { expect(check(system()).problems).toEqual([]); });
test('Domain without owner', () => { expect(errors(set(domain(), 'spec.owner', undefined))).toMatchObject([{ field: 'spec.owner' }]); });
test('Backstage fields on a system', () => { expect(check(set(set(system(), 'spec.type', 'product'), 'spec.providesApis', ['x'])).problems).toEqual([]); });
test('Metadata types of a system', () => { expect(errors(set(system(), 'metadata.labels', 42))).toMatchObject([{ field: 'metadata.labels' }]); });

// Products are scanned
test('Token key on a system', () => {
  const problems = errors(note(system(), 'deploy/token', 'abc123'));
  expect(problems).toMatchObject([{ field: 'metadata.annotations["deploy/token"]' }]);
  expect(problems[0]!.message).not.toContain('abc123');
});
test('E-mail on a domain', () => {
  const result = check(set(domain(), 'metadata.description', 'alex@example.com'));
  expect(result.summary).toMatchObject({ errors: 0, warnings: 1 });
});
test('Secret value on a system stops it being served', () => {
  const result = check(set(system(), 'metadata.description', '-----BEGIN PRIVATE KEY-----'));
  expect(result.served.systems).toEqual([]);
});

// Product and family references
test('Part of a product', () => {
  const result = check(set(component(), 'spec.system', 'System:default/Loomwork-CLI'), system());
  expect(result.problems).toEqual([]);
});
test('Product that does not exist', () => {
  const result = check(set(component(), 'spec.system', 'ghost'));
  expect(result.problems).toMatchObject([{ field: 'spec.system', severity: 'warning' }]);
  expect(result.summary.errors).toBe(0);
});
test('Product with an error', () => {
  const result = check(set(component(), 'spec.system', 'loomwork-cli'), set(system(), 'spec.owner', undefined));
  expect(result.problems.filter(p => p.field === 'spec.system')).toMatchObject([{ severity: 'warning', path: '000.yaml' }]);
});
test('Family that does not exist', () => {
  const result = check(set(system(), 'spec.domain', 'ghost'));
  expect(result.problems).toMatchObject([{ field: 'spec.domain', severity: 'warning' }]);
});
test('Family in another kind or namespace', () => {
  const result = check(set(system('a'), 'spec.domain', 'component:editor'), set(system('b'), 'spec.domain', 'domain:payments/loomwork'), domain('editor'), domain('loomwork'));
  expect(result.problems.map(p => [p.path, p.field, p.severity])).toEqual([['000.yaml', 'spec.domain', 'warning'], ['001.yaml', 'spec.domain', 'warning']]);
});
test('Family that exists', () => { expect(check(set(system(), 'spec.domain', 'Domain:Loomwork'), domain()).problems).toEqual([]); });

// Channel and published licence
test('Valid product annotations', () => {
  const value = set(system(), 'metadata.annotations', { 'stackledger/channel': 'npm, maven-central, npm', 'stackledger/spdx': '(Apache-2.0 OR MIT) AND LicenseRef-Loom' });
  const result = check(value);
  expect(result.problems).toEqual([]);
  expect(result.served.systems).toHaveLength(1);
});
test('Channel with a space inside', () => { expect(errors(note(system(), 'stackledger/channel', 'maven central'))).toMatchObject([{ field: 'metadata.annotations["stackledger/channel"]' }]); });
test('Eleven channels', () => {
  const eleven = Array.from({ length: 11 }, (_, i) => `c${i}`).join(',');
  expect(errors(note(system(), 'stackledger/channel', eleven))).toMatchObject([{ field: 'metadata.annotations["stackledger/channel"]' }]);
  expect(errors(note(system(), 'stackledger/channel', eleven.replace(',c10', '')))).toEqual([]);
});
test('Not an SPDX expression', () => {
  for (const bad of ['<b>MIT</b>', 'MIT AND', '(MIT', 'MIT or Apache-2.0', 'MIT)', 'AND MIT', '', 'MIT '.repeat(40)]) {
    expect(errors(note(system(), 'stackledger/spdx', bad)), bad).toMatchObject([{ field: 'metadata.annotations["stackledger/spdx"]' }]);
  }
  for (const good of ['MIT', 'GPL-2.0-only WITH Classpath-exception-2.0', 'Apache-2.0+', 'LicenseRef-X OR DocumentRef-Y:LicenseRef-Z']) expect(errors(note(system(), 'stackledger/spdx', good)), good).toEqual([]);
});

// Marketplace and family map
test('Valid marketplace and map', () => {
  expect(check(note(system(), 'stackledger/marketplace', 'Loomwork-Skills')).problems).toEqual([]);
  const result = check(note(domain(), 'stackledger/map', 'Family'), line(), component('a'), component('b'), named('family'));
  expect(result.problems).toEqual([]);
});
test('Marketplace with an underscore', () => { expect(errors(note(system(), 'stackledger/marketplace', 'loom_skills'))).toMatchObject([{ field: 'metadata.annotations["stackledger/marketplace"]' }]); });
test('Family map that does not exist', () => { expect(errors(note(domain(), 'stackledger/map', 'ghost'))).toMatchObject([{ field: 'metadata.annotations["stackledger/map"]' }]); });
test('Family map that is the software map', () => {
  const result = errors(note(domain(), 'stackledger/map', 'map'), layout('map'), component('a'), component('b'));
  expect(result).toMatchObject([{ field: 'metadata.annotations["stackledger/map"]' }]);
  expect(result[0]!.message).toContain('named map');
});

// Annotations of products
test('Typo on a system', () => {
  const result = warnings(note(system(), 'stackledger/channels', 'npm'));
  expect(result).toMatchObject([{ field: 'metadata.annotations["stackledger/channels"]' }]);
  for (const key of ['stackledger/channel', 'stackledger/spdx', 'stackledger/marketplace', 'stackledger/processes']) expect(result[0]!.message).toContain(key);
});
test('Family key on a system', () => { expect(warnings(note(system(), 'stackledger/map', 'family'))).toMatchObject([{ field: 'metadata.annotations["stackledger/map"]' }]); });
test('Other annotations are left alone', () => { expect(check(note(system(), 'backstage.io/source-location', 'x')).problems).toEqual([]); });

// Entity links
const withLinks = (links: unknown, make: () => unknown = component) => set(make(), 'metadata.links', links);
const ok = { url: 'https://github.example.com/northwind/editor', title: 'Source', icon: 'github', type: 'repository' };
test('Valid links', () => { expect(check(withLinks([ok])).problems).toEqual([]); expect(check(withLinks([ok], licence)).problems).toEqual([]); expect(check(withLinks([ok], system)).problems).toEqual([]); expect(check(withLinks([ok], domain)).problems).toEqual([]); });
test('Relative URL', () => { expect(check(withLinks([{ url: '/docs/editor' }])).problems).toMatchObject([{ field: 'metadata.links[0].url', severity: 'warning' }]); });
test('Script URL', () => { expect(check(withLinks([{ url: 'javascript:alert(1)' }])).problems).toMatchObject([{ field: 'metadata.links[0].url', severity: 'warning' }]); });
test('URL past the home link rule', () => {
  const result = check(withLinks([{ url: 'https://example.com/' + 'a'.repeat(2030) }, { url: 'https://example.com/a\tb' }]));
  expect(result.problems.map(p => [p.field, p.severity])).toEqual([['metadata.links[0].url', 'warning'], ['metadata.links[1].url', 'warning']]);
});
test('Not a list', () => { expect(check(withLinks('https://example.org/', system)).problems).toMatchObject([{ field: 'metadata.links', severity: 'warning' }]); });
test('Twenty-one links', () => {
  const links = Array.from({ length: 21 }, (_, i) => ({ url: `https://example.com/${i}` }));
  const result = check(withLinks(links, system));
  expect(result.problems).toMatchObject([{ field: 'metadata.links', severity: 'warning' }]);
  expect(result.summary.errors).toBe(0);
});
test('Long title', () => {
  expect(check(withLinks([{ url: 'https://example.com/', title: 'x'.repeat(61) }])).problems).toMatchObject([{ field: 'metadata.links[0].title', severity: 'warning' }]);
  expect(check(withLinks([{ url: 'https://example.com/', title: 'x'.repeat(60) }])).problems).toEqual([]);
});
test('Links never stop the document', () => { expect(check(withLinks([{ url: '/x' }], system)).served.systems).toHaveLength(1); });

// The in-memory entry point reads documents the same way as a folder.
test('Document order of served products', () => {
  const parsed = [parseSource('a.yaml', stringify(system('b')) + '---\n' + stringify(domain('d')))];
  const result = validateSources(parsed.flatMap(p => p.sources));
  expect(result.served.systems.map(s => s.metadata.name)).toEqual(['b']);
  expect(result.served.domains.map(s => s.metadata.name)).toEqual(['d']);
});

// catalogue-site, Links on item pages: a title that is blank once cleaned falls back to the URL's host.
test('Link title blank after cleaning', async () => {
  const { shownLinks } = await import('../../src/site/products.js');
  const shown = shownLinks({ links: [{ url: 'https://docs.example.com/a', title: '\u0000\u0007' }, { url: 'https://git.example.com/b', title: 'Source' }, { url: 'https://spaces.example.com/c', title: '   ' }] });
  expect(shown.map(link => link.text)).toEqual(['docs.example.com', 'Source', 'spaces.example.com']);
});
