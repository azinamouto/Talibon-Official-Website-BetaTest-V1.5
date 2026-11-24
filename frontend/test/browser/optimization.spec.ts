import { test, expect } from '@playwright/test';

test.beforeEach(async ({ context }) => {
  await context.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await context.route('**/api/**', route => route.fulfill({ json: { data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 }, hasMore: false } }));
  await context.route('**/api/staff/me', route => route.fulfill({ status: 401, json: { message: 'Unauthorized' } }));
  await context.route('**/api/tourism/festivities', route => route.fulfill({ json: [] }));
  await context.route('**/api/about/profile', route => route.fulfill({ json: { title: 'Brief Profile', content: 'Synthetic optimization profile.' } }));
});

test('header context updates and Home keyboard behavior survive inner route navigation', async ({ page }) => {
  await page.goto('/about/profile');
  await expect(page.getByRole('article', { name: 'Brief Profile text' })).toContainText('Synthetic optimization profile.');
  const portrait = page.getByRole('img', { name: 'Pres. Carlos P. Garcia', exact: true });
  await expect(portrait).toBeVisible();
  await expect.poll(() => portrait.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'EN', exact: true }).click();
  await expect(page.getByRole('button', { name: 'CEB', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Bahin', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'CEB', exact: true }).click();
  await expect(page.getByRole('button', { name: 'About', exact: true })).toBeVisible();
  const home = page.getByRole('link', { name: 'GOVPH', exact: true });
  await home.focus();
  await home.press('Enter');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('#home h1')).toBeVisible();
  await page.evaluate(() => window.scrollTo({ top: 400, behavior: 'instant' }));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
  await home.focus();
  await home.press('Enter');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(page).toHaveURL(/\/$/);
});

test('mobile menu closes on pathname changes and browser back, and can reopen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/api/about/history', route => route.fulfill({ json: { title: 'Brief History', content: 'Synthetic optimization history.' } }));
  await page.goto('/about/profile');
  await expect(page.getByRole('article', { name: 'Brief Profile text' })).toBeVisible();
  const toggle = page.getByRole('button', { name: 'Open navigation', exact: true });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  const menu = page.locator('#mobile-navigation');
  await menu.getByRole('button', { name: 'About', exact: true }).click();
  await menu.locator('a[href="/about/history"]').click();
  await expect(page.locator('#main-content main')).toContainText('Synthetic optimization history.');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page.goBack();
  await expect(page.getByRole('article', { name: 'Brief Profile text' })).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(menu).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await menu.getByRole('button', { name: 'Close navigation', exact: true }).click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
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

for (const reducedMotion of ['no-preference', 'reduce'] as const) test(`public animations finish and keyboard routes remain usable with ${reducedMotion}`, async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.emulateMedia({ reducedMotion });
  await page.goto('/');
  const hero = page.locator('#home h1');
  expect(await hero.evaluate(element => getComputedStyle(element.parentElement!).opacity)).toBe('1');
  expect(await hero.evaluate(element => getComputedStyle(element.parentElement!).transform)).toBe('none');
  const story = page.locator('#about h2');
  await story.scrollIntoViewIfNeeded();
  await expect.poll(() => story.evaluate(element => getComputedStyle(element.parentElement!.parentElement!).opacity)).toBe('1');
  await expect.poll(() => story.evaluate(element => getComputedStyle(element.parentElement!.parentElement!).transform)).toBe('none');
  // Search dismissal must preserve focus and the following public navigation.
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Site search' }).getByRole('searchbox')).toBeFocused();
  await page.keyboard.press('Escape');
  const profile = page.locator('a[href="/about/profile"]').filter({ visible: true }).first();
  await profile.focus();
  await profile.press('Enter');
  const article = page.getByRole('article', { name: 'Brief Profile text' });
  await expect(article).toContainText('Synthetic optimization profile.');
  await expect.poll(() => article.evaluate(element => getComputedStyle(element.closest('main')!.querySelector(':scope > div > div')!).opacity)).toBe('1');
  await expect.poll(() => article.evaluate(element => getComputedStyle(element.closest('main')!.querySelector(':scope > div > div')!).transform)).toBe('none');
  expect(errors).toEqual([]);
});

