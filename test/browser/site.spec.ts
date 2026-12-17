/** Browser checks of the built Northwind sites (catalogue-site task 5.1), served at the root of one origin by
 * test/browser/serve.mjs. Run npm run test:browser (Chromium).
 *
 * Every page of the site is opened under the fixed CSP: no policy violation (DOM event and console),
 * no failed request, no request outside the page's site prefix and none to another origin. Then the
 * interactions of the catalogue-site spec: zoom, reset, pan, zone filter, line highlight, station
 * links (click and Enter), diagram links, search, nothing matches, the remembered theme, and the
 * map and table without JavaScript, and the Reports page and calendar file (licence-reports).
 * Data is the fictitious example in examples/northwind.
 */
import { expect, test, type Locator, type Page } from '@playwright/test';
import { siteIcons } from '../../src/site/ui-icons.js';
import { mapSize } from './map-size.js';

declare global {
  interface Window { cspViolations: string[] }
}

interface Watch { problems: string[] }

/** Record CSP violations, failed or off-prefix requests, HTTP errors and console errors of a page. */
async function watch(page: Page, prefix: string): Promise<Watch> {
  const origin = new URL(test.info().project.use.baseURL!).origin;
  const result: Watch = { problems: [] };
  // Init scripts run through the DevTools protocol, so the page's own CSP does not block them.
  await page.addInitScript(() => {
    window.cspViolations = [];
    document.addEventListener('securitypolicyviolation', event => {
      window.cspViolations.push(`${event.violatedDirective} ${event.blockedURI}`);
    });
  });
  page.on('request', request => {
    const url = new URL(request.url());
    if (url.protocol === 'data:') return;
    if (url.origin !== origin) result.problems.push(`external request ${request.url()}`);
    else if (!url.pathname.startsWith(prefix)) result.problems.push(`request outside ${prefix}: ${url.pathname}`);
  });
  page.on('requestfailed', request => result.problems.push(`failed request ${request.url()}: ${request.failure()?.errorText}`));
  page.on('response', response => {
    if (response.status() >= 400) result.problems.push(`HTTP ${response.status()} ${response.url()}`);
  });
  page.on('console', message => {
    if (message.type() === 'error' || /Content Security Policy/i.test(message.text())) result.problems.push(`console: ${message.text()}`);
  });
  page.on('pageerror', error => result.problems.push(`page error: ${error.message}`));
  return result;
}

const violations = (page: Page) => page.evaluate(() => window.cspViolations);

/** Every page of one site, found by following its own links from the map page. */
async function crawl(page: Page, prefix: string): Promise<string[]> {
  const seen = new Set<string>([prefix]);
  const queue = [prefix];
  while (queue.length) {
    const path = queue.shift()!;
    await page.goto(path);
    const links = await page.locator('a[href]').evaluateAll(anchors => anchors.map(anchor => (anchor as HTMLAnchorElement).href));
    for (const link of links) {
      const url = new URL(link);
      if (url.pathname.startsWith(prefix) && url.pathname.endsWith('/') && !seen.has(url.pathname)) {
        seen.add(url.pathname);
        queue.push(url.pathname);
      }
    }
  }
  return [...seen].sort();
}

for (const prefix of ['/', '/catalogue/']) test(`Pages work under the policy and stay in ${prefix} (One site on one host, any path prefix)`, async ({ page }) => {
  test.setTimeout(120_000);
  const watched = await watch(page, prefix);
  const paths = await crawl(page, prefix);
  // Map, list, journeys list, reports, 17 components, 14 licences and 7 journeys.
  expect(paths.length).toBeGreaterThanOrEqual(40);
  for (const kind of ['software/', 'licences/', 'journeys/']) expect(paths.some(path => path.startsWith(prefix + kind) && path !== prefix + kind)).toBe(true);
  for (const path of paths) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect(await violations(page), path).toEqual([]);
    // The page script ran (the theme switch is shown by it).
    await expect(page.locator('[data-theme-switch]'), path).toBeVisible();
  }
  expect(watched.problems).toEqual([]);
});

// catalogue-site "Not-found page", Unknown path on a host: the test host answers an unknown path with 404.html
// and 404, as Cloudflare Pages does; the page loads its stylesheet, fonts and images from the site root.
test('Unknown path on a host', async ({ page }) => {
  const watched = await watch(page, '/');
  for (const path of ['/staff/', '/no-such/page/']) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('h1'), path).toHaveText('Page not found');
    expect(await violations(page), path).toEqual([]);
    await expect(page.locator('[data-theme-switch]'), path).toBeVisible();
    // The site's stylesheet applied: the tab bar is laid out as a flex row.
    expect(await page.locator('.tab-bar-inner').evaluate(element => getComputedStyle(element).display), path).toBe('flex');
    expect(await page.locator('.wordmark img.themed-light').evaluate(image => (image as HTMLImageElement).naturalWidth), path).toBeGreaterThan(0);
  }
  await page.getByRole('link', { name: 'Go to the home page' }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(new URL(page.url()).pathname).toBe('/');
  // The only error answers are the two pages themselves (each also logged by Chromium as a failed load).
  const pageAnswers = watched.problems.filter(problem => /^HTTP 404 .*\/(staff|no-such\/page)\/$/.test(problem));
  const pageLogs = watched.problems.filter(problem => problem === 'console: Failed to load resource: the server responded with a status of 404 (Not Found)');
  expect([pageAnswers.length, pageLogs.length]).toEqual([2, 2]);
  expect(watched.problems.length).toBe(4);
});

test('The violation detector works (positive control)', async ({ page }) => {
  await watch(page, '/');
  await page.goto('/');
  await page.evaluate(() => document.body.setAttribute('style', 'color: red'));
  await expect.poll(() => violations(page)).toContainEqual(expect.stringMatching(/^style-src/));
});

/** viewBox of the light map as numbers. */
async function viewBox(page: Page): Promise<number[]> {
  const value = await page.locator('.map-canvas.themed-light svg').getAttribute('viewBox');
  return (value ?? '').split(' ').map(Number);
}

