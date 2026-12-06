/** Browser checks of the built Northwind sites (catalogue-site task 5.1), served under /full/ and
 * /staff/ of one origin by test/browser/serve.mjs. Run npm run test:browser (Chromium).
 *
 * Every page of both sites is opened under the fixed CSP: no policy violation (DOM event and console),
 * no failed request, no request outside the page's site prefix and none to another origin. Then the
 * interactions of the catalogue-site spec: zoom, reset, pan, zone filter, line highlight, station
 * links (click and Enter), diagram links, search, nothing matches, the remembered theme, and the
 * map and table without JavaScript, and the full site's Reports page and calendar file (licence-reports).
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

for (const site of ['full', 'staff']) {
  test(`Pages work under the policy and stay in /${site}/ (Two sites on one host)`, async ({ page }) => {
    test.setTimeout(120_000);
    const prefix = `/${site}/`;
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
}

test('The violation detector works (positive control)', async ({ page }) => {
  await watch(page, '/full/');
  await page.goto('/full/');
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
    await page.goto('/full/map/');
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
    expect(page.url()).toMatch(/\/full\/map\/$/);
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
    await expect(page).toHaveURL(/\/full\/software\/slack\/$/);
    await expect(page.locator('h1')).toHaveText('Slack');
  });

  test('Station link (Enter)', async ({ page }) => {
    const station = page.locator('.map-canvas.themed-light svg g[data-ref="component:slack"]');
    await expect(station).toHaveAttribute('role', 'link');
    await station.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/full\/software\/slack\/$/);
  });
});

test.describe('Diagram links', () => {
  test('Neighbourhood box (click and Enter)', async ({ page }) => {
    await page.goto('/full/software/slack/');
    const box = page.locator('.diagram.themed-light svg g[data-ref="resource:licence-slack"]');
    await box.click();
    await expect(page).toHaveURL(/\/full\/licences\/licence-slack\/$/);
    await page.goBack();
    await page.locator('.diagram.themed-light svg g[data-ref="resource:licence-slack"]').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/full\/licences\/licence-slack\/$/);
  });

  test('Journey strip stop and interchange badge', async ({ page }) => {
    await page.goto('/staff/journeys/ship/');
    await page.locator('.diagram.themed-light svg g[data-ref="component:linear"]').click();
    await expect(page).toHaveURL(/\/staff\/software\/linear\/$/);
    await page.goBack();
    const badge = page.locator('.diagram.themed-light svg g[data-ref^="line:"]:not([data-ref="line:ship"])').first();
    const ref = await badge.getAttribute('data-ref');
    await badge.click();
    await expect(page).toHaveURL(new RegExp(`/staff/journeys/${ref!.slice('line:'.length)}/$`));
  });
});

test.describe('Software list', () => {
  const visibleRows = (page: Page) => page.locator('[data-software] tbody tr:visible');

  test('Search', async ({ page }) => {
    await page.goto('/full/software/');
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
    await page.goto('/full/software/');
    await page.locator('select[data-filter="kind"]').selectOption('licence');
    const kinds = await page.locator('[data-software] tbody tr:visible td[data-column="kind"]').allTextContents();
    expect(kinds.length).toBeGreaterThan(0);
    expect(new Set(kinds)).toEqual(new Set(['licence']));
  });

  test('Nothing matches', async ({ page }) => {
    await page.goto('/full/software/');
    await page.locator('[data-search]').fill('zzz-no-such-item');
    await expect(visibleRows(page)).toHaveCount(0);
    await expect(page.locator('[data-no-match]')).toBeVisible();
    await expect(page.locator('[data-no-match]')).toHaveText('No item matches.');
  });
});

test('Theme remembered', async ({ page }) => {
  await page.goto('/full/map/');
  await expect(page.locator('.map-canvas.themed-light')).toBeVisible();
  await page.locator('[data-theme-switch]').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.goto('/full/software/slack/');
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

// catalogue-site "Home banner art", "Home links" and "Family mark": images that follow the width and the theme.
test('Banner keeps its ratio', async ({ page }) => {
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/full/');
    const sizes = await page.locator('.home-banner-art').evaluate(image => {
      const box = image.getBoundingClientRect(), container = image.parentElement!;
      const style = getComputedStyle(container);
      return { width: box.width, height: box.height, content: container.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) };
    });
    expect(sizes.width, `${width}`).toBeCloseTo(sizes.content, 0);
    expect(sizes.height / sizes.width, `${width}`).toBeCloseTo(420 / 1200, 2);
  }
});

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
// The body colour of each theme (#F6F3EC, #121110) and stackledger's accent (#3B5BDB, #7D8CFF).
const BODY = { light: 'rgb(246, 243, 236)', dark: 'rgb(18, 17, 16)' } as const;
const ACCENT = { light: 'rgb(59, 91, 219)', dark: 'rgb(125, 140, 255)' } as const;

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
      await page.goto('/full/map/');
      await set(page, scheme);
      // The brand link is a flex box, so its shown mark is a flex item (computed display block).
      expect((await shownImages(page, '.navbar-brand img')).map(([src]) => src), scheme).toEqual(['favicon.svg']);
      // The map canvas and a legend symbol are still blocks after display: revert.
      expect(await page.locator(`.map-canvas.themed-${scheme}`).evaluate(element => getComputedStyle(element).display), scheme).toBe('block');
      expect(await page.locator(`.symbol.themed-${scheme}`).first().evaluate(element => getComputedStyle(element).display), scheme).toBe('block');
    }
  });

  // catalogue-site "Parent brand endorsement": one symbol per theme, inline before "by Bruno Souza".
  test(`Symbol follows the theme (${how})`, async ({ page }) => {
    for (const scheme of ['light', 'dark'] as const) {
      await page.goto('/staff/software/');
      await set(page, scheme);
      expect(await shownImages(page, '.footer-bottom img'), scheme).toEqual([[`symbol-${scheme}.svg`, 'inline']]);
      const after = await page.locator(`.footer-bottom img.themed-${scheme}`).evaluate(image => {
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
      await page.goto('/full/');
      await set(page, scheme);
      expect(await frameOf(page, '.card')).toEqual(FRAME[scheme]);
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(BODY[scheme]);
    });
  }

  test(`Pressed button keeps its frame (${how})`, async ({ page }) => {
    for (const scheme of ['light', 'dark'] as const) {
      await page.goto('/full/map/');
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
    await page.goto('/full/map/');
    const button = page.getByRole('button', { name: 'Zoom in' });
    await button.hover();
    // The button's colour transition is 0.2s.
    await expect.poll(() => button.evaluate(element => getComputedStyle(element).color), scheme).toBe(BODY[scheme]);
  }
});

test('Accent readable on the page', async ({ page }) => {
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/full/');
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
    await page.goto('/full/map/');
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
  const watched = await watch(page, '/full/');
  await page.goto('/full/');
  await page.getByRole('link', { name: 'Reports', exact: true }).first().click();
  await expect(page).toHaveURL(/\/full\/reports\/$/);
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
  // The staff site has neither the page nor a link to it.
  await page.goto('/staff/');
  await expect(page.getByRole('link', { name: 'Reports', exact: true })).toHaveCount(0);
  expect((await page.request.get('/staff/reports/')).status()).toBe(404);
});

test.describe('Without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('The map and the full table are shown', async ({ page }) => {
    await page.goto('/staff/map/');
    await expect(page.locator('.map-canvas.themed-light svg')).toBeVisible();
    await expect(page.locator('[data-map-tools]')).toBeHidden();
    await expect(page.locator('[data-map-lines]')).toBeVisible();
    await page.goto('/staff/software/');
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
    await page.goto('/full/map/');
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
    await page.goto('/full/');
    const shown = await page.locator('[data-theme-switch] svg').evaluateAll(icons => icons
      .filter(icon => icon.getBoundingClientRect().width > 0)
      .map(icon => icon.parentElement!.className));
    expect(shown, scheme).toEqual([scheme === 'light' ? 'icon-sun' : 'icon-moon']);
  }
  // Each wrapper holds its own icon, as the build wrote it (not swapped).
  const html = await (await page.request.get('/full/')).text();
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
    await page.goto('/full/map/');
    const size = await mapSize(page);
    expect(Math.abs(size.width - size.frameContentWidth)).toBeLessThanOrEqual(1);
    expect(Math.abs(size.height - size.width * size.viewBoxHeight / size.viewBoxWidth)).toBeLessThanOrEqual(1);
    expect(size.pageScrolls).toBe(false);
  });
  test('Zoom keeps the shown size', async ({ page }) => {
    await page.goto('/full/map/');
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
  await page.goto('/full/');
  const card = page.locator('.home-cards .card').filter({ has: page.getByRole('heading', { name: 'Software' }) });
  await card.getByRole('link', { name: 'Map', exact: true }).click();
  await expect(page).toHaveURL(/\/full\/map\/$/);
  expect(context.pages()).toEqual([page]);
});

// catalogue-site, Map backdrop: /extra/ and /extra-staff/ are the full and staff sites of a scratch catalogue
// with spec.map.backdrop: london (test/browser/serve.mjs).
const cityViews = ['/extra/', '/extra-staff/'];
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
    for (const path of ['/full/', '/full/map/', '/staff/map/', '/full/software/', '/full/skill-map/']) {
      await page.goto(path);
      expect(await page.content(), path).not.toContain('OpenStreetMap');
    }
  });
});

// catalogue-site "Font delivery" and "Font variables": the faces the Fonts API generates, loaded under the policy.
/** The first family of a computed font-family, unquoted. */
const firstFamily = (value: string) => value.split(',')[0]!.trim().replace(/^["']|["']$/g, '');
/** The faces of the generated Source families the page has loaded, as `family-without-hash weight style`. */
async function loadedFaces(page: Page): Promise<string[]> {
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  const faces = await page.evaluate(() => [...document.fonts].filter(face => face.status === 'loaded').map(face => [face.family, face.weight, face.style]));
  return faces.map(([family, weight, style]) => [family!.replace(/^["']|["']$/g, ''), weight, style] as const)
    .filter(([family]) => /^Source (?:Sans 3|Serif 4|Code Pro)-[0-9a-f]{16}$/.test(family))
    .map(([family, weight, style]) => `${family.replace(/-[0-9a-f]{16}$/, '')} ${weight} ${style}`);
}
const computedFamily = (page: Page, selector: string) => page.locator(selector).first().evaluate(element => getComputedStyle(element).fontFamily);

test('Fonts load under the policy', async ({ page }) => {
  const watched = await watch(page, '/full/');
  const loaded = new Set<string>();
  for (const path of ['/full/', '/full/software/slack/', '/full/map/']) {
    await page.goto(path);
    for (const face of await loadedFaces(page)) loaded.add(face);
    expect(await violations(page), path).toEqual([]);
  }
  for (const face of ['Source Sans 3 400 normal', 'Source Sans 3 600 normal', 'Source Sans 3 700 normal', 'Source Sans 3 900 normal',
    'Source Serif 4 700 normal', 'Source Serif 4 700 italic', 'Source Code Pro 400 normal']) expect([...loaded], face).toContain(face);
  expect(watched.problems).toEqual([]);
});

test('Map drawn in the shipped face', async ({ page }) => {
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/full/map/');
    const map = await computedFamily(page, `.map-canvas.themed-${scheme} svg`);
    expect(firstFamily(map), scheme).toMatch(/^Source Sans 3-/);
    const label = await computedFamily(page, `.map-canvas.themed-${scheme} svg text[data-line]`);
    expect(firstFamily(label), scheme).toBe(firstFamily(map));
    await page.goto('/full/software/slack/');
    const diagram = await computedFamily(page, `.diagram.themed-${scheme} svg`);
    expect(firstFamily(diagram), scheme).toBe(firstFamily(map));
  }
});

test('Body and code faces', async ({ page }) => {
  await page.goto('/full/');
  expect(firstFamily(await computedFamily(page, 'body'))).toMatch(/^Source Sans 3-/);
  expect(firstFamily(await computedFamily(page, 'h1'))).toMatch(/^Source Serif 4-/);
  await page.goto('/full/software/slack/');
  const code = firstFamily(await computedFamily(page, 'main code'));
  expect(code).toMatch(/^Source Code Pro-/);
  expect(await loadedFaces(page)).toContain('Source Code Pro 400 normal');
});

// catalogue-site "Wordmark": the header's site title in the shipped Source Serif 4, italic, 700.
async function wordmark(page: Page) {
  const style = await page.locator('.header .navbar-brand').evaluate(element => {
    const computed = getComputedStyle(element);
    return { family: computed.fontFamily, style: computed.fontStyle, weight: computed.fontWeight, text: element.textContent };
  });
  return { ...style, family: firstFamily(style.family), loaded: await loadedFaces(page) };
}

test('Wordmark face', async ({ page }) => {
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    for (const path of ['/full/', '/staff/map/']) {
      await page.goto(path);
      const mark = await wordmark(page);
      expect(mark.family, `${scheme} ${path}`).toMatch(/^Source Serif 4-[0-9a-f]{16}$/);
      expect([mark.style, mark.weight], `${scheme} ${path}`).toEqual(['italic', '700']);
      expect(mark.loaded, `${scheme} ${path}`).toContain('Source Serif 4 700 italic');
    }
  }
});

test('Wordmark with the longest title', async ({ page }) => {
  await page.goto('/full/');
  const standard = await wordmark(page);
  await page.goto('/extra/');
  const longest = await wordmark(page);
  expect(longest.text).toHaveLength(60);
  expect([longest.family, longest.style, longest.weight]).toEqual([standard.family, standard.style, standard.weight]);
  expect(longest.loaded).toContain('Source Serif 4 700 italic');
});
