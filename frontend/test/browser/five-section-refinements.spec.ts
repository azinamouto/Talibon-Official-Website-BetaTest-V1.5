import { expect, test } from '@playwright/test';

for (const width of [375, 768, 1280, 1440]) {
  test(`public homepage order, bands and header at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const sections = page.locator('#about').locator('..').locator(':scope > section');
    expect(await sections.evaluateAll(items => items.map(el => el.id))).toEqual(['about','popular-services','glance','weather','leadership','transparency','investment','tourism','social-updates']);
    expect(await sections.evaluateAll(items => items.map(el => getComputedStyle(el).backgroundColor))).toEqual(['rgb(255, 255, 255)','rgb(238, 243, 252)','rgb(248, 249, 250)','rgb(248, 249, 250)','rgb(255, 255, 255)','rgb(238, 243, 252)','rgb(0, 50, 160)','rgb(255, 255, 255)','rgb(238, 243, 252)']);
    await expect(page.locator('#home h1')).toBeVisible();
    await expect(page.locator('#home a')).toHaveCount(0);
    await expect(page.locator('header a[href="/login"]')).toHaveCount(0);
    await expect(page.locator('footer').getByRole('link', { name: 'Admin Login' })).toHaveAttribute('href','/login');
    await expect(page.locator('footer a[href="mailto:official@talibon.gov.ph"]')).toBeVisible();
    await expect(page.locator('#glance')).toContainText('71,450');
    await expect(page.locator('#about blockquote span').last()).toContainText('every Talibongnon.');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
