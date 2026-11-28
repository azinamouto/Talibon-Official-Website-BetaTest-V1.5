import { expect, test } from '@playwright/test';

for (const width of [360, 768, 1280, 1920]) {
  test(`static e-services teaser at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const teaser = page.locator('#popular-services');
    await expect(teaser.getByRole('heading',{level:2})).toHaveText('E-services');
    await expect(teaser.getByText('Coming soon')).toBeVisible();
    await expect(teaser.locator('h3')).toHaveText(['Online permits','Online payments','Document requests']);
    await expect(teaser.locator('button,a,input,form')).toHaveCount(0);
    expect(await teaser.locator('ul').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(width < 760 ? 1 : 3);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