test.describe('Map page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/map/');
  });

  test('Zoom', async ({ page }) => {
    const initial = await viewBox(page);
    await page.getByRole('button', { name: 'Zoom in' }).click();
    await page.getByRole('button', { name: 'Zoom in' }).click();
    const zoomed = await viewBox(page);
    expect(zoomed[2]).toBeCloseTo(initial[2]! / 1.25 / 1.25, 1);
    await page.getByRole('button', { name: 'Zoom out' }).click();
    expect((await viewBox(page))[2]).toBeCloseTo(initial[2]! / 1.25, 1);
    await page.getByRole('button', { name: 'Reset' }).click();
    expect(await viewBox(page)).toEqual(initial);
  });

  test('Pan', async ({ page }) => {
    const initial = await viewBox(page);
    const frame = await page.locator('[data-map]').boundingBox();
    // Near the top-left corner of the frame, which is inside the viewport.
    const start = { x: frame!.x + 40, y: frame!.y + 60 };
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 120, start.y - 60, { steps: 6 });
    await page.mouse.up();
    const moved = await viewBox(page);
    expect(moved[0]).toBeLessThan(initial[0]!);
    expect(moved[1]).toBeGreaterThan(initial[1]!);
    expect(page.url()).toMatch(/\/map\/$/);
  });

  test('Highlight a line', async ({ page }) => {
    const dimmed = page.locator('.map-canvas.themed-light svg .is-dimmed');
    const chip = page.locator('[data-map-lines] button[data-line="line:ship"]');
    await chip.click();
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    expect(await dimmed.count()).toBeGreaterThan(0);
    // Nothing on the ship line is dimmed; every other line's stroke is.
    expect(await page.locator('.map-canvas.themed-light svg .is-dimmed[data-line~="line:ship"]').count()).toBe(0);
    await expect(page.locator('.map-canvas.themed-light svg g[data-ref="line:design"]')).toHaveClass(/is-dimmed/);
    await chip.click();
    await expect(chip).toHaveAttribute('aria-pressed', 'false');
    await expect(dimmed).toHaveCount(0);
  });

  test('Zone filter', async ({ page }) => {
    const svg = page.locator('.map-canvas.themed-light svg');
    await page.locator('[data-zone-filter]').selectOption('finance');
    const inZone = svg.locator('g[data-ref^="component:"][data-zone="finance"]');
    expect(await inZone.count()).toBeGreaterThan(0);
    expect(await svg.locator('g[data-ref^="component:"][data-zone="finance"].is-dimmed').count()).toBe(0);
    await expect(svg.locator('g[data-ref="component:github"]')).toHaveClass(/is-dimmed/);
    // A line with no stop in the zone is dimmed; one with a stop there is not.
    await expect(svg.locator('g[data-ref="line:ship"]')).toHaveClass(/is-dimmed/);
    await expect(svg.locator('g[data-ref="line:invoice"]')).not.toHaveClass(/is-dimmed/);
    await page.locator('[data-zone-filter]').selectOption('');
    await expect(svg.locator('.is-dimmed')).toHaveCount(0);
  });

  test('Station link (click)', async ({ page }) => {
    await page.locator('.map-canvas.themed-light svg g[data-ref="component:slack"]').click();
    await expect(page).toHaveURL(/\/software\/slack\/$/);
    await expect(page.locator('h1')).toHaveText('Slack');
  });

  test('Station link (Enter)', async ({ page }) => {
    const station = page.locator('.map-canvas.themed-light svg g[data-ref="component:slack"]');
    await expect(station).toHaveAttribute('role', 'link');
    await station.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/software\/slack\/$/);
  });
});

test.describe('Diagram links', () => {
  test('Neighbourhood box (click and Enter)', async ({ page }) => {
    await page.goto('/software/slack/');
    const box = page.locator('.diagram.themed-light svg g[data-ref="resource:licence-slack"]');
    await box.click();
    await expect(page).toHaveURL(/\/licences\/licence-slack\/$/);
    await page.goBack();
    await page.locator('.diagram.themed-light svg g[data-ref="resource:licence-slack"]').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/licences\/licence-slack\/$/);
  });

  test('Journey strip stop and interchange badge', async ({ page }) => {
    await page.goto('/journeys/ship/');
    await page.locator('.diagram.themed-light svg g[data-ref="component:linear"]').click();
    await expect(page).toHaveURL(/\/software\/linear\/$/);
    await page.goBack();
    const badge = page.locator('.diagram.themed-light svg g[data-ref^="line:"]:not([data-ref="line:ship"])').first();
    const ref = await badge.getAttribute('data-ref');
    await badge.click();
    await expect(page).toHaveURL(new RegExp(`/journeys/${ref!.slice('line:'.length)}/$`));
  });
});

test.describe('Software list', () => {
  const visibleRows = (page: Page) => page.locator('[data-software] tbody tr:visible');

  test('Search', async ({ page }) => {
    await page.goto('/software/');
    const total = await visibleRows(page).count();
    await page.locator('[data-search]').fill('north');
    for (const text of await visibleRows(page).allTextContents()) expect(text.toLowerCase()).toContain('north');
    for (const text of await page.locator('[data-software] tbody tr:not(:visible)').allTextContents()) expect(text.toLowerCase()).not.toContain('north');
    // Case is ignored, and a narrower term hides rows.
    await page.locator('[data-search]').fill('GIT');
    const git = await visibleRows(page).allTextContents();
    expect(git.length).toBeGreaterThan(0);
    expect(git.length).toBeLessThan(total);
    for (const text of git) expect(text.toLowerCase()).toContain('git');
    await expect(page.locator('[data-count]')).toHaveText(`${git.length} of ${total} items shown.`);
  });

  test('Filters', async ({ page }) => {
    await page.goto('/software/');
    await page.locator('select[data-filter="kind"]').selectOption('licence');
    const kinds = await page.locator('[data-software] tbody tr:visible td[data-column="kind"]').allTextContents();
    expect(kinds.length).toBeGreaterThan(0);
    expect(new Set(kinds)).toEqual(new Set(['licence']));
  });

  test('Nothing matches', async ({ page }) => {
    await page.goto('/software/');
    await page.locator('[data-search]').fill('zzz-no-such-item');
    await expect(visibleRows(page)).toHaveCount(0);
    await expect(page.locator('[data-no-match]')).toBeVisible();
    await expect(page.locator('[data-no-match]')).toHaveText('No item matches.');
  });
});

// catalogue-site "Lists on a phone": the table's rows become labelled blocks below 640 px.
/** Whether any element of the page is wider than the window or past its right edge. */
const overflowing = (page: Page) => page.evaluate(() => {
  const width = document.documentElement.clientWidth;
  // The header row of a list table stays for screen readers, clipped to nothing (site.css), so it is not shown.
  return [...document.querySelectorAll('body *')].filter(element => !element.closest('.list-table thead')).filter(element => {
    const box = element.getBoundingClientRect();
    return box.width > 0 && (box.right > width + 0.5 || box.width > width + 0.5);
  }).map(element => `${element.tagName.toLowerCase()}.${element.className}`).slice(0, 5)
    .concat(document.documentElement.scrollWidth > width ? ['page scrolls sideways'] : []);
});
/** Each shown row's cells as `label: value`, the label read from the cell's ::before. */
const blocks = (page: Page, table = '[data-software]') => page.locator(`${table} tbody tr:visible`).evaluateAll(rows => rows.map(row => [...row.querySelectorAll('td')]
  .filter(cell => getComputedStyle(cell).display !== 'none')
  .map(cell => `${getComputedStyle(cell, '::before').content.replace(/^"|"$/g, '')}: ${cell.textContent!.trim()}`)));

