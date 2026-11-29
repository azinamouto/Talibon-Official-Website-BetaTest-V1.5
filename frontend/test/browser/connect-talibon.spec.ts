import { expect, test } from '@playwright/test';

for (const width of [1440, 768, 375]) {
  test(`interactive map, unavailable weather and official updates at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.hostname === 'tile.openstreetmap.org') return route.fulfill({
        contentType: 'image/png',
        body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aP1sAAAAASUVORK5CYII=', 'base64'),
      });
      if (url.pathname.startsWith('/api/')) return route.fulfill({ json: [] });
      return url.hostname === '127.0.0.1' ? route.continue() : route.abort();
    });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const map = page.getByRole('region', { name: 'Explore Talibon map' });
    await map.scrollIntoViewIfNeeded();
    await expect(map.getByText('Loading map...')).toHaveCount(0);
    await expect(map.getByRole('button', { name: 'Zoom in' })).toBeVisible();
    await expect(map.getByRole('button', { name: 'Zoom out' })).toBeVisible();
    await expect(map.getByRole('link', { name: 'OpenStreetMap' })).toBeVisible();
    await expect(page.locator('#location figcaption')).toContainText('Municipal Hall, Poblacion');
    await expect(page.locator('#location').getByRole('link', { name: 'Open in Maps' })).toHaveAttribute('href', /www\.google\.com\/maps\?q=/);
    const weather = page.getByRole('article', { name: 'Talibon weather' });
    await expect(weather).toContainText('Weather unavailable');
    await expect(weather.getByRole('list', { name: 'Hourly forecast unavailable' }).getByRole('listitem')).toHaveCount(4);
    await expect(weather).toContainText('humidity unavailable');
    await expect(weather).toContainText('wind unavailable');
    const updates = page.locator('#social-updates');
    await expect(updates.locator('iframe')).toHaveAttribute('src',/facebook\.com\/plugins\/page\.php/);
    for (const link of await updates.getByRole('link').all()) {
      await expect(link).toHaveAttribute('href','https://www.facebook.com/TalibonOfficialPage');
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
