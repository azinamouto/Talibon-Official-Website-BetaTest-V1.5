import { expect, test } from '@playwright/test';

for (const width of [1440, 768, 375]) {
  test(`emergency contacts above navigation at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const bar = page.locator('header #emergency');
    const links = bar.getByRole('link');
    await expect(links).toHaveCount(6);
    const numbers = ['09274008033','09162840885','09360620305','0906188086','09263833744','09068195569'];
    for (const [index, number] of numbers.entries()) {
      await expect(links.nth(index)).toHaveAttribute('href','tel:' + number);
      await expect(links.nth(index)).toHaveAccessibleName(/^Call /);
    }
    expect((await bar.boundingBox())!.y).toBe(0);
    expect((await page.getByRole('link',{name:'GOVPH',exact:true}).first().boundingBox())!.y).toBeGreaterThanOrEqual((await bar.boundingBox())!.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
