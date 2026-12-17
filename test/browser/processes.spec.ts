/** Browser checks of the Processes division (catalogue-site spec: Tab bar, Layout, The path, Processes page).
 * /extra-processes/ is built by test/browser/serve.mjs: a process of four steps with one gate and one of twelve steps
 * with a gate each; /demo-site/ is the demo, with its processes. Run npm run test:browser.
 */
import { expect, test, type Page } from '@playwright/test';

declare global {
  interface Window { cspViolations: string[] }
}

const SITE = '/extra-processes/';

async function watched(page: Page): Promise<string[]> {
  const problems: string[] = [];
  await page.addInitScript(() => {
    window.cspViolations = [];
    document.addEventListener('securitypolicyviolation', event => window.cspViolations.push(`${event.violatedDirective} ${event.blockedURI}`));
  });
  page.on('console', message => { if (message.type() === 'error') problems.push(message.text()); });
  page.on('pageerror', error => problems.push(error.message));
  page.on('requestfailed', request => problems.push(`failed ${request.url()}`));
  return problems;
}

/** The flow drawings of the page that are shown: their size on the page, their viewBox width and the nodes drawn. */
const shownPaths = (page: Page) => page.locator('[data-path] svg').evaluateAll(svgs => svgs.filter(svg => svg.getBoundingClientRect().width > 0).map(svg => ({
  id: svg.querySelector('title')!.id, width: svg.getBoundingClientRect().width, viewBox: Number(svg.getAttribute('viewBox')!.split(' ')[2]),
  nodes: svg.querySelectorAll('rect[x]').length, decisions: [...svg.querySelectorAll('path')].filter(path => path.getAttribute('d') === 'M0 -10L10 0L0 10L-10 0z').length })));

test('Processes pages work under the policy', async ({ page }) => {
  const problems = await watched(page);
  for (const path of ['processes/', 'processes/deliver-change/', 'processes/long-path/', 'products/notes-suite/', 'software/wiki/']) {
    await page.goto(SITE + path);
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => window.cspViolations), path).toEqual([]);
  }
  expect(problems).toEqual([]);
});

// catalogue-site "Tab bar": Five tabs on a phone, on the process page too.
test('Five tabs on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  for (const path of ['processes/', 'processes/deliver-change/']) {
    await page.goto(SITE + path);
    const header = page.locator('header');
    const outside = await header.evaluate(element => {
      const width = document.documentElement.clientWidth;
      return [...element.querySelectorAll('*')].filter(child => { const box = child.getBoundingClientRect(); return box.width > 0 && (box.right > width + 0.5 || box.width > width + 0.5); }).map(child => child.tagName);
    });
    expect(outside, path).toEqual([]);
    await expect(header.locator('a.tab')).toHaveText(['Overview', 'Software', 'Skills', 'Products', 'Processes']);
    for (const box of await header.locator('a.tab, [data-theme-switch]').evaluateAll(items => items.map(item => item.getBoundingClientRect()))) {
      expect(box.width).toBeGreaterThanOrEqual(24);
      expect(box.height).toBeGreaterThanOrEqual(24);
    }
  }
});

// catalogue-site "Layout": Processes without sub-navigation.
test('Processes without sub-navigation', async ({ page }) => {
  await page.goto(SITE);
  await page.locator('header a.tab', { hasText: 'Processes' }).click();
  await expect(page).toHaveURL(/\/extra-processes\/processes\/$/);
  await expect(page.locator('header a.tab[aria-current="page"]')).toHaveText('Processes');
  await expect(page.locator('.sub-nav')).toHaveCount(0);
  await page.getByRole('link', { name: 'Deliver a change' }).first().click();
  await expect(page).toHaveURL(/\/processes\/deliver-change\/$/);
  await expect(page.locator('header a.tab[aria-current="page"]')).toHaveText('Processes');
  await expect(page.locator('.sub-nav')).toHaveCount(0);
});

// catalogue-site "The path": Path on a desktop and a phone, each in the current theme only.
test('Path on a desktop and a phone', async ({ page }) => {
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(SITE + 'processes/deliver-change/');
    const wide = await shownPaths(page);
    expect(wide, scheme).toHaveLength(1);
    expect(wide[0]).toMatchObject({ id: scheme === 'light' ? 'process-path-title' : 'process-path-dark-title', nodes: 4, decisions: 1 });
    // The wide drawing keeps its size: never scaled under its text size.
    expect(wide[0]!.width).toBeCloseTo(wide[0]!.viewBox, 0);
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(SITE + 'processes/deliver-change/');
    const standing = await shownPaths(page);
    expect(standing, scheme).toHaveLength(1);
    expect(standing[0]).toMatchObject({ id: scheme === 'light' ? 'process-path-standing-title' : 'process-path-standing-dark-title', nodes: 4, decisions: 1, viewBox: 343 });
    expect(standing[0]!.width).toBeCloseTo(343, 0);
    // The page does not scroll sideways on a phone.
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  }
});

// catalogue-site "The path": Twelve steps, at the narrowest width that shows the wide drawing.
test('Twelve steps at 1024 px', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 });
  await page.goto(SITE + 'processes/long-path/');
  const [wide] = await shownPaths(page);
  expect(wide).toMatchObject({ nodes: 12, decisions: 12 });
  expect(wide!.width).toBeCloseTo(wide!.viewBox, 0);
  // It fits the page's column: nothing scrolls inside or outside it.
  const scrolls = await page.locator('[data-path-wide] .diagram:visible').evaluate(element => element.scrollWidth > element.clientWidth + 1);
  expect(scrolls).toBe(false);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

// catalogue-site "Processes page": the grid modules, placed as computed.
test('Processes page is one tab away from the home module', async ({ page }) => {
  await page.goto(SITE);
  await page.locator('article.module[data-module="processes"]').getByRole('link', { name: 'See all processes' }).click();
  await expect(page).toHaveURL(/\/processes\/$/);
  await expect(page.locator('h1')).toHaveText('Processes');
  await expect(page.locator('article.module[data-module="coverage"] h2')).toHaveText('Declared in the catalogue');
});

test.describe('Without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('Process page without JavaScript', async ({ page }) => {
    await page.goto(SITE + 'processes/deliver-change/');
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('[data-steps] li').first()).toBeVisible();
  });
});