test.describe('Lists on a phone', () => {
  test('Software list at 375 px', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto('/software/');
    expect(await overflowing(page)).toEqual([]);
    const rows = await blocks(page);
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row.some(cell => cell.startsWith('Owner: ')), row.join(' | ')).toBe(true);
      expect(row.some(cell => cell.startsWith('Zone: ')), row.join(' | ')).toBe(true);
    }
    // Each row is a block: its cells stack, one under another.
    const tops = await page.locator('[data-software] tbody tr').first().locator('td').evaluateAll(cells => cells.map(cell => cell.getBoundingClientRect().top));
    for (let at = 1; at < tops.length; at++) expect(tops[at]!).toBeGreaterThan(tops[at - 1]!);
  });

  test('Search on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto('/software/');
    await page.locator('[data-search]').fill('north');
    const shown = await page.locator('[data-software] tbody tr:visible').allTextContents();
    expect(shown.length).toBeGreaterThan(0);
    for (const text of shown) expect(text.toLowerCase()).toContain('north');
  });

  test('Roles kept on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    await page.goto('/software/');
    const headers = await page.getByRole('table').getByRole('columnheader').allTextContents();
    const count = await page.locator('[data-software] tbody tr').count();
    await page.setViewportSize({ width: 375, height: 800 });
    const table = page.getByRole('table');
    await expect(table).toHaveCount(1);
    expect((await table.getByRole('columnheader').allTextContents()).map(text => text.trim())).toEqual(headers.map(text => text.trim()));
    // One header row plus one row per item.
    await expect(table.getByRole('row')).toHaveCount(count + 1);
  });

  test('Table at 1024 px', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    await page.goto('/software/');
    const display = await page.locator('[data-software] tbody tr').first().evaluate(row => getComputedStyle(row).display);
    expect(display).toBe('table-row');
    await expect(page.locator('[data-software] thead tr')).toHaveCount(1);
  });
});

