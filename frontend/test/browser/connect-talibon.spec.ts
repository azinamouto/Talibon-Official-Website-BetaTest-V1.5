import { expect, test } from '@playwright/test';

for (const width of [1440, 768, 375]) {
  test(`map, weather units and official updates at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const map = page.locator('#location iframe');
    await expect(map).toHaveAttribute('src', /www\.google\.com\/maps.*output=embed/);
    await expect(page.locator('#location figcaption')).toContainText('Municipal Hall, Poblacion');
    const fahrenheit = page.getByRole('button', { name:'°F', exact:true });
    await fahrenheit.click();
    await expect(fahrenheit).toHaveAttribute('aria-pressed','true');
    await expect(page.getByRole('button',{name:'°C',exact:true})).toHaveAttribute('aria-pressed','false');
    const updates = page.locator('#social-updates');
    await expect(updates.locator('iframe')).toHaveAttribute('src',/facebook\.com\/plugins\/page\.php/);
    for (const link of await updates.getByRole('link').all()) {
      await expect(link).toHaveAttribute('href','https://www.facebook.com/TalibonOfficialPage');
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
