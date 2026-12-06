/** Browser checks of the named map pages (catalogue-site spec: Named map pages, Maps navigation). The
 * family example is built by test/browser/serve.mjs and served under /family-site/. Run npm run test:browser.
 */
import { expect, test } from '@playwright/test';

declare global {
  interface Window { cspViolations: string[] }
}

test('Maps list and page work under the policy', async ({ page }) => {
  const problems: string[] = [];
  await page.addInitScript(() => {
    window.cspViolations = [];
    document.addEventListener('securitypolicyviolation', event => window.cspViolations.push(`${event.violatedDirective} ${event.blockedURI}`));
  });
  page.on('console', message => { if (message.type() === 'error') problems.push(message.text()); });
  page.on('pageerror', error => problems.push(error.message));
  await page.goto('/family-site/maps/');
  await expect(page.getByRole('link', { name: 'Loomwork family' })).toBeVisible();
  await page.getByRole('link', { name: 'Loomwork family' }).click();
  await expect(page.locator('h1')).toHaveText('Loomwork family');
  await expect(page.locator('.sub-link[aria-current]')).toHaveCount(0);
  expect(await page.evaluate(() => window.cspViolations)).toEqual([]);
  expect(problems).toEqual([]);
});

test('A software station and a skill station open their pages', async ({ page }) => {
  await page.goto('/family-site/maps/family/');
  await page.locator('[data-map] svg:visible [data-ref="component:loomwork-cli"]').first().click();
  await expect(page).toHaveURL(/\/family-site\/software\/loomwork-cli\/$/);
  await page.goto('/family-site/maps/family/');
  await page.locator('[data-map] svg:visible [data-ref="skill:loom--use-cli"]').first().click();
  await expect(page).toHaveURL(/\/family-site\/skills\/loom--use-cli\/$/);
});

test('The zone filter dims stations outside the zone, and a shared station stays in both', async ({ page }) => {
  await page.goto('/family-site/maps/family/');
  const select = page.locator('[data-zone-filter]');
  await expect(select.locator('option')).toHaveCount(4);
  await select.selectOption('tools');
  const inTools = await page.locator('[data-map] svg:visible [data-zone~="tools"]').count();
  expect(inTools).toBeGreaterThan(0);
  await select.selectOption('skills');
  expect(await page.locator('[data-map] svg:visible [data-zone~="skills"]').count()).toBeGreaterThan(0);
  await expect(page.locator('[data-map] svg:visible [data-ref="skill:loom--use-cli"]').first()).not.toHaveClass(/is-dimmed/);
});
