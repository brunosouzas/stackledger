/** Text checks of the release and hosting guides (design D1 first version, D4): each step the
 * owner must do by hand is written down. Run npm test.
 */
import { expect, test } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

/** The text from the heading `heading` (any level) to the next heading of the same or a higher level. */
function section(text: string, heading: string): string {
  const start = text.search(new RegExp(`^(#+) ${heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\n`, 'm'));
  if (start < 0) return '';
  const level = text.slice(start).indexOf(' ');
  const rest = text.slice(start + level + heading.length + 2);
  const end = rest.search(new RegExp(`^#{1,${level}} `, 'm'));
  return end < 0 ? rest : rest.slice(0, end);
}
const addresses = ['catalogue.example.org', '<project>.pages.dev', '*.<project>.pages.dev'];

test('docs/hosting.md has one application on the whole address of every project address, and checks every anonymous path', () => {
  const hosting = read('docs/hosting.md');
  const application = section(hosting, 'stackledger');
  for (const address of addresses) expect(application).toContain(address);
  // The destinations are whole addresses: no path rule, no second application.
  expect(application).not.toMatch(/\/\*`/);
  expect(hosting).not.toMatch(/stackledger (full|staff)/);
  expect(hosting).not.toContain('staff-only');
  expect(hosting).not.toContain('sites: [full]');
  const checks = section(hosting, 'Check the site');
  for (const path of ['/', '/reports/', '/renewals.ics', '/_astro/', '/full/', '/full/renewals.ics']) expect(checks).toContain(`\`${path}\``);
  expect(checks).toMatch(/actual asset/);
  for (const term of ['302', 'cloudflareaccess.com']) expect(checks).toContain(term);
  // Access covers the root before the first deploy, and sign-in stays Access's.
  expect(hosting).toMatch(/Access covering the root on every address comes before the first deploy/);
  expect(hosting).toContain('stackledger has no sign-in code');
  for (const term of ['before', 'oauth2-proxy', '--set-xauthrequest', 'Rollback', '_redirects', 'readers']) expect(hosting).toContain(term);
});

// site-security "Not-found page at the root", Prefix warning.
test('Prefix warning', () => {
  const unknown = section(read('docs/hosting.md'), 'Unknown addresses');
  expect(unknown).toContain('`404.html`');
  expect(unknown).toContain('works only for a site at the root of its host');
  expect(unknown).toContain('do not use `404.html` as the error page of a site served under a path prefix');
});

test('docs/release.md has each first-version bootstrap step', () => {
  const release = read('docs/release.md');
  const steps = [
    // npm account and the one-time token.
    /two-factor authentication/i, /granular access token/i, /read and write/i, /scope `@brunosouzas`/, /stage only/i, /7 days/i,
    /bypass two-factor authentication/i,
    // The environment, its reviewer and its secret.
    /environment `npm`/, /required reviewer/i, /`NPM_TOKEN`/, /environment secret/i,
    // Who may create release tags.
    /tag ruleset/i, /`v\*`/,
    // The release itself.
    /git tag v0\.4\.1/, /git push origin v0\.4\.1/, /approve/i,
    // After the first version: trusted publishing only.
    /trusted publisher/i, /brunosouzas\/stackledger/, /`release\.yml`/, /disallow tokens/i, /revoke the token/i, /delete the (environment )?secret/i,
    // The unscoped package points to the scoped one.
    /npm deprecate stackledger "Moved to @brunosouzas\/stackledger"/,
    // What a release proves and how to check it.
    /npm audit signatures/, /provenance/i, /SBOM/, /cdx\.json/,
  ];
  expect(steps.filter(step => !step.test(release)).map(String)).toEqual([]);
});
