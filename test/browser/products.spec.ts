/** Browser checks of the products section (catalogue-site spec: Products page, Products module, Item links).
 * The demo is built by test/browser/serve.mjs and served under /demo-site/. Run npm run test:browser.
 */
import { expect, test, type Page } from '@playwright/test';

declare global {
  interface Window { cspViolations: string[] }
}

const SITE = '/demo-site/';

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

test('Products pages work under the policy', async ({ page }) => {
  const problems = await watched(page);
  for (const path of ['products/', 'products/loomwork-cli/', 'products/loomwork-skills/', 'families/loomwork/', 'software/loomwork-cli/']) {
    await page.goto(SITE + path);
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => window.cspViolations), path).toEqual([]);
  }
  expect(problems).toEqual([]);
});

// A build without processes: /extra/ has a system and a skill set and no process, so its tab list ends at Products.
test('Products tab', async ({ page }) => {
  await page.goto('/extra/');
  const tabs = page.locator('header a.tab');
  await expect(tabs).toHaveText(['Overview', 'Software', 'Skills', 'Products']);
  await tabs.last().click();
  await expect(page).toHaveURL(/\/extra\/products\/$/);
  await expect(page.locator('header a.tab[aria-current="page"]')).toHaveText('Products');
  await expect(page.locator('.sub-nav')).toHaveCount(0);
});

test('Products page on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(SITE + 'products/');
  const outside = await page.locator('header').evaluate(element => {
    const width = document.documentElement.clientWidth;
    return [...element.querySelectorAll('*')].filter(child => { const box = child.getBoundingClientRect(); return box.width > 0 && box.right > width + 0.5; }).map(child => child.tagName);
  });
  expect(outside).toEqual([]);
  for (const box of await page.locator('header a.tab, header [data-theme-switch]').evaluateAll(items => items.map(item => item.getBoundingClientRect()))) {
    expect(box.width).toBeGreaterThanOrEqual(24);
    expect(box.height).toBeGreaterThanOrEqual(24);
  }
});

test('Products module on the home', async ({ page }) => {
  await page.goto(SITE);
  const module = page.locator('article.module[data-module="products"]');
  await expect(module.locator('h2')).toHaveText('What do we build?');
  await module.getByRole('link', { name: 'See all products' }).click();
  await expect(page).toHaveURL(/\/products\/$/);
});

test('Placement drawn as computed on the home, the products page and the processes page', async ({ page }) => {
  for (const path of ['', 'products/', 'processes/']) for (const width of [1280, 800, 375]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(SITE + path);
    const result = await page.locator('.home-grid').evaluate(grid => {
      const style = getComputedStyle(grid);
      const edges = (tracks: string, gap: number) => { let at = 0; return tracks.split(' ').map(parseFloat).map(size => { const start = at; at += size + gap; return [start, start + size] as const; }); };
      const columns = edges(style.gridTemplateColumns, parseFloat(style.columnGap)), rows = edges(style.gridTemplateRows, parseFloat(style.rowGap));
      const origin = grid.getBoundingClientRect();
      const find = (list: (readonly [number, number])[], value: number, end: boolean) => list.findIndex(edge => Math.abs(edge[end ? 1 : 0] - value) <= 1) + 1;
      return { columns: columns.length, modules: ([...grid.children] as HTMLElement[]).map(cell => {
        const box = cell.getBoundingClientRect();
        const column = find(columns, box.left - origin.left, false), row = find(rows, box.top - origin.top, false);
        return { name: cell.dataset.module!, place: cell.dataset.place!, laid: `${row},${column},${find(columns, box.right - origin.left, true) - column + 1},${find(rows, box.bottom - origin.top, true) - row + 1}` };
      }) };
    });
    for (const module of result.modules) {
      const computed = new Map(module.place.split(' ').map(entry => entry.split(':') as [string, string]));
      expect(module.laid, `${path} ${width} ${module.name}`).toBe(computed.get(String(result.columns)));
    }
  }
});

test('Item links open in a new tab and the reader keeps their place', async ({ context, page }) => {
  await context.route('https://*.example.com/**', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>x</title><p>x</p>' }));
  await page.goto(SITE + 'software/loomwork-cli/');
  const link = page.locator('.item-links a').first();
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(link).toHaveAccessibleName(/\(opens in a new tab\)$/);
  const opened = context.waitForEvent('page');
  await link.click();
  const tab = await opened;
  await tab.waitForLoadState();
  expect(await tab.evaluate(() => window.opener)).toBeNull();
  expect(new URL(page.url()).pathname).toBe(`${SITE}software/loomwork-cli/`);
});

test('Internal link in the same tab', async ({ context, page }) => {
  await page.goto(SITE + 'products/');
  await page.locator('main a[href*="products/loomwork-cli"], main a[href*="loomwork-cli"]').first().click();
  await expect(page).toHaveURL(/\/demo-site\/(products|software)\/loomwork-cli\/$/);
  expect(context.pages()).toEqual([page]);
});

test.describe('Without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('Products page without JavaScript', async ({ page }) => {
    await page.goto(SITE + 'products/');
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('main a[href*="loomwork-cli"]').first()).toBeVisible();
  });
});
