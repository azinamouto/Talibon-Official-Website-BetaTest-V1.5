import { expect, test } from '@playwright/test';

for (const width of [360, 768, 1280, 1920]) {
  test(`tourism previews and expanding gallery navigation at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const carousel = page.getByRole('region',{name:'Tourist spot gallery',exact:true});
    await carousel.getByRole('button',{name:'Next spot'}).click();
    await expect(carousel.getByRole('heading', { level: 3 })).toHaveText('Holy Trinity');
    await carousel.getByRole('button', { name: 'Show Holy Trinity', exact: true }).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(carousel.getByRole('heading', { level: 3 })).toHaveText('Danajon Bank');
    await expect(carousel.getByRole('button', { expanded: false })).toHaveCount(1);
    await expect(carousel.getByRole('link',{name:'Explore destination'})).toHaveAttribute('href','/tourism/spots');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
