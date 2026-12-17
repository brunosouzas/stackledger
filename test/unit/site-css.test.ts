/** The site's stylesheet check (catalogue-site: Page spacing from tokens, No Astroplate base). checkSite()
 * reads a copy of site/ and returns its problems: a spacing value that is not 0, auto or a design-system
 * spacing or grid variable, a stylesheet other than the allowed ones, or a file naming the old theme.
 * Run npm test.
 */
import { test, expect } from 'vitest';
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';

const repo = join(import.meta.dirname, '../..');
const SPACING = /^(?:margin|padding|gap|row-gap|column-gap)(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?)?$/;
const VALUE = /^(?:0|auto|var\(--ds-site-(?:space|grid)-[a-z0-9-]+\))$/;
const STYLESHEETS = ['override.css', 'site.css', 'tokens.css'];
const OLD_THEME = /astroplate/i;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

/** The rules of a stylesheet as [selector, declarations], comments removed, @media blocks flattened. */
function rules(css: string): [string, string][] {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  return [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(match => [match[1]!.trim(), match[2]!]);
}

export function checkSite(dir: string): string[] {
  const problems: string[] = [];
  const all = files(dir);
  const sheets = all.filter(path => path.endsWith('.css')).map(path => relative(join(dir, 'src', 'styles'), path)).sort();
  if (JSON.stringify(sheets) !== JSON.stringify(STYLESHEETS)) problems.push(`stylesheets: ${sheets.join(', ')}`);
  for (const path of all) {
    const name = relative(dir, path);
    if (/LICENSE-astroplate/i.test(name)) problems.push(`${name}: the old theme's licence`);
    if (OLD_THEME.test(readFileSync(path, 'latin1'))) problems.push(`${name}: names the old theme`);
  }
  const css = readFileSync(join(dir, 'src', 'styles', 'site.css'), 'utf8');
  for (const [selector, body] of rules(css)) {
    for (const declaration of body.split(';')) {
      const colon = declaration.indexOf(':');
      if (colon < 0) continue;
      const property = declaration.slice(0, colon).trim();
      if (!SPACING.test(property)) continue;
      for (const value of declaration.slice(colon + 1).trim().replace(/\s*!important$/, '').split(/\s+(?![^(]*\))/)) {
        if (!VALUE.test(value)) problems.push(`site.css ${selector}: ${property}: ${value}`);
      }
    }
  }
  return problems;
}

/** Runs checkSite on a copy of site/ changed by `change`. */
function checkCopy(change: (dir: string) => void): string[] {
  const dir = mkdtempSync(join(tmpdir(), 'stackledger-site-css-'));
  try {
    cpSync(join(repo, 'site'), dir, { recursive: true });
    change(dir);
    return checkSite(dir);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
const edit = (dir: string, path: string, from: string | RegExp, to: string) => {
  const file = join(dir, path);
  const text = readFileSync(file, 'utf8');
  const next = text.replace(from, to);
  expect(next).not.toBe(text);
  writeFileSync(file, next);
};

test('No Astroplate file', () => {
  expect(checkSite(join(repo, 'site'))).toEqual([]);
});

test('Astroplate named again', () => {
  const problems = checkCopy(dir => edit(dir, 'src/components/Footer.astro', '// Footer:', '// Footer, after Astroplate:'));
  expect(problems).toEqual(['src/components/Footer.astro: names the old theme']);
});

test('Literal spacing refused', () => {
  const problems = checkCopy(dir => edit(dir, 'src/styles/site.css', /\.card \{\n  padding: var\(--ds-site-space-lg\);/, '.card {\n  padding: 1rem;'));
  expect(problems).toEqual(['site.css .card: padding: 1rem']);
});

test('Negative or literal margin', () => {
  const problems = checkCopy(dir => edit(dir, 'src/styles/site.css', '.visually-hidden {\n', '.visually-hidden {\n  margin: -1px;\n'));
  expect(problems).toEqual(['site.css .visually-hidden: margin: -1px']);
});

test('Another stylesheet refused', () => {
  const problems = checkCopy(dir => writeFileSync(join(dir, 'src/styles/base.css'), 'body { margin: 0; }\n'));
  expect(problems).toEqual(['stylesheets: base.css, override.css, site.css, tokens.css']);
});