// catalogue-site "Page spacing from tokens": the h1 starts at the grid's side padding.
for (const [width, inset] of [[375, 16], [1024, 24]] as const) {
  test(`Side padding on a ${width === 375 ? 'phone' : 'laptop'}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ['/map/', '/software/slack/', '/reports/']) {
      await page.goto(path);
      expect(await page.locator('h1').first().evaluate(element => element.getBoundingClientRect().left), path).toBeCloseTo(inset, 0);
    }
  });
}

// catalogue-site "Tab bar": Four tabs on a phone, with /extra/'s 60-character title, its skill set and a system.
test('Four tabs on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/extra/overview/software/');
  const header = page.locator('header');
  const outside = await header.evaluate(element => {
    const width = document.documentElement.clientWidth;
    return [...element.querySelectorAll('*')].filter(child => { const box = child.getBoundingClientRect(); return box.width > 0 && (box.right > width + 0.5 || box.width > width + 0.5); })
      .map(child => `${child.tagName.toLowerCase()}.${child.className}`);
  });
  expect(outside).toEqual([]);
  const targets = header.locator('a.tab, [data-theme-switch]');
  await expect(header.locator('a.tab')).toHaveText(['Overview', 'Software', 'Skills', 'Products']);
  await expect(targets).toHaveCount(5);
  for (const box of await targets.evaluateAll(elements => elements.map(element => { const { width, height } = element.getBoundingClientRect(); return { width, height}; }))) {
    expect(box.width).toBeGreaterThanOrEqual(24);
    expect(box.height).toBeGreaterThanOrEqual(24);
  }
});

// catalogue-site "Tab bar": Five tabs on a phone, with /extra-processes/'s 60-character title, its skill set, a system and a process (test/browser/processes.spec.ts holds the other process scenarios).
test('Five tabs on a phone (site)', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/extra-processes/overview/software/');
  const header = page.locator('header');
  const outside = await header.evaluate(element => {
    const width = document.documentElement.clientWidth;
    return [...element.querySelectorAll('*')].filter(child => { const box = child.getBoundingClientRect(); return box.width > 0 && (box.right > width + 0.5 || box.width > width + 0.5); })
      .map(child => `${child.tagName.toLowerCase()}.${child.className}`);
  });
  expect(outside).toEqual([]);
  await expect(header.locator('a.tab')).toHaveText(['Overview', 'Software', 'Skills', 'Products', 'Processes']);
  for (const box of await header.locator('a.tab, [data-theme-switch]').evaluateAll(elements => elements.map(element => { const { width, height } = element.getBoundingClientRect(); return { width, height }; }))) {
    expect(box.width).toBeGreaterThanOrEqual(24);
    expect(box.height).toBeGreaterThanOrEqual(24);
  }
});

// catalogue-site "Tab bar": Tab bar on a phone, with /extra-plain/'s 60-character title and its skill set, no system.
test('Tab bar on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/extra-plain/overview/software/');
  const header = page.locator('header');
  const outside = await header.evaluate(element => {
    const width = document.documentElement.clientWidth;
    return [...element.querySelectorAll('*')].filter(child => { const box = child.getBoundingClientRect(); return box.width > 0 && (box.right > width + 0.5 || box.width > width + 0.5); })
      .map(child => `${child.tagName.toLowerCase()}.${child.className}`);
  });
  expect(outside).toEqual([]);
  const targets = header.locator('a.tab, [data-theme-switch]');
  await expect(header.locator('a.tab')).toHaveText(['Overview', 'Software', 'Skills']);
  await expect(targets).toHaveCount(4);
  for (const box of await targets.evaluateAll(elements => elements.map(element => { const { width, height } = element.getBoundingClientRect(); return { width, height}; }))) {
    expect(box.width).toBeGreaterThanOrEqual(24);
    expect(box.height).toBeGreaterThanOrEqual(24);
  }
});

test('Theme remembered', async ({ page }) => {
  await page.goto('/map/');
  await expect(page.locator('.map-canvas.themed-light')).toBeVisible();
  await page.locator('[data-theme-switch]').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.goto('/software/slack/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('[data-theme-switch]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('.diagram.themed-dark')).toBeVisible();
  await expect(page.locator('.diagram.themed-light')).toBeHidden();
});

// catalogue-site "Ink frame" and "Site tokens from the design system".
const frameOf = (page: Page, selector: string) => page.locator(selector).first().evaluate(element => {
  const style = getComputedStyle(element);
  return { width: style.borderTopWidth, style: style.borderTopStyle, color: style.borderTopColor, shadow: style.boxShadow };
});

// catalogue-site "Home page content", Part at the head; "Family mark": the Part follows the theme, 48 px wide.
test('Part at the head', async ({ page }) => {
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/');
    const head = page.locator('.home-head');
    const shown = await head.locator('img').evaluateAll(images => images.filter(image => getComputedStyle(image).display !== 'none')
      .map(image => ({ src: image.getAttribute('src')!.split('/').pop(), width: image.getBoundingClientRect().width, alt: image.getAttribute('alt') })));
    expect(shown, scheme).toEqual([{ src: `part-${scheme}.svg`, width: 48, alt: '' }]);
    // The Part comes before the h1.
    expect(await head.evaluate(element => element.querySelector('img')!.compareDocumentPosition(element.querySelector('h1')!) & Node.DOCUMENT_POSITION_FOLLOWING)).toBeTruthy();
  }
});

// catalogue-site "Workbench module": Module parts; "Ink frame" on a home module.
test('Module parts', async ({ page }) => {
  await page.goto('/');
  const cost = page.locator('article.module[data-module="cost"]');
  await expect(cost.locator('h2')).toHaveText('What does it cost?');
  const parts = await cost.evaluate(element => {
    const style = getComputedStyle(element);
    const badge = element.querySelector('.module-state svg')!;
    const links = [...element.querySelectorAll('a')];
    return { border: style.borderTopWidth, shadow: style.boxShadow, hidden: badge.getAttribute('aria-hidden'), word: badge.nextElementSibling?.textContent?.trim() ?? '',
      last: links.at(-1)!.getAttribute('href') };
  });
  expect(parts.border).toBe('3px');
  expect(parts.shadow).toBe('none');
  expect(parts.hidden).toBe('true');
  expect(parts.word).toMatch(/^(?:Complete|\d+ incomplete)$/);
  expect(parts.last).toBe('reports/');
  // The processes module has the same parts: the frame, a badge and its word, the closing link.
  await page.goto('/extra-processes/');
  const processes = await page.locator('article.module[data-module="processes"]').evaluate(element => {
    const style = getComputedStyle(element), badge = element.querySelector('.module-state svg')!;
    return { heading: element.querySelector('h2')!.textContent, border: style.borderTopWidth, shadow: style.boxShadow, hidden: badge.getAttribute('aria-hidden'),
      word: badge.nextElementSibling?.textContent?.trim() ?? '', last: [...element.querySelectorAll('a')].at(-1)!.getAttribute('href') };
  });
  expect(processes).toMatchObject({ heading: 'How do we work?', border: '3px', shadow: 'none', hidden: 'true', last: 'processes/' });
  expect(processes.word).toMatch(/^(?:All declared|\d+ gaps?)$/);
});

/** Each module's grid row and column as the browser lays them out: `row,column,width,height` (1-based, spans),
 * read against the grid's resolved tracks (getComputedStyle gives them in pixels). */
const laidOut = (page: Page) => page.locator('.home-grid').evaluate(grid => {
  const style = getComputedStyle(grid);
  const starts = (tracks: string, gap: number) => {
    const sizes = tracks.split(' ').map(parseFloat);
    const at: number[] = [];
    sizes.reduce((offset, size) => { at.push(offset); return offset + size + gap; }, 0);
    return { at, ends: at.map((start, index) => start + sizes[index]!) };
  };
  const columns = starts(style.gridTemplateColumns, parseFloat(style.columnGap));
  const rows = starts(style.gridTemplateRows, parseFloat(style.rowGap));
  const origin = grid.getBoundingClientRect();
  const index = (list: number[], value: number) => list.findIndex(edge => Math.abs(edge - value) <= 1) + 1;
  return { columns: columns.at.length, modules: ([...grid.children] as HTMLElement[]).map(cell => {
    const box = cell.getBoundingClientRect();
    const column = index(columns.at, box.left - origin.left), row = index(rows.at, box.top - origin.top);
    const lastColumn = index(columns.ends, box.right - origin.left), lastRow = index(rows.ends, box.bottom - origin.top);
    return { name: cell.dataset.module!, place: cell.dataset.place!, laid: `${row},${column},${lastColumn - column + 1},${lastRow - row + 1}` };
  }) };
});

// catalogue-site "Home grid": Placement drawn as computed, and Map two by two.
test('Placement drawn as computed', async ({ page }) => {
  // The example (map, licences, skill set), /extra/ (map, a licence, skill set and links) and /extra-processes/ (the same with products and processes).
  for (const [home, width] of ['/', '/extra/', '/extra-processes/'].flatMap(path => [1280, 800, 375].map(size => [path, size] as const))) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(home);
    const { columns, modules } = await laidOut(page);
    expect(columns, `${home} ${width}`).toBe(width >= 1024 ? 4 : width >= 640 ? 2 : 1);
    for (const module of modules) {
      const computed = new Map(module.place.split(' ').map(entry => entry.split(':') as [string, string]));
      expect(module.laid, `${home} ${width} ${module.name}`).toBe(computed.get(String(columns)));
    }
  }
});

test('Map two by two', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const path of ['/', '/extra-processes/']) await mapTwoByTwo(page, path);
});
async function mapTwoByTwo(page: Page, path: string) {
  await page.goto(path);
  const box = (name: string) => page.locator(`article.module[data-module="${name}"]`).evaluate(element => { const { width, height, top } = element.getBoundingClientRect(); return { width, height, top }; });
  const gap = await page.locator('.home-grid').evaluate(grid => parseFloat(getComputedStyle(grid).columnGap));
  const map = await box('map'), cost = await box('cost');
  expect(map.width).toBeCloseTo(cost.width * 2 + gap, 0);
  const { modules } = await laidOut(page);
  expect(modules.find(module => module.name === 'map')!.laid.split(',').slice(2)).toEqual(['2', '2']);
}

/** Which of the light and dark images of `selector` are shown, and whether each shown one is inline. */
const shownImages = (page: Page, selector: string) => page.locator(selector).evaluateAll(images => images
  .filter(image => getComputedStyle(image).display !== 'none')
  .map(image => [image.getAttribute('src')!.split('/').pop(), getComputedStyle(image).display]));

// /extra/ lists eight icon links (test/browser/serve.mjs): their titles and icons, in order.
const EXTRA_TITLES = ['Source', 'Catalogue', 'Profile', 'Site', 'Mail', 'Mirror', 'Docs', 'Network'];
const EXTRA_ICONS = ['github', 'stackledger', 'linkedin', 'website', 'email', 'github', 'website', 'linkedin'];

// The frame of each theme: ink in light, the dark surface's muted colour in dark; no shadow, no rim.
const FRAME = {
  light: { width: '3px', style: 'solid', color: 'rgb(18, 18, 18)', shadow: 'none' },
  dark: { width: '3px', style: 'solid', color: 'rgb(173, 167, 157)', shadow: 'none' },
} as const;
// The body colour of each theme (#F6F3EC, #121110) and stackledger's accent (#0019A8, #5B7BFF).
const BODY = { light: 'rgb(246, 243, 236)', dark: 'rgb(18, 17, 16)' } as const;
const ACCENT = { light: 'rgb(0, 25, 168)', dark: 'rgb(91, 123, 255)' } as const;

for (const [how, set] of [
  ['system preference', async (page: Page, scheme: 'light' | 'dark') => { await page.emulateMedia({ colorScheme: scheme }); }],
  ['theme switch', async (page: Page, scheme: 'light' | 'dark') => {
    await page.emulateMedia({ colorScheme: scheme === 'light' ? 'dark' : 'light' });
    const toggle = page.locator('[data-theme-switch]');
    await toggle.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', scheme);
  }],
] as const) {
  test(`Mark follows the theme (${how})`, async ({ page }) => {
    for (const scheme of ['light', 'dark'] as const) {
      await page.goto('/map/');
      await set(page, scheme);
      // The wordmark is a flex box, so its shown Signature is a flex item (computed display block), before the title.
      expect((await shownImages(page, '.wordmark img')).map(([src]) => src), scheme).toEqual([`signature-${scheme}.svg`]);
      // The map canvas and a legend symbol are still blocks after display: revert.
      expect(await page.locator(`.map-canvas.themed-${scheme}`).evaluate(element => getComputedStyle(element).display), scheme).toBe('block');
      expect(await page.locator(`.symbol.themed-${scheme}`).first().evaluate(element => getComputedStyle(element).display), scheme).toBe('block');
    }
  });

  // catalogue-site "Parent brand endorsement": one symbol per theme, inline before "by Bruno Souza".
  test(`Symbol follows the theme (${how})`, async ({ page }) => {
    for (const scheme of ['light', 'dark'] as const) {
      await page.goto('/software/');
      await set(page, scheme);
      expect(await shownImages(page, '.footer img'), scheme).toEqual([[`symbol-${scheme}.svg`, 'inline']]);
      const after = await page.locator(`.footer img.themed-${scheme}`).evaluate(image => {
        let text = '';
        for (let node = image.nextSibling; node; node = node.nextSibling) text += node.textContent;
        return text;
      });
      expect(after.trim(), scheme).toBe('by Bruno Souza');
    }
  });

  test(`Link icon follows the theme (${how})`, async ({ page }) => {
    for (const scheme of ['light', 'dark'] as const) {
      await page.goto('/extra/');
      await set(page, scheme);
      // Each anchor is an inline-flex box, so its shown icon is a flex item (computed display block).
      expect(await shownImages(page, '.home-icon-links img'), scheme).toEqual(EXTRA_ICONS.map(icon => [`${icon}-${scheme}.svg`, 'block']));
    }
  });

  // The frame tests reach each theme both ways: the system preference and the reader's own choice
  // (:root[data-theme]), which tokens.css styles in separate blocks.
  for (const scheme of ['light', 'dark'] as const) {
    test(`Card frame in ${scheme} (${how})`, async ({ page }) => {
      await page.goto('/');
      await set(page, scheme);
      expect(await frameOf(page, 'article.module')).toEqual(FRAME[scheme]);
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(BODY[scheme]);
    });
  }

  test(`Pressed button keeps its frame (${how})`, async ({ page }) => {
    for (const scheme of ['light', 'dark'] as const) {
      await page.goto('/map/');
      await set(page, scheme);
      const chip = page.locator('.line-chips .btn').first();
      await chip.hover();
      expect(await frameOf(page, '.line-chips .btn'), `${scheme} hovered`).toEqual(FRAME[scheme]);
      await chip.click();
      await expect(chip).toHaveAttribute('aria-pressed', 'true');
      expect(await frameOf(page, '.line-chips .btn[aria-pressed="true"]'), `${scheme} pressed`).toEqual(FRAME[scheme]);
    }
  });
}

// catalogue-site "Site tokens from the design system": the text over primary is the body colour of its theme.
test('Colour on primary', async ({ page }) => {
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/map/');
    const button = page.getByRole('button', { name: 'Zoom in' });
    await button.hover();
    // The button's colour transition is 0.2s.
    await expect.poll(() => button.evaluate(element => getComputedStyle(element).color), scheme).toBe(BODY[scheme]);
  }
});

test('Accent readable on the page', async ({ page }) => {
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/');
    const colours = await page.evaluate(() => {
      const probe = document.createElement('span');
      probe.style.setProperty('color', 'var(--color-accent)');
      document.body.append(probe);
      const accent = getComputedStyle(probe).color;
      probe.remove();
      return { accent, body: getComputedStyle(document.body).backgroundColor };
    });
    expect(colours, scheme).toEqual({ accent: ACCENT[scheme], body: BODY[scheme] });
    const luminance = (rgb: string) => {
      const [r, g, b] = rgb.match(/\d+/g)!.slice(0, 3).map(Number).map(value => { const c = value / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const [high, low] = [luminance(colours.accent), luminance(colours.body)].sort((a, b) => b - a);
    expect((high! + 0.05) / (low! + 0.05), scheme).toBeGreaterThanOrEqual(4.5);
  }
});

test('Focus still visible', async ({ page }) => {
  for (const [scheme, accent] of [['light', ACCENT.light], ['dark', ACCENT.dark]] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/map/');
    const chips = page.locator('.line-chips .btn');
    // Reach the second chip with the keyboard, so the browser treats the focus as keyboard focus.
    await chips.first().focus();
    await page.keyboard.press('Tab');
    const outline = await chips.nth(1).evaluate(element => {
      const style = getComputedStyle(element);
      return { focused: element.matches(':focus-visible'), style: style.outlineStyle, width: style.outlineWidth, color: style.outlineColor };
    });
    expect(outline, scheme).toEqual({ focused: true, style: 'solid', width: '3px', color: accent });
    expect((await frameOf(page, '.line-chips .btn')).width, scheme).toBe('3px');
  }
});

// catalogue-site, Home link icon row and Home link icons, on /extra/ with its eight icon links.
/** The boxes of the row's anchors, of each anchor's shown icon, and of the page's container. */
const rowBoxes = (page: Page) => page.locator('ul.home-icon-links').evaluate(row => {
  const box = (element: Element) => {
    const { left, top, right, bottom, width, height } = element.getBoundingClientRect();
    return { left, top, right, bottom, width, height };
  };
  const anchors = [...row.querySelectorAll('a')];
  return {
    anchors: anchors.map(box),
    icons: anchors.map(anchor => box([...anchor.querySelectorAll('img')].find(image => getComputedStyle(image).display !== 'none')!)),
    container: box(row.closest('.container')!),
  };
});

test('Icons side by side', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/extra/');
  await expect(page.locator('ul.home-icon-links')).toHaveAttribute('role', 'list');
  const row = page.getByRole('list').filter({ has: page.getByRole('link', { name: 'Source (opens in a new tab)', exact: true }) });
  await expect(row).toHaveCount(1);
  await expect(row.getByRole('listitem')).toHaveCount(8);
  expect(await row.getByRole('link').evaluateAll(links => links.map(link => link.getAttribute('aria-label')))).toEqual(EXTRA_TITLES.map(title => `${title} (opens in a new tab)`));
  const { anchors, icons } = await rowBoxes(page);
  for (const anchor of anchors) {
    expect(anchor.top).toBeCloseTo(anchors[0]!.top, 1);
    expect(anchor.width).toBeGreaterThanOrEqual(24);
    expect(anchor.height).toBeGreaterThanOrEqual(24);
  }
  // More than two focus rings (3-pixel outline, 2 pixels out) between neighbours.
  for (let at = 1; at < anchors.length; at++) expect(anchors[at]!.left - anchors[at - 1]!.right).toBeGreaterThan(10);
  for (const icon of icons) expect([icon.width, icon.height]).toEqual([32, 32]);
});

test('Focus ring on an icon link', async ({ page }) => {
  for (const [scheme, accent] of [['light', ACCENT.light], ['dark', ACCENT.dark]] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/extra/');
    const first = page.locator('ul.home-icon-links a').first();
    // Bring the row into view first, so the focus does not scroll the ring to the viewport's edge.
    await first.scrollIntoViewIfNeeded();
    for (let presses = 0; presses < 80 && !(await first.evaluate(anchor => anchor === document.activeElement)); presses++) await page.keyboard.press('Tab');
    await expect(first).toBeFocused();
    const ring = await first.evaluate(anchor => {
      const style = getComputedStyle(anchor);
      const clipping: string[] = [];
      for (let element = anchor.parentElement; element; element = element.parentElement) {
        const { overflowX, overflowY } = getComputedStyle(element);
        if (overflowX !== 'visible' || overflowY !== 'visible') clipping.push(`${element.tagName.toLowerCase()}.${element.className} ${overflowX} ${overflowY}`);
        if (element.tagName === 'SECTION') break;
      }
      const reach = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
      const box = anchor.getBoundingClientRect();
      return {
        focused: anchor.matches(':focus-visible'), style: style.outlineStyle, width: style.outlineWidth, color: style.outlineColor, clipping,
        inside: box.left - reach >= 0 && box.top - reach >= 0 && box.right + reach <= innerWidth && box.bottom + reach <= innerHeight,
      };
    });
    expect(ring, scheme).toEqual({ focused: true, style: 'solid', width: '3px', color: accent, clipping: [], inside: true });
  }
});

test('Narrow row', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/extra/');
  const { anchors, container } = await rowBoxes(page);
  expect(anchors).toHaveLength(8);
  expect(anchors.some(anchor => Math.abs(anchor.top - anchors[0]!.top) > 1)).toBe(true);
  const lines = [...new Set(anchors.map(anchor => Math.round(anchor.top)))].sort((a, b) => a - b);
  const across: number[] = [];
  for (let at = 1; at < anchors.length; at++) {
    if (Math.round(anchors[at]!.top) === Math.round(anchors[at - 1]!.top)) across.push(anchors[at]!.left - anchors[at - 1]!.right);
  }
  expect(across.length).toBeGreaterThan(0);
  for (const gap of across) {
    expect(gap).toBeGreaterThan(10);
    expect(gap).toBeCloseTo(across[0]!, 1);
  }
  // The gap between lines equals the gap across: no line box adds space under an anchor.
  for (let at = 1; at < lines.length; at++) {
    const above = anchors.filter(anchor => Math.round(anchor.top) === lines[at - 1]);
    const below = anchors.filter(anchor => Math.round(anchor.top) === lines[at]);
    expect(Math.min(...below.map(anchor => anchor.top)) - Math.max(...above.map(anchor => anchor.bottom))).toBeCloseTo(across[0]!, 1);
  }
  for (const anchor of anchors) {
    expect(anchor.left).toBeGreaterThanOrEqual(container.left);
    expect(anchor.right).toBeLessThanOrEqual(container.right);
    expect(anchor.width).toBeGreaterThanOrEqual(24);
    expect(anchor.height).toBeGreaterThanOrEqual(24);
  }
});

test('Accessible name of an icon link', async ({ page }) => {
  await page.goto('/extra/');
  const source = page.getByRole('link', { name: 'Source (opens in a new tab)', exact: true });
  await expect(source).toHaveCount(1);
  await expect(source).toHaveAccessibleName('Source (opens in a new tab)');
  // No tooltip: a title attribute would be exposed as the description and read after the name.
  await expect(source).toHaveAccessibleDescription('');
  await expect(source).not.toHaveAttribute('title');
});

test('No combined image', async ({ page }) => {
  await page.goto('/extra/');
  const backgrounds = await page.locator('ul.home-icon-links, ul.home-icon-links li, ul.home-icon-links a, ul.home-icon-links img')
    .evaluateAll(elements => elements.map(element => getComputedStyle(element).backgroundImage));
  expect(backgrounds).toHaveLength(1 + 8 + 8 + 16);
  expect(new Set(backgrounds)).toEqual(new Set(['none']));
});

test('The Reports page under the CSP', async ({ page }) => {
  const watched = await watch(page, '/');
  await page.goto('/');
  await page.getByRole('link', { name: 'Reports', exact: true }).first().click();
  await expect(page).toHaveURL(/\/reports\/$/);
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('heading', { level: 1, name: 'Reports' })).toBeVisible();
  await expect(page.locator('table[data-report="recurring"] tbody tr').first()).toContainText('GBP');
  await expect(page.locator('[data-theme-switch]')).toBeVisible();
  // The calendar link points at a file of this site, served as a calendar.
  const calendar = await page.request.get(await page.locator('a[href$="renewals.ics"]').evaluate(anchor => (anchor as HTMLAnchorElement).href));
  expect(calendar.status()).toBe(200);
  expect(calendar.headers()['content-type']).toContain('text/calendar');
  expect(await calendar.text()).toMatch(/^BEGIN:VCALENDAR\r\n/);
  expect(await violations(page)).toEqual([]);
  expect(watched.problems).toEqual([]);
});

test.describe('Without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('The map and the full table are shown', async ({ page }) => {
    await page.goto('/map/');
    await expect(page.locator('.map-canvas.themed-light svg')).toBeVisible();
    await expect(page.locator('[data-map-tools]')).toBeHidden();
    await expect(page.locator('[data-map-lines]')).toBeVisible();
    await page.goto('/software/');
    const rows = page.locator('[data-software] tbody tr');
    expect(await rows.count()).toBeGreaterThan(20);
    await expect(page.locator('[data-software] tbody tr:visible')).toHaveCount(await rows.count());
    await expect(page.locator('[data-list-tools]')).toBeHidden();
  });
});

// catalogue-site "Interface icons": the zoom icon follows its button's text colour, at rest and on hover.
test('Icon follows the button colour', async ({ page }) => {
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/map/');
    const button = page.getByRole('button', { name: 'Zoom in' });
    const paint = () => button.evaluate(element => {
      const path = element.querySelector('svg path')!;
      return { text: getComputedStyle(element).color, stroke: getComputedStyle(path).stroke, fill: getComputedStyle(path).fill };
    });
    const rest = await paint();
    expect(rest.stroke, scheme).toBe(rest.text);expect(rest.fill, scheme).toBe('none');
    await button.hover();
    // The button's colour transition is 0.2s; wait until the text colour has settled.
    await expect.poll(async () => (await paint()).text).not.toBe(rest.text);
    await page.waitForTimeout(300);
    const hover = await paint();
    expect(hover.stroke, scheme).toBe(hover.text);expect(hover.fill, scheme).toBe('none');
  }
});

// catalogue-site "Interface icons": the theme switch shows the sun in light and the moon in dark.
test('Theme switch icons', async ({ page }) => {
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/');
    const shown = await page.locator('[data-theme-switch] svg').evaluateAll(icons => icons
      .filter(icon => icon.getBoundingClientRect().width > 0)
      .map(icon => icon.parentElement!.className));
    expect(shown, scheme).toEqual([scheme === 'light' ? 'icon-sun' : 'icon-moon']);
  }
  // Each wrapper holds its own icon, as the build wrote it (not swapped).
  const html = await (await page.request.get('/')).text();
  expect(html).toContain(`<span class="icon-sun">${siteIcons().sun}</span>`);
  expect(html).toContain(`<span class="icon-moon">${siteIcons().moon}</span>`);
});

// catalogue-site "Map shown size": a map is never shown larger than its drawn size; the frame hugs it.
test.describe('Map shown size', () => {
  test('Map narrower than the page', async ({ page }) => {
    await page.setViewportSize({ width: 1360, height: 900 });
    await page.goto('/extra/map/');
    const size = await mapSize(page);
    expect(size.viewBoxWidth).toBeLessThan(size.frameContentWidth + size.leftGap + size.rightGap);
    expect(Math.abs(size.width - size.viewBoxWidth)).toBeLessThanOrEqual(1);
    expect(Math.abs(size.frameContentWidth - size.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(size.leftGap - size.rightGap)).toBeLessThanOrEqual(1);
  });
  test('Map wider than the page', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto('/map/');
    const size = await mapSize(page);
    expect(Math.abs(size.width - size.frameContentWidth)).toBeLessThanOrEqual(1);
    expect(Math.abs(size.height - size.width * size.viewBoxHeight / size.viewBoxWidth)).toBeLessThanOrEqual(1);
    expect(size.pageScrolls).toBe(false);
  });
  test('Zoom keeps the shown size', async ({ page }) => {
    await page.goto('/map/');
    const before = await mapSize(page);
    await page.getByRole('button', { name: 'Zoom in' }).click();
    await page.getByRole('button', { name: 'Zoom in' }).click();
    const frame = (await page.locator('[data-map]').boundingBox())!;
    await page.mouse.move(frame.x + 60, frame.y + 60);
    await page.mouse.down();
    await page.mouse.move(frame.x + 160, frame.y + 100, { steps: 5 });
    await page.mouse.up();
    const after = await mapSize(page);
    expect(Math.abs(after.width - before.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(after.height - before.height)).toBeLessThanOrEqual(1);
  });
});

test.describe('Map shown size without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('Shown size without JavaScript', async ({ page }) => {
    await page.setViewportSize({ width: 1360, height: 900 });
    await page.goto('/extra/map/');
    await expect(page.locator('.map-canvas.themed-light svg')).toBeVisible();
    const size = await mapSize(page);
    expect(Math.abs(size.width - size.viewBoxWidth)).toBeLessThanOrEqual(1);
  });
});

/** An element's text without its visually hidden parts, and each hidden part with whether its box is at
 * most 1 x 1 pixel (catalogue-site, External links in a new tab: the note is in the name, not on screen). */
const shownText = (locator: Locator) => locator.evaluate(element => {
  const hidden = [...element.querySelectorAll('.visually-hidden')].map(part => {
    const { width, height } = part.getBoundingClientRect();
    return [part.textContent, width <= 1 && height <= 1] as [string | null, boolean];
  });
  const copy = element.cloneNode(true) as Element;
  for (const part of copy.querySelectorAll('.visually-hidden')) part.remove();
  return { text: (copy.textContent ?? '').replace(/\s+/g, ' ').trim(), hidden };
});

// catalogue-site, External links in a new tab, on /extra/: eight icon links, then the text link Blog.
test('Text link in a new tab', async ({ page }) => {
  await page.goto('/extra/');
  const blog = page.getByRole('link', { name: 'Blog (opens in a new tab)', exact: true });
  await expect(blog).toHaveCount(1);
  await expect(blog).toHaveAccessibleName('Blog (opens in a new tab)');
  await expect(blog).toHaveAccessibleDescription('');
  await expect(blog).not.toHaveAttribute('title');
  await expect(blog).toHaveAttribute('target', '_blank');
  await expect(blog).toHaveAttribute('rel', 'noopener noreferrer');
  expect(await shownText(blog)).toEqual({ text: 'Blog', hidden: [[' (opens in a new tab)', true]] });
});

test('The reader keeps their place', async ({ context, page }) => {
  // The other site is answered here, so the test makes no request outside the machine.
  await context.route('https://blog.example.com/**', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Blog</title><p>Blog</p>' }));
  await page.goto('/extra/');
  const opened = context.waitForEvent('page');
  await page.getByRole('link', { name: 'Blog (opens in a new tab)', exact: true }).click();
  const tab = await opened;
  await tab.waitForLoadState();
  expect(tab.url()).toBe('https://blog.example.com/');
  expect(await tab.evaluate(() => window.opener)).toBeNull();
  expect(await tab.evaluate(() => document.referrer)).toBe('');
  expect(new URL(page.url()).pathname).toBe('/extra/');
  expect(context.pages()).toHaveLength(2);
});

// catalogue-site, Internal links in the same tab.
test('Internal link in the same tab', async ({ context, page }) => {
  await page.goto('/');
  const card = page.locator('article.module[data-module="software"]');
  await card.getByRole('link', { name: 'Map', exact: true }).click();
  await expect(page).toHaveURL(/\/map\/$/);
  expect(context.pages()).toEqual([page]);
});

// catalogue-site, Map backdrop: /extra/ is the site of a scratch catalogue
// with spec.map.backdrop: london (test/browser/serve.mjs).
const cityViews = ['/extra/'];
test.describe('Map backdrop', () => {
  test('London map on the page', async ({ page }) => {
    for (const view of cityViews) {
      await page.goto(`${view}map/`);
      for (const theme of ['light', 'dark']) {
        const svg = page.locator(`.map-canvas.themed-${theme} svg`);
        // The group right after the background holds the water and park paths; the credit ends the SVG.
        expect(await svg.locator(':scope > g:nth-of-type(2) > path').count(), `${view} ${theme}`).toBe(2);
        await expect(svg.locator(':scope > g:last-of-type > text')).toHaveText('© OpenStreetMap contributors');
      }
      // The skills map of the same catalogue stays flat (metro-map, Map backdrop).
      await page.goto(`${view}skill-map/`);
      expect(await page.content(), view).not.toContain('OpenStreetMap');
    }
  });
  test('London credit on the page', async ({ context }) => {
    for (const view of cityViews) {
      // A fresh tab per view, so one view's watcher does not see the other's requests.
      const page = await context.newPage();
      // The policy holds on the page with the credit too (regression "Pages work under the policy").
      const watched = await watch(page, view);
      await page.goto(`${view}map/`);
      await page.waitForLoadState('networkidle');
      expect(await violations(page), view).toEqual([]);
      const credit = page.locator('.map-credit');
      await expect(credit).toHaveCount(1);
      // Map credit in a new tab: the same words on screen, the new tab in the link's name only.
      expect(await shownText(credit), view).toEqual({ text: 'Map data © OpenStreetMap contributors', hidden: [[' (opens in a new tab)', true]] });
      const link = credit.getByRole('link', { name: 'OpenStreetMap contributors (opens in a new tab)', exact: true });
      await expect(link).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright');
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link).not.toHaveAttribute('title');
      // Right under the map frame: the next element, starting below the frame's bottom edge.
      expect(await page.locator('[data-map] + .map-credit').count()).toBe(1);
      const frame = (await page.locator('[data-map]').boundingBox())!;
      const box = (await credit.boundingBox())!;
      expect(box.y).toBeGreaterThanOrEqual(frame.y + frame.height - 1);
      expect(box.y - (frame.y + frame.height)).toBeLessThan(24);
      // In the backdrop credit token of each theme.
      for (const [theme, token] of [['light', '--ds-surface-light-backdrop-credit'], ['dark', '--ds-surface-dark-backdrop-credit']] as const) {
        await page.evaluate(name => document.documentElement.setAttribute('data-theme', name), theme);
        const [colour, expected] = await credit.evaluate((node, name) => {
          const probe = document.createElement('span');
          probe.style.color = getComputedStyle(document.documentElement).getPropertyValue(name);
          document.body.append(probe);
          const value = getComputedStyle(probe).color;
          probe.remove();
          return [getComputedStyle(node).color, value];
        }, token);
        expect(colour, `${view} ${theme}`).toBe(expected);
      }
      expect(watched.problems, view).toEqual([]);
      await page.close();
    }
  });
  test('Credit readable on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const view of cityViews) {
      await page.goto(`${view}map/`);
      const credit = page.locator('.map-credit');
      await expect(credit).toBeVisible();
      expect(await credit.evaluate(node => parseFloat(getComputedStyle(node).fontSize)), view).toBeGreaterThanOrEqual(12);
      const box = (await credit.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(390);
    }
  });
  test('No credit without a city', async ({ page }) => {
    for (const path of ['/', '/map/', '/map/', '/software/', '/skill-map/']) {
      await page.goto(path);
      expect(await page.content(), path).not.toContain('OpenStreetMap');
    }
  });
});

// catalogue-site "Font delivery" and "Font variables": the faces the Fonts API generates, loaded under the policy.
/** The first family of a computed font-family, unquoted. */
const firstFamily = (value: string) => value.split(',')[0]!.trim().replace(/^["']|["']$/g, '');
/** The faces of the generated IBM Plex families the page has loaded, as `family-without-hash weight style`. */
async function loadedFaces(page: Page): Promise<string[]> {
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  const faces = await page.evaluate(() => [...document.fonts].filter(face => face.status === 'loaded').map(face => [face.family, face.weight, face.style]));
  return faces.map(([family, weight, style]) => [family!.replace(/^["']|["']$/g, ''), weight, style] as const)
    .filter(([family]) => /^IBM Plex (?:Sans|Serif|Mono)-[0-9a-f]{16}$/.test(family))
    .map(([family, weight, style]) => `${family.replace(/-[0-9a-f]{16}$/, '')} ${weight} ${style}`);
}
const computedFamily = (page: Page, selector: string) => page.locator(selector).first().evaluate(element => getComputedStyle(element).fontFamily);

test('Fonts load under the policy', async ({ page }) => {
  const watched = await watch(page, '/');
  const loaded = new Set<string>();
  for (const path of ['/', '/software/slack/', '/map/']) {
    await page.goto(path);
    for (const face of await loadedFaces(page)) loaded.add(face);
    expect(await violations(page), path).toEqual([]);
  }
  for (const face of ['IBM Plex Sans 400 normal', 'IBM Plex Sans 600 normal', 'IBM Plex Sans 700 normal',
    'IBM Plex Serif 700 normal', 'IBM Plex Serif 700 italic', 'IBM Plex Mono 400 normal']) expect([...loaded], face).toContain(face);
  expect(watched.problems).toEqual([]);
});

test('Map drawn in the shipped face', async ({ page }) => {
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/map/');
    const map = await computedFamily(page, `.map-canvas.themed-${scheme} svg`);
    expect(firstFamily(map), scheme).toMatch(/^IBM Plex Sans-/);
    const label = await computedFamily(page, `.map-canvas.themed-${scheme} svg text[data-line]`);
    expect(firstFamily(label), scheme).toBe(firstFamily(map));
    await page.goto('/software/slack/');
    const diagram = await computedFamily(page, `.diagram.themed-${scheme} svg`);
    expect(firstFamily(diagram), scheme).toBe(firstFamily(map));
  }
});

test('Body and code faces', async ({ page }) => {
  await page.goto('/');
  expect(firstFamily(await computedFamily(page, 'body'))).toMatch(/^IBM Plex Sans-/);
  expect(firstFamily(await computedFamily(page, 'h1'))).toMatch(/^IBM Plex Serif-/);
  await page.goto('/software/slack/');
  const code = firstFamily(await computedFamily(page, 'main code'));
  expect(code).toMatch(/^IBM Plex Mono-/);
  expect(await loadedFaces(page)).toContain('IBM Plex Mono 400 normal');
});

// catalogue-site "Wordmark": the header's site title in the shipped IBM Plex Serif, italic, 700.
async function wordmark(page: Page) {
  const style = await page.locator('.wordmark').evaluate(element => {
    const computed = getComputedStyle(element);
    return { family: computed.fontFamily, style: computed.fontStyle, weight: computed.fontWeight, text: element.textContent };
  });
  return { ...style, family: firstFamily(style.family), loaded: await loadedFaces(page) };
}

test('Wordmark face', async ({ page }) => {
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    for (const path of ['/', '/map/']) {
      await page.goto(path);
      const mark = await wordmark(page);
      expect(mark.family, `${scheme} ${path}`).toMatch(/^IBM Plex Serif-[0-9a-f]{16}$/);
      expect([mark.style, mark.weight], `${scheme} ${path}`).toEqual(['italic', '700']);
      expect(mark.loaded, `${scheme} ${path}`).toContain('IBM Plex Serif 700 italic');
    }
  }
});

test('Wordmark with the longest title', async ({ page }) => {
  await page.goto('/');
  const standard = await wordmark(page);
  await page.goto('/extra/');
  const longest = await wordmark(page);
  expect(longest.text).toHaveLength(60);
  expect([longest.family, longest.style, longest.weight]).toEqual([standard.family, standard.style, standard.weight]);
  expect(longest.loaded).toContain('IBM Plex Serif 700 italic');
});
