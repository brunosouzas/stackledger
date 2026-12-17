/** .github/workflows/demo.yml, the public demo's deploy (docs/demo.md). Run npm test.
 * The workflow is read as YAML; actionlint runs on it when it is on PATH (see test/tools.ts).
 */
import { describe, expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { actionlint, toolOrSkip } from '../tools.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const workflowFile = '.github/workflows/demo.yml';

interface Step { name?: string; uses?: string; run?: string; with?: Record<string, unknown>; env?: Record<string, string> }
interface Job { needs?: string; environment?: string; permissions?: Record<string, string>; steps: Step[] }
const text = readFileSync(new URL(`../../${workflowFile}`, import.meta.url), 'utf8');
const workflow = parse(text) as { on: Record<string, unknown>; permissions?: unknown; jobs: Record<string, Job> };
const { build, deploy } = workflow.jobs as { build: Job; deploy: Job };

test('Triggers: a published release and a manual run', () => {
  expect(Object.keys(workflow.on).sort()).toEqual(['release', 'workflow_dispatch']);
  expect(workflow.on.release).toEqual({ types: ['published'] });
});

test('Least permissions, pinned actions, no cache', () => {
  expect(workflow.permissions).toEqual({});
  for (const job of [build, deploy]) {
    expect(job.permissions).toEqual({ contents: 'read' });
    for (const step of job.steps.filter(candidate => candidate.uses)) expect(step.uses).toMatch(/^[\w-]+\/[\w-]+@[0-9a-f]{40}$/);
    for (const step of job.steps.filter(candidate => candidate.uses?.startsWith('actions/checkout@'))) expect(step.with?.['persist-credentials']).toBe(false);
  }
  expect(text).not.toMatch(/cache: (npm|true)/);
});

test('The token reaches the deploy step alone, never the job that runs the package', () => {
  expect(build.environment).toBeUndefined();
  expect(JSON.stringify(build)).not.toMatch(/secrets\./);
  expect(deploy.environment).toBe('demo');
  expect(deploy.needs).toBe('build');
  const holders = deploy.steps.filter(step => JSON.stringify(step).includes('secrets.'));
  expect(holders.map(step => step.name)).toEqual(['Deploy']);
  // wrangler comes from the committed lockfile, and the deploy job never installs or runs stackledger.
  expect(deploy.steps.some(step => step.run?.includes('npm ci --prefix scripts/demo-deploy --ignore-scripts'))).toBe(true);
  expect(JSON.stringify(deploy)).not.toMatch(/@brunosouzas\/stackledger|bin\/stackledger/);
});

test('Skills validate reads the folders the demo settings name', () => {
  const settings = parse(readFileSync(new URL('../../examples/demo/catalogue/stackledger.yaml', import.meta.url), 'utf8')) as
    { spec: { skills: { folders: string[] } } };
  const named = settings.spec.skills.folders.map(folder => folder.replace(/^\.\.\/\.\.\//, 'examples/'));
  const run = build.steps.find(step => step.name === 'Validate and build')!.run!;
  const line = /skills validate ([\s\S]*?)--map/.exec(run)![1]!;
  expect(line.replace(/\\\n/g, ' ').trim().split(/\s+/)).toEqual(named);
});

describe('actionlint', () => {
  const binary = toolOrSkip('actionlint', 'demo-workflow.test.ts');
  test.runIf(binary)('actionlint reports nothing', () => {
    const result = actionlint(binary!, workflowFile, root);
    expect(result.output).toBe('');
    expect(result.status).toBe(0);
  });
});