test('a failed public route loader preserves retry and the initial public shell', async ({ page }) => {
  let reads = 0;
  let release!: () => void;
  const firstResponse = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/about/profile', async route => {
    const attempt = ++reads;
    if (attempt === 1) await firstResponse;
    await route.fulfill(attempt === 1 ? { status: 503, json: {} } : { json: { content: 'Fresh retry profile.' } });
  });
  await page.goto('/about/profile', { waitUntil: 'domcontentloaded' });
  try {
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: 'Loading content' })).toBeVisible();
  } finally { release(); }
  await expect(page.getByRole('heading', { name: 'Error Loading Content' })).toBeVisible();
  await page.getByRole('button', { name: 'Retry loading content' }).click();
  await expect(page.getByRole('article', { name: 'Brief Profile text' })).toContainText('Fresh retry profile.');
  expect(reads).toBe(2);
});

test('superseding a pending public loader aborts it and leaves no stale content', async ({ page }) => {
  const failures: string[] = [];
  page.on('requestfailed', request => { if (request.url().includes('/api/about/profile')) failures.push(request.failure()!.errorText); });
  await page.route('**/api/about/profile', async route => {
    await new Promise(resolve => setTimeout(resolve, 1000));
    await route.fulfill({ json: { content: 'Abandoned profile content.' } });
  });
  await page.route('**/api/about/history', route => route.fulfill({ json: { content: 'Current history content.' } }));
  await page.goto('/');
  await page.getByRole('button', { name: /about/i }).first().hover();
  await page.locator('a[href="/about/profile"]').filter({ visible: true }).first().click();
  await expect(page.getByRole('status').filter({ hasText: 'Loading page' })).toBeAttached();
  await page.waitForTimeout(150);
  await page.getByRole('button', { name: /about/i }).first().hover();
  await page.locator('a[href="/about/history"]').filter({ visible: true }).first().click();
  await expect(page.getByText('Current history content.', { exact: true })).toBeVisible();
  await page.waitForTimeout(1100);
  expect(failures).toContain('net::ERR_ABORTED');
  await expect(page.getByText('Abandoned profile content.', { exact: true })).toHaveCount(0);
});

for (const reducedMotion of ['no-preference', 'reduce'] as const) test(`legislative layout transitions and subsequent public navigation remain usable with ${reducedMotion}`, async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.emulateMedia({ reducedMotion });
  await page.route('**/api/legislative/ordinances', route => route.fulfill({ json: [
    { id: 'budget', title: 'Budget ordinance', year: '2026', file_url: '/api/media/budget/download' },
    { id: 'health', title: 'Health ordinance', year: '2026', file_url: '/api/media/health/download' },
  ] }));
  await page.route('**/api/legislative/resolutions', route => route.fulfill({ json: [
    { no: '1', title: 'Budget resolution', date: '2026-01-01', file_url: '/api/media/resolution/download' },
  ] }));
  await page.goto('/legislative/ordinances');
  await expect(page.getByRole('heading', { name: 'Health ordinance' })).toBeVisible();
  await page.getByPlaceholder('Search by title...').fill('Budget');
  await expect(page.getByRole('heading', { name: 'Health ordinance' })).toHaveCount(0);
  const budget = page.getByRole('heading', { name: 'Budget ordinance' });
  await expect.poll(() => budget.evaluate(element => getComputedStyle(element.closest('.pro-card')!).transform)).toBe('none');
  await page.getByPlaceholder('Search by title...').fill('');
  await expect(page.getByRole('heading', { name: 'Health ordinance' })).toBeVisible();
  await page.goto('/legislative/resolutions');
  await page.getByPlaceholder(/search/i).fill('Budget');
  await expect(page.getByText('Budget resolution').first()).toBeVisible();
  await page.getByRole('button', { name: /about/i }).first().hover();
  const profile = page.locator('a[href="/about/profile"]').filter({ visible: true }).first();
  await profile.focus();
  await profile.press('Enter');
  await expect(page.getByRole('article', { name: 'Brief Profile text' })).toContainText('Synthetic optimization profile.');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Site search' }).getByRole('searchbox')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Site search' })).toHaveCount(0);
  expect(errors).toEqual([]);
});
