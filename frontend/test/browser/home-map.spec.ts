import { test, expect } from '@playwright/test';

for (const width of [375, 1280]) test(`homepage map supports zoom, drag and keyboard at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 850 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const tileRequests: string[] = [];
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.hostname === 'tile.openstreetmap.org') {
      tileRequests.push(url.pathname);
      return route.fulfill({ contentType: 'image/png', body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aP1sAAAAASUVORK5CYII=', 'base64') });
    }
    if (url.pathname.startsWith('/api/')) return route.fulfill({ json: [] });
    return url.hostname === '127.0.0.1' ? route.continue() : route.abort();
  });
  await page.goto('/');
  await expect(page.locator('#glance')).toHaveCSS('background-color', 'rgb(248, 249, 250)');
  await expect(page.locator('#weather')).toHaveCSS('background-color', 'rgb(248, 249, 250)');
  await expect(page.locator('#glance [class*="statCard"]')).toHaveCount(3);
  await expect(page.locator('#glance').getByRole('heading', { level: 2 })).toHaveText('Talibon in numbers');
  await expect(page.locator('#glance').getByRole('link')).toHaveCount(0);
  await expect(page.locator('#glance')).not.toContainText('1st Class');
  const map = page.getByRole('region', { name: 'Explore Talibon map' });
  await map.scrollIntoViewIfNeeded();
  await expect(map.getByText('Loading map...')).toHaveCount(0);
  await expect(map.getByRole('link', { name: 'OpenStreetMap' })).toBeVisible();
  if (width === 1280) {
    const clip = await page.evaluate(() => {
      const facts = document.getElementById('glance')!.getBoundingClientRect();
      const weather = document.getElementById('weather')!.getBoundingClientRect();
      return { x: 0, y: facts.top + window.scrollY, width: window.innerWidth, height: weather.bottom - facts.top };
    });
    await page.screenshot({ path: 'test-results/home-facts-weather.png', fullPage: true, clip,
      style: '.fixed, .fixed * { visibility: hidden !important; }' });
  }
  await map.getByRole('button', { name: 'Zoom in' }).click();
  await expect.poll(() => tileRequests.some(path => path.startsWith('/14/'))).toBe(true);
  await map.getByRole('button', { name: 'Zoom out' }).click();
  const canvas = map.locator('.leaflet-container');
  await canvas.focus();
  await canvas.press('ArrowRight');
  const pane = map.locator('.leaflet-map-pane');
  await expect.poll(() => pane.getAttribute('style')).not.toContain('translate3d(0px, 0px, 0px)');
  const beforeDrag = await pane.getAttribute('style');
  const box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 150);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 70, box.y + 180, { steps: 10 });
  await page.mouse.up();
  await expect.poll(() => pane.getAttribute('style')).not.toBe(beforeDrag);
  await expect(page.locator('#location').getByRole('link', { name: 'Open in Maps' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
