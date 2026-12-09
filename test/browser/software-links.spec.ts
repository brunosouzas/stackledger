/** The links between skills and software on the journeys example (skills-software-links: skills-site spec),
 * served under /skills-journeys/ by test/browser/serve.mjs. Run npm run test:browser after npm run build.
 */
import { expect, test } from '@playwright/test';

test.describe('Skills and software', () => {
  test('Linked software, both ways', async ({ page }) => {
    await page.goto('/skills-journeys/software/northwind-build-runner/');
    const using = page.locator('[data-skills-using]');
    expect(await using.locator('a').allInnerTexts()).toEqual(['mule:munit', 'release:ship']);
    await using.locator('a').first().click();
    await expect(page.locator('h1')).toHaveText('mule:munit');
    await page.locator('[data-software] a', { hasText: 'Northwind Build Runner' }).click();
    await expect(page.locator('h1')).toHaveText('Northwind Build Runner');
  });
  test('Through a dependency and a relation', async ({ page }) => {
    await page.goto('/skills-journeys/software/northwind-gateway/');
    await expect(page.locator('[data-skills-affected] li', { hasText: 'mule:munit' })).toContainText('uses Northwind Orders');
    await page.goto('/skills-journeys/software/northwind-build-runner/');
    await expect(page.locator('[data-skills-affected] li', { hasText: 'release:releaser' })).toContainText('brings in release:ship');
  });
  test('Licence page', async ({ page }) => {
    await page.goto('/skills-journeys/licences/northwind-build-licence/');
    await expect(page.locator('[data-skills-affected] li')).toHaveCount(3);
  });
});
