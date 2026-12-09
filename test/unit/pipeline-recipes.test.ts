/** The pipeline recipes for GitLab CI, Jenkins and Azure Pipelines (pipeline-recipes spec). Run npm test.
 * The files are read as text and, for the two YAML ones, parsed; no CI runs them here.
 */
import { expect, test } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const files = { gitlab: 'examples/pipelines/gitlab-ci.yml', jenkins: 'examples/pipelines/Jenkinsfile', azure: 'examples/pipelines/azure-pipelines.yml' };
const recipes = Object.entries(files).map(([name, path]) => ({ name, text: read(path) }));
const code = (text: string) => text.split('\n').filter(line => !/^\s*(#|\/\/)/.test(line)).join('\n');

test('Files and links: three recipes and a README, linked from the page', () => {
  expect(readdirSync(new URL('../../examples/pipelines/', import.meta.url)).sort()).toEqual(['Jenkinsfile', 'README.md', 'azure-pipelines.yml', 'gitlab-ci.yml']);
  const page = read('docs/pipelines.md');
  for (const path of Object.values(files)) expect(page).toContain(`../${path}`);
  expect(existsSync(new URL('../../docs/pipelines.md', import.meta.url))).toBe(true);
  for (const doc of ['README.md', 'docs/architecture.md']) expect(read(doc)).toContain('pipelines.md');
});

test.each(recipes)('$name: gitleaks, then validate, then build with the UTC date; full history', ({ name, text }) => {
  const body = code(text);
  const scan = body.search(/gitleaks"? git /), validate = body.indexOf('validate catalog'), build = body.indexOf('build catalog');
  expect(scan).toBeGreaterThanOrEqual(0);
  expect(validate).toBeGreaterThan(scan);
  expect(build).toBeGreaterThan(validate);
  expect(body).toMatch(/BUILD_DATE=\$\(date -u \+%F\)/);
  expect(body).toContain('--date "$BUILD_DATE"');
  // Jenkins has no setting in the file: its header tells the job to check out the full history.
  expect(name === 'jenkins' ? text : code(text)).toMatch(name === 'jenkins' ? /full history/ : /GIT_DEPTH: "0"|fetchDepth: 0/);
});

test('Jenkinsfile asks for a non-shallow checkout in its header', () => {
  expect(files.jenkins && read(files.jenkins)).toMatch(/full history/);
});

test.each(recipes)('$name: exact pins, checksum before the gitleaks run, npx only through the pinned variable', ({ text }) => {
  expect(text).toMatch(/STACKLEDGER\W+@brunosouzas\/stackledger@\d+\.\d+\.\d+/);
  expect(text).toMatch(/GITLEAKS_VERSION\W+\d+\.\d+\.\d+/);
  expect(text).toMatch(/GITLEAKS_SHA256\W+[0-9a-f]{64}/);
  const body = code(text);
  expect(body.indexOf('sha256sum -c')).toBeGreaterThan(body.indexOf('curl '));
  expect(body.search(/gitleaks"? git /)).toBeGreaterThan(body.indexOf('sha256sum -c'));
  const calls = body.match(/npx [^\n]*/g) ?? [];
  expect(calls.length).toBe(2);
  expect(calls.filter(call => !call.startsWith('npx --yes "$STACKLEDGER" '))).toEqual([]);
});

test('Pins agree across the three recipes', () => {
  const pin = (text: string, key: string) => text.match(new RegExp(`${key}\\W+([^\\s'"]+)`))?.[1];
  for (const key of ['STACKLEDGER', 'GITLEAKS_VERSION', 'GITLEAKS_SHA256']) expect(new Set(recipes.map(recipe => pin(recipe.text, key))).size).toBe(1);
});

test.each(recipes)('$name: staging check before keeping the site, marker removed, artifact kept', ({ text }) => {
  const body = code(text);
  const staging = body.indexOf('.stackledger-tmp-'), marker = body.indexOf('rm ');
  // Re-run: the marker is removed from a copy, never from the build folder.
  expect(body).toMatch(/cp -R [^\n]*site-build[^\n]* [^\n]*site\b/);
  expect(body).toMatch(/rm [^\n]*\/?site\/?\.stackledger-build/);
  expect(body).not.toMatch(/rm [^\n]*site-build\/\.stackledger-build/);
  expect(staging).toBeGreaterThan(body.indexOf('build catalog'));
  expect(marker).toBeGreaterThan(staging);
  expect(body).toMatch(/artifacts:|archiveArtifacts|publish:/);
  // The marker removal comes before the artifact is kept.
  expect(body.search(/artifacts:|archiveArtifacts|- publish:/)).toBeGreaterThan(body.search(/rm [^\n]*\.stackledger-build/));
});

test.each(recipes)('$name: no deploy, no credential, no secret', ({ text }) => {
  const body = text.replace(/secrets|persistCredentials/gi, '');
  expect(body).not.toMatch(/wrangler|cloudflare|token|password|secret|credentials\b/i);
  expect(code(text)).not.toMatch(/\bdeploy/i);
});

test('Parse: YAML recipes parse with their top-level keys; Jenkinsfile braces balance', () => {
  const gitlab = parse(read(files.gitlab)) as Record<string, unknown>;
  expect(Object.keys(gitlab).sort()).toEqual(['stackledger-site', 'variables']);
  const azure = parse(read(files.azure)) as Record<string, unknown>;
  expect(Object.keys(azure).sort()).toEqual(['pool', 'pr', 'schedules', 'steps', 'trigger', 'variables']);
  expect((azure.steps as unknown[]).length).toBeGreaterThanOrEqual(5);
  const jenkins = read(files.jenkins);
  const count = (char: string) => jenkins.split(char).length - 1;
  expect(count('{')).toBe(count('}'));
  expect(count("'''") % 2).toBe(0);
});
