import { test, expect } from '@playwright/test';

test.beforeEach(async ({ context }) => {
  await context.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await context.route('**/api/**', route => route.fulfill({ json: { data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 }, hasMore: false } }));
  await context.route('**/api/staff/me', route => route.fulfill({ status: 401, json: { message: 'Unauthorized' } }));
  await context.route('**/api/tourism/festivities', route => route.fulfill({ json: [] }));
  await context.route('**/api/about/profile', route => route.fulfill({ json: { title: 'Brief Profile', content: 'Synthetic optimization profile.' } }));
});

test('search code stays off the homepage and delayed loading stays keyboard dismissible', async ({ page }) => {
  const scripts: string[] = [];
  page.on('request', request => { if (request.resourceType() === 'script') scripts.push(request.url()); });
  let release!: () => void;
  const ready = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/assets/GlobalSearch-*.js', async route => { await ready; await route.continue(); });
  await page.goto('/');
  expect(scripts.filter(url => /GlobalSearch-/.test(url))).toEqual([]);
  const search = page.getByRole('button', { name: 'Search', exact: true });
  await search.focus();
  await search.press('Enter');
  try {
    await expect(page.getByRole('status').filter({ hasText: 'Loading search' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Close search', exact: true })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Close search', exact: true })).toBeFocused();
    expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Site search' })).toHaveCount(0);
    await expect(search).toBeFocused();
  } finally { release(); }
  await search.click();
  await expect(page.getByRole('dialog', { name: 'Site search' }).getByRole('searchbox')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Site search' })).toHaveCount(0);
});

test('public route intent prefetches code while content remains a fresh navigation read', async ({ page }) => {
  let reads = 0;
  await page.route('**/api/about/profile', route => { reads++; return route.fulfill({ json: { title: 'Brief Profile', content: 'Synthetic optimization profile.' } }); });
  await page.goto('/');
  const profile = page.locator('a[href="/about/profile"]').filter({ visible: true }).first();
  await profile.focus();
  await page.waitForTimeout(250);
  expect(reads).toBe(0);
  await profile.press('Enter');
  await expect(page.getByRole('article', { name: 'Brief Profile text' })).toContainText('Synthetic optimization profile.');
  expect(reads).toBe(1);
});

test('a failed search chunk keeps public navigation available and the error dismissible', async ({ page }) => {
  await page.route('**/assets/GlobalSearch-*.js', route => route.abort());
  await page.goto('/');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Search is unavailable' })).toBeVisible();
  await expect(page.locator('#home h1')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Close search', exact: true })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('button', { name: 'Reload page', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Site search' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Search', exact: true })).toBeFocused();
  await expect(page.getByRole('banner')).toBeVisible();
});

for (const width of [390, 1280]) test(`offscreen homepage sections reveal without layout shifts at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    (window as any).__scrollCls = 0;
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) {
        if (!(entry as any).hadRecentInput) (window as any).__scrollCls += (entry as any).value;
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto('/');
  await expect(page.locator('#home h1')).toBeVisible();
  const sections = page.locator('#main-content main > section');
  for (const section of await sections.all()) {
    await section.scrollIntoViewIfNeeded();
    await page.waitForTimeout(150);
    expect((await section.boundingBox())!.height).toBeGreaterThan(0);
    await expect(section).toBeVisible();
  }
  const scrollCls = await page.evaluate(() => (window as any).__scrollCls);
  console.log(JSON.stringify({ viewportWidth: width, scrollCls }));
  expect(scrollCls).toBeLessThanOrEqual(.1);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#offices')).toHaveCSS('content-visibility', 'visible');
  await page.emulateMedia({ media: 'screen' });
  await page.goto('/#offices');
  await expect(page.locator('#offices h2')).toBeInViewport();
});
