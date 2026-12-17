/** Browser checks of the Skills section (skills-site spec) and of the zone filter with a multi-word
 * software zone (catalogue-site, Map interaction). Sites are built by test/browser/serve.mjs: the
 * example with examples/northwind-skills at the root, and a small catalogue under /extra/
 * (a zone named `Team tools`, one skill line, no playbook zones, no rules). Run npm run test:browser.
 */
import { expect, test, type Page } from '@playwright/test';
import { mapSize } from './map-size.js';

declare global {
  interface Window { cspViolations: string[] }
}

const visibleRows = (page: Page, table = '[data-software]') => page.locator(`${table} tbody tr:visible`);

test('Pages work under the policy', async ({ page }) => {
  test.setTimeout(120_000);
  const problems: string[] = [];
  await page.addInitScript(() => {
    window.cspViolations = [];
    document.addEventListener('securitypolicyviolation', event => window.cspViolations.push(`${event.violatedDirective} ${event.blockedURI}`));
  });
  page.on('console', message => { if (message.type() === 'error') problems.push(message.text()); });
  page.on('pageerror', error => problems.push(error.message));
  page.on('response', response => { if (response.status() >= 400) problems.push(`HTTP ${response.status()} ${response.url()}`); });
  for (const path of ['skills/', 'skill-map/', 'rules/', 'skills/writer/', 'playbooks/publishing/', 'agents/reviewer/']) {
    await page.goto(`/${path}`);
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => window.cspViolations), path).toEqual([]);
  }
  expect(problems).toEqual([]);
});

// skills-site "Skills sub-navigation" (Skills overview marked) and catalogue-site "Tab bar": the tabs open the overviews.
test('The Skills and Software tabs open the overviews', async ({ page }) => {
  await page.goto('/extra/skills/');
  await page.locator('header a.tab', { hasText: 'Skills' }).click();
  await expect(page).toHaveURL(/\/extra\/overview\/skills\/$/);
  await expect(page.locator('header a.tab[aria-current="page"]')).toHaveText('Skills');
  await expect(page.locator('.sub-nav a[aria-current="page"]')).toHaveText('Overview');
  await expect(page.locator('main h1')).toHaveText('Skills overview');
  await page.locator('header a.tab', { hasText: 'Software' }).click();
  await expect(page).toHaveURL(/\/extra\/overview\/software\/$/);
  await expect(page.locator('.sub-nav a[aria-current="page"]')).toHaveText('Overview');
  await expect(page.locator('.sub-nav a.sub-link').first()).toHaveText('Overview');
});

test('Agents with one name in two plugins', async ({ page }) => {
  for (const plugin of ['writing', 'review']) {
    await page.goto(`/extra/agents/${plugin}--reviewer/`);
    await expect(page.locator('h1')).toHaveText(`${plugin}:reviewer`);
    await expect(page.locator('[data-plugin]')).toContainText(`Plugin ${plugin}`);
    await expect(page.locator('[data-plugin]')).toContainText('Marketplace northwind-skills');
  }
  await page.goto('/extra/skills/');
  await expect(page.getByRole('link', { name: 'writing:reviewer' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'review:reviewer' })).toBeVisible();
});

test.describe('Skills list', () => {
  test.beforeEach(async ({ page }) => { await page.goto('/skills/'); });
  test('Search', async ({ page }) => {
    await page.locator('[data-search]').fill('REVIEW');
    const rows = visibleRows(page);
    expect(await rows.count()).toBeGreaterThan(0);
    for (const text of await rows.allInnerTexts()) expect(text.toLowerCase()).toContain('review');
  });
  test('Kind filter', async ({ page }) => {
    await page.locator('[data-filter="kind"]').selectOption('playbook');
    await expect(visibleRows(page)).toHaveCount(2);
    for (const kind of await page.locator('[data-software] tbody tr:visible [data-column="kind"]').allInnerTexts()) expect(kind).toBe('playbook');
  });
  test('Nothing matches', async ({ page }) => {
    await page.locator('[data-search]').fill('no-such-skill-anywhere');
    await expect(page.locator('[data-no-match]')).toBeVisible();
  });
});

