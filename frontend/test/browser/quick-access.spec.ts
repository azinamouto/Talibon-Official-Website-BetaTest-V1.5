import { expect, test } from '@playwright/test';

for (const width of [360, 768, 1280, 1920]) {
  test(`tourism previews and manual carousel navigation at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const carousel = page.getByRole('region',{name:'Tourist spots',exact:true}).locator('[aria-roledescription="carousel"]').first();
    await carousel.getByRole('button',{name:'Next spot'}).click();
    await expect(carousel.locator('h3')).toHaveText('Holy Trinity');
    await carousel.focus(); await page.keyboard.press('ArrowLeft');
    await expect(carousel.locator('h3')).toHaveText('Danajon Bank');
    await expect(carousel.locator('[data-offset="-1"],[data-offset="1"]')).toHaveCount(2);
    await expect(carousel.getByRole('link',{name:'Explore destination'})).toHaveAttribute('href','/tourism/spots');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
