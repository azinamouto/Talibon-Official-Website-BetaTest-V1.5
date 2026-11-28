import { expect, test } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const baseline = process.env.TALWEB_NEWS_BASELINE === '1';
const artifacts = resolve('node_modules/.cache/news-section');
const fixture = (index: number) => ({ id: `official-${index}`, slug: `official-${index}`, title: index === 1 ? 'A very long official municipal announcement headline '.repeat(5) : `Official announcement ${index}`, summary: 'Community news and official municipal information. '.repeat(index === 1 ? 10 : 1), content: '', category: index === 2 ? '' : 'Advisory', author: index === 0 ? 'Named reporter' : null, date: `2026-09-0${index + 1}`, image_url: index === 1 ? '/test-news-broken.jpg' : index === 2 ? null : '/test-news-image.svg' });
// Each state gets an independent page and the normal timeout; five reloads and
// screenshots in one test exhausted the shared timeout on slower runners.
for (const width of [360, 768, 1280, 1920]) for (const size of [0, 1, 2, 3, 6]) test(`news states, cards and keyboard at ${width}px with ${size} articles`, async ({ page, context }) => {
  await page.setViewportSize({ width, height: 1000 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await context.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort());
  await context.route('**/api/**', route => route.fulfill({ json: [] }));
  await context.route('**/test-news-image.svg', route => route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#b7e7fc"/></svg>' }));
  await context.route('**/test-news-broken.jpg', route => route.fulfill({ status: 404, body: '' }));
  const count = size;
  await context.route('**/api/news?**', route => {
    expect(new URL(route.request().url()).searchParams.get('limit')).toBe('3');
    return route.fulfill({ json: { data: Array.from({ length: count }, (_, i) => fixture(i)), pagination: { page: 1, limit: 3, total: count, totalPages: 1 } } });
  });
  await page.goto('/test/fixtures/retained-components/index.html');
  await page.addStyleTag({ content: 'html{scroll-behavior:auto!important} header{opacity:0!important} [style*="opacity"]{opacity:1!important} [style*="transform"]{transform:none!important}' });
  const section = page.locator('#news-today');
  await section.scrollIntoViewIfNeeded();
  mkdirSync(artifacts, { recursive: true });
  if (baseline) { await section.screenshot({ path: resolve(artifacts, `before-${width}.png`) }); return; }
    await expect(section.getByRole('heading', { level: 2 })).toHaveText('News and announcements');
    await expect(section.locator('h2')).toHaveCSS('font-size', '20px');
    const cards = section.locator('[data-news-card]');
    await expect(cards).toHaveCount(size);
    const viewAll = section.getByRole('link', { name: 'View all news' });
    await expect(viewAll).toHaveAttribute('href', '/news');
    if (!size) await expect(section.getByText('No news yet. Check back soon.')).toBeVisible();
    else {
      const date = section.locator('time').first();
      await expect(date).toContainText('2026');
      await expect(date).toHaveCSS('font-size', '14px');
      await expect(section.getByText('Named reporter')).toHaveCSS('color', 'rgb(51, 65, 85)');
      await expect(section.getByText('Named reporter')).toHaveCSS('font-size', '14px');
      const rowBox = await date.locator('..').boundingBox(), dateBox = await date.boundingBox();
      expect(Math.abs(rowBox!.x + rowBox!.width - dateBox!.x - dateBox!.width)).toBeLessThan(1);
      await expect(cards.first()).toHaveCSS('box-shadow', 'rgba(15, 23, 42, 0.15) 0px 1px 3px 0px');
      await expect(cards.first()).toHaveAccessibleName(/Official announcement|A very long/);
      if (size >= 2) await expect(section.locator('img[src$="test-news-broken.jpg"]')).toHaveCount(0);
      const boxes = await cards.evaluateAll(nodes => nodes.map(el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }));
      await expect(cards.first()).toHaveAttribute('data-news-featured', 'true');
      await expect(cards.first().getByText('Latest', { exact: true })).toBeVisible();
      if (size > 1) {
        expect(boxes[1].y).toBeGreaterThanOrEqual(boxes[0].y + boxes[0].height);
        if (width >= 640) expect(boxes[0].width).toBeGreaterThan(boxes[1].width);
      }
      if (size >= 3) {
        const columns = width < 640 ? 1 : width < 1024 ? 2 : 3;
        const row = boxes.slice(1, 1 + columns);
        row.forEach(box => expect(Math.abs(box.height - row[0].height)).toBeLessThan(1));
        if (width >= 640) expect(boxes[1].y).toBe(boxes[2].y);
      }
      if (width >= 640) {
        const image = await cards.first().locator('[class*="imageFrame_"]').boundingBox();
        const body = await cards.first().locator('[class*="body_"]').boundingBox();
        expect(image!.x + image!.width).toBeLessThanOrEqual(body!.x + 1);
        expect(Math.abs(image!.y - body!.y)).toBeLessThan(1);
      }
    }
    await viewAll.focus();
    await expect(viewAll).toHaveCSS('outline-width', '2px');
    for (const card of await cards.all()) {
      await page.keyboard.press('Tab');
      await expect(card).toBeFocused();
      await expect(card).toHaveCSS('outline-width', '2px');
    }
    await page.locator('body').click({ position: { x: 1, y: 1 } });
    await section.screenshot({ path: resolve(artifacts, `after-${width}-${size}-articles.png`) });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