// skills-site "Skills list": Marketplace filter, on the journeys example (three marketplaces and a loose folder).
test('Marketplace filter', async ({ page }) => {
  await page.goto('/skills-journeys/skills/');
  const filter = page.locator('select[data-filter="marketplace"]');
  expect(await filter.locator('option').allTextContents()).toEqual(expect.arrayContaining(['Foundry', 'Integration', 'Studio']));
  const loose = page.locator('[data-software] tbody tr').filter({ has: page.locator('[data-column="marketplace"]:text-is("")') });
  expect(await loose.count()).toBeGreaterThan(0);
  await filter.selectOption({ label: 'Foundry' });
  const shown = visibleRows(page);
  expect(await shown.count()).toBeGreaterThan(0);
  for (const market of await page.locator('[data-software] tbody tr:visible [data-column="marketplace"]').allTextContents()) expect(market).toBe('Foundry');
  for (const plugin of await page.locator('[data-software] tbody tr:visible [data-column="plugin"]').allTextContents()) expect(plugin).not.toBe('');
  await expect(loose.first()).toBeHidden();
});

// catalogue-site "Lists on a phone": Other lists at 375 px.
test('Other lists at 375 px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  for (const path of ['/skills/', '/rules/', '/reports/']) {
    await page.goto(path);
    const wide = await page.evaluate(() => {
      const width = document.documentElement.clientWidth;
      // The header row of a list table stays for screen readers, clipped to nothing (site.css), so it is not shown.
      return [...document.querySelectorAll('body *')].filter(element => !element.closest('.list-table thead'))
        .filter(element => { const box = element.getBoundingClientRect(); return box.width > 0 && (box.right > width + 0.5 || box.width > width + 0.5); })
        .map(element => `${element.tagName.toLowerCase()}.${element.className}`).slice(0, 5)
        .concat(document.documentElement.scrollWidth > width ? ['page scrolls sideways'] : []);
    });
    expect(wide, path).toEqual([]);
    const cells = await page.locator('table tbody tr:visible td').evaluateAll(list => list.filter(cell => getComputedStyle(cell).display !== 'none')
      .map(cell => [cell.getAttribute('data-label'), getComputedStyle(cell, '::before').content]));
    expect(cells.length, path).toBeGreaterThan(0);
    for (const [label, before] of cells) expect(before, `${path} ${label}`).toBe(`"${label}"`);
  }
});

test.describe('Skills map page', () => {
  test.beforeEach(async ({ page }) => { await page.goto('/skill-map/'); });
  const svg = (page: Page) => page.locator('.map-canvas.themed-light svg');
  test('Station link', async ({ page }) => {
    await svg(page).locator('g[data-ref="skill:writer"]').click();
    await expect(page).toHaveURL(/\/skills\/writer\/$/);
    await page.goBack();
    await svg(page).locator('g[data-ref="skill:writer"]').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/skills\/writer\/$/);
  });
  test('Highlight a skill line', async ({ page }) => {
    const chip = page.locator('[data-map-lines] button[data-line="line:publish"]');
    await chip.click();
    await expect(svg(page).locator('g[data-ref="line:change"]')).toHaveClass(/is-dimmed/);
    expect(await svg(page).locator('.is-dimmed[data-line~="line:publish"]').count()).toBe(0);
    await chip.click();
    await expect(svg(page).locator('.is-dimmed')).toHaveCount(0);
  });
  test('Filter by a playbook zone', async ({ page }) => {
    // editor is in both zones, writer only in publishing.
    await page.locator('[data-zone-filter]').selectOption('engineering');
    await expect(svg(page).locator('g[data-ref="skill:writer"]')).toHaveClass(/is-dimmed/);
    await expect(svg(page).locator('g[data-ref="skill:editor"]')).not.toHaveClass(/is-dimmed/);
    await page.locator('[data-zone-filter]').selectOption('publishing');
    await expect(svg(page).locator('g[data-ref="skill:writer"]')).not.toHaveClass(/is-dimmed/);
    await expect(svg(page).locator('g[data-ref="skill:editor"]')).not.toHaveClass(/is-dimmed/);
  });
  test('No zone filter without zones', async ({ page }) => {
    await page.goto('/extra/skill-map/');
    await expect(page.locator('[data-map-tools]')).toBeVisible();
    await expect(page.locator('[data-zone-filter]')).toHaveCount(0);
  });
});

test('Box link', async ({ page }) => {
  await page.goto('/skills/writer/');
  const box = page.locator('[data-diagram] .themed-light svg g[data-ref="playbook:publishing"]');
  await box.click();
  await expect(page).toHaveURL(/\/playbooks\/publishing\/$/);
  await page.goBack();
  await box.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/playbooks\/publishing\/$/);
});

test.describe('Rules index', () => {
  test('Search rules', async ({ page }) => {
    await page.goto('/rules/');
    await page.locator('[data-search]').fill('voi-01');
    await expect(visibleRows(page)).toHaveCount(1);
    expect((await visibleRows(page).innerText()).toLowerCase()).toContain('voi-01');
  });
  test('No rules', async ({ page }) => {
    await page.goto('/extra/rules/');
    await expect(page.locator('main')).toContainText('No rules');
  });
});

test('Zone with a space in its name', async ({ page }) => {
  await page.goto('/extra/map/');
  const svg = page.locator('.map-canvas.themed-light svg');
  await page.locator('[data-zone-filter]').selectOption('team tools');
  await expect(svg.locator('g[data-ref="component:wiki"]')).not.toHaveClass(/is-dimmed/);
  await expect(svg.locator('g[data-ref="component:ledger"]')).toHaveClass(/is-dimmed/);
});

test.describe('Without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('Without JavaScript', async ({ page }) => {
    await page.goto('/skills/');
    const rows = page.locator('[data-software] tbody tr');
    await expect(visibleRows(page)).toHaveCount(await rows.count());
    await expect(page.locator('[data-list-tools]')).toBeHidden();
  });
  test('Map without JavaScript', async ({ page }) => {
    await page.goto('/skill-map/');
    await expect(page.locator('.map-canvas.themed-light svg')).toBeVisible();
    await expect(page.locator('[data-map-tools]')).toBeHidden();
    // Whole, at the size "Skills map shown size" gives (the example map fits the 1360-pixel window).
    const size = await mapSize(page);
    expect(Math.abs(size.width - size.viewBoxWidth)).toBeLessThanOrEqual(1);
  });
  test('Skills shown size without JavaScript', async ({ page }) => {
    await page.setViewportSize({ width: 1360, height: 900 });
    await page.goto('/skill-map/');
    await expect(page.locator('.map-canvas.themed-light svg')).toBeVisible();
    const size = await mapSize(page);
    expect(Math.abs(size.width - size.viewBoxWidth)).toBeLessThanOrEqual(1);
  });
});

// skills-site "Skills map shown size": sized as the software map page; same ink on both maps.
test.describe('Skills map shown size', () => {
  test('Skills map not enlarged', async ({ page }) => {
    await page.setViewportSize({ width: 1360, height: 900 });
    await page.goto('/skill-map/');
    const size = await mapSize(page);
    expect(Math.abs(size.width - size.viewBoxWidth)).toBeLessThanOrEqual(1);
    expect(Math.abs(size.frameContentWidth - size.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(size.leftGap - size.rightGap)).toBeLessThanOrEqual(1);
  });
  test('Same ink as the software map', async ({ page }) => {
    await page.setViewportSize({ width: 1360, height: 900 });
    await page.goto('/map/');
    const software = await mapSize(page);
    await page.goto('/skill-map/');
    const skills = await mapSize(page);
    const softwareScale = software.width / software.viewBoxWidth;
    const skillsScale = skills.width / skills.viewBoxWidth;
    expect(softwareScale).toBeLessThanOrEqual(1.01);
    expect(skillsScale).toBeLessThanOrEqual(1.01);
    expect(Math.abs(softwareScale - skillsScale) / skillsScale).toBeLessThan(0.06);
  });
  test('Skills map just wider than the room', async ({ page }) => {
    await page.setViewportSize({ width: 677, height: 900 });
    await page.goto('/skill-map/');
    const size = await mapSize(page);
    expect(size.frameContentWidth).toBeLessThan(size.viewBoxWidth);
    expect(Math.abs(size.width - size.frameContentWidth)).toBeLessThanOrEqual(1);
    expect(size.pageScrolls).toBe(false);
  });
  test('Skills map on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto('/skill-map/');
    const size = await mapSize(page);
    expect(Math.abs(size.width - size.frameContentWidth)).toBeLessThanOrEqual(1);
    expect(size.pageScrolls).toBe(false);
  });
  test('Skills zoom keeps the shown size', async ({ page }) => {
    await page.goto('/skill-map/');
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

test.describe('Journeys and marketplace zones', () => {
  const svg = (page: Page) => page.locator('[data-map] svg').first();
  test.beforeEach(async ({ page }) => { await page.goto('/skills-journeys/skill-map/'); });
  test('Filter label and options', async ({ page }) => {
    await expect(page.locator('label.map-zone')).toContainText('Marketplace');
    await expect(page.locator('[data-zone-filter] option').first()).toHaveText('All marketplaces');
    expect(await page.locator('[data-zone-filter] option').allInnerTexts()).toEqual(['All marketplaces', 'Studio', 'Foundry', 'Integration', 'Loose skills']);
    await expect(page.locator('.lead')).toContainText('journey');
    await expect(page.locator('#stops')).toHaveText('Journeys and their stops');
  });
  test('Filter by a marketplace zone', async ({ page }) => {
    // writing:draft is a Studio station only; engineering:spec is in Foundry only.
    await page.locator('[data-zone-filter]').selectOption('marketplace--northwind-foundry');
    await expect(svg(page).locator('g[data-ref="skill:writing--draft"]')).toHaveClass(/is-dimmed/);
    await expect(svg(page).locator('g[data-ref="skill:engineering--spec"]')).not.toHaveClass(/is-dimmed/);
    await page.locator('[data-zone-filter]').selectOption('marketplace--northwind-studio');
    await expect(svg(page).locator('g[data-ref="skill:writing--draft"]')).not.toHaveClass(/is-dimmed/);
    await expect(svg(page).locator('g[data-ref="skill:engineering--spec"]')).toHaveClass(/is-dimmed/);
  });
  test('Journeys as chips and a list', async ({ page }) => {
    await expect(page.locator('[data-line]').filter({ hasText: 'Ship an integration change' }).first()).toBeVisible();
    await expect(page.locator('#stops')).toBeVisible();
  });
});

test.describe('Project journeys', () => {
  test('Skills and marketplaces of a project', async ({ page }) => {
    await page.goto('/skills-journeys/software/northwind-orders/');
    const section = page.locator('[data-skill-journeys]');
    await expect(section.locator('h2')).toHaveText('Skill journeys');
    // `integration, change` is shown in the order of the map's lines; each item once.
    expect(await section.locator('[data-skills] li').count()).toBe(new Set(await section.locator('[data-skills] a').allInnerTexts()).size);
    expect(await section.locator('[data-marketplaces] li').allInnerTexts()).toEqual(['Foundry', 'Loose skills', 'Integration']);
    // Each journey links its place on the skills map (skills-site, Journeys followed by a project).
    for (const target of await section.locator('[data-journeys] a').evaluateAll(links => links.map(link => link.getAttribute('href')))) expect(target).toMatch(/skill-map\/#journey-[a-z0-9-]+$/);
    await section.locator('[data-skills] a').first().click();
    await expect(page.locator('h1')).toBeVisible();
  });
  test('One journey only', async ({ page }) => {
    await page.goto('/skills-journeys/software/northwind-wiki/');
    await expect(page.locator('[data-journeys] li')).toHaveCount(1);
    await expect(page.locator('[data-journeys] li')).toContainText('Publish an article');
    expect(await page.locator('[data-marketplaces] li').allInnerTexts()).toEqual(['Studio']);
  });
  test('Followed by', async ({ page }) => {
    await page.goto('/skills-journeys/skill-map/');
    expect(await page.locator('[data-followed-by]').allInnerTexts()).toEqual([
      'Followed by Northwind Orders, Northwind Portal', 'Followed by Northwind Orders', 'Followed by Northwind Portal, Northwind Wiki']);
  });
});
