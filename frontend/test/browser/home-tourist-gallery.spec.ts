import { expect, test } from '@playwright/test';

const fixture = '/test/fixtures/home-tourist-gallery/index.html';
for (const width of [360, 759, 760, 1280, 1920]) test(`expanding tourist gallery layout, images and keyboard at ${width}px`, async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.setViewportSize({ width, height: 1100 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(fixture);
  const section = page.locator('#tourism');
  const gallery = section.locator('ul');
  const panels = gallery.locator(':scope > li');
  await expect(section.getByRole('heading', { level: 2 })).toHaveText('Tourist spots');
  await expect(section.getByText('The biodiversity and heritage of northern Bohol.')).toBeVisible();
  await expect(section.getByRole('link', { name: 'View all spots' })).toHaveAttribute('href', '/tourism/spots');
  await expect(gallery).toHaveCSS('flex-direction', width < 760 ? 'column' : 'row');
  await expect(panels).toHaveCount(2);
  for (const image of await gallery.getByRole('img').all()) {
    await expect(image).toHaveAttribute('alt', /.+/);
    await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  }
  if (width < 760) {
    await expect(panels.first()).toHaveCSS('height', '270px');
    await expect(panels.last()).toHaveCSS('height', '64px');
  } else {
    expect((await panels.first().boundingBox())!.width / (await panels.last().boundingBox())!.width).toBeCloseTo(5, 1);
  }
  await expect(section.getByRole('button', { name: 'Play slideshow', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(section.getByRole('button', { name: 'Next spot' })).toHaveCSS('border-radius', '50%');
  await expect(section.getByRole('button', { name: 'Next spot' })).toHaveCSS('width', '40px');
  const first = section.getByRole('button', { name: 'Show Danajon Bank', exact: true });
  const second = section.getByRole('button', { name: 'Show Holy Trinity', exact: true });
  await first.focus();
  await first.press('ArrowRight');
  await expect(second).toBeFocused();
  await expect(second).toHaveAttribute('aria-expanded', 'true');
  await expect(section.getByRole('heading', { level: 3 })).toHaveText('Holy Trinity');
  await expect(section.getByRole('link', { name: 'Explore destination' })).toHaveCount(1);
  await expect(section.locator('a[tabindex="-1"]')).toHaveCount(1);
  await second.press('ArrowRight');
  await expect(first).toBeFocused();
  await expect(first).toHaveAttribute('aria-expanded', 'true');
  await section.getByRole('button', { name: 'Next spot' }).click();
  await expect(section.getByRole('status')).toHaveText('02 / 02');
  await section.getByRole('button', { name: 'Previous spot' }).click();
  await expect(section.getByRole('status')).toHaveText('01 / 02');
  const waveFill = await section.locator('svg path').last().evaluate(el => getComputedStyle(el).fill);
  expect(waveFill).toBe(await page.locator('#social-updates').evaluate(el => getComputedStyle(el).backgroundColor));
  expect(await section.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if ([360, 1280].includes(width)) await section.screenshot({ path: `test-results/tourist-gallery-${width}.png` });
  expect(errors).toEqual([]);
});

test('gallery supports eight entries without adding destination records', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(fixture + '?count=8');
  const panels = page.locator('#tourism ul > li');
  await expect(panels).toHaveCount(8);
  await panels.last().getByRole('button').click();
  await expect(panels.last().getByRole('button')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('status')).toHaveText('08 / 08');
  await page.getByRole('button', { name: 'Next spot' }).click();
  await expect(page.getByRole('status')).toHaveText('01 / 08');
});

test('autoplay, hover/focus pause, manual pause, mouse parallax and reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1100 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install();
  await page.goto(fixture);
  const section = page.locator('#tourism');
  const region = section.getByRole('region', { name: 'Tourist spot gallery' });
  const gallery = section.locator('ul');
  const first = section.getByRole('button', { name: 'Show Danajon Bank', exact: true });
  const second = section.getByRole('button', { name: 'Show Holy Trinity', exact: true });
  await expect(gallery).toHaveAttribute('data-entered', 'true');
  await page.clock.runFor(1200);
  await expect(region).toHaveAttribute('data-running', 'true');
  await page.clock.runFor(6100);
  await expect(second).toHaveAttribute('aria-expanded', 'true');
  await page.clock.runFor(1000);
  const movingPanel = gallery.locator('li[data-active="true"]');
  const movingLayer = movingPanel.locator('[class*="imageLayer"]');
  const movingBox = (await movingPanel.boundingBox())!;
  const mouse = { clientX: movingBox.x + movingBox.width * .75, clientY: movingBox.y + movingBox.height * .25 };
  await gallery.dispatchEvent('pointermove', { ...mouse, pointerType: 'touch' });
  expect(await movingLayer.evaluate(el => el.style.getPropertyValue('--pan-x'))).toBe('');
  await gallery.dispatchEvent('pointermove', { ...mouse, pointerType: 'mouse' });
  expect(await movingLayer.evaluate(el => parseFloat(el.style.getPropertyValue('--pan-x')))).toBeCloseTo(-4.5, 1);
  expect(await movingLayer.evaluate(el => parseFloat(el.style.getPropertyValue('--pan-y')))).toBeCloseTo(3.5, 1);
  await gallery.hover();
  await expect(region).toHaveAttribute('data-running', 'false');
  await page.clock.runFor(7000);
  await expect(second).toHaveAttribute('aria-expanded', 'true');
  await page.mouse.move(2, 2);
  await first.focus();
  await expect(region).toHaveAttribute('data-running', 'false');
  await page.clock.runFor(7000);
  await expect(first).toHaveAttribute('aria-expanded', 'true');
  await first.evaluate(el => (el as HTMLElement).blur());
  await section.getByRole('button', { name: 'Pause slideshow', exact: true }).click();
  await expect(region).toHaveAttribute('data-running', 'false');
  await page.clock.runFor(7000);
  await expect(first).toHaveAttribute('aria-expanded', 'true');
  await section.getByRole('button', { name: 'Play slideshow', exact: true }).click();
  await expect(region).toHaveAttribute('data-running', 'true');
  await page.clock.runFor(6100);
  await expect(second).toHaveAttribute('aria-expanded', 'true');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(section.getByRole('button', { name: 'Play slideshow', exact: true })).toBeVisible();
  expect(await section.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  const active = gallery.locator('li[data-active="true"]');
  const layer = active.locator('[class*="imageLayer"]');
  const box = (await active.boundingBox())!;
  const pointer = { clientX: box.x + box.width * .75, clientY: box.y + box.height * .25 };
  await gallery.dispatchEvent('pointermove', { ...pointer, pointerType: 'mouse' });
  expect(await layer.evaluate(el => el.style.getPropertyValue('--pan-x'))).toBe('');
});

test('manual pause preserves elapsed slideshow progress', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1100 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install();
  await page.goto(fixture);
  const region = page.getByRole('region', { name: 'Tourist spot gallery' });
  await expect(region).toHaveAttribute('data-running', 'true');
  await page.clock.runFor(4000);
  await page.getByRole('button', { name: 'Pause slideshow', exact: true }).click();
  await page.clock.runFor(10000);
  await expect(page.getByRole('status')).toHaveText('01 / 02');
  await page.getByRole('button', { name: 'Play slideshow', exact: true }).click();
  await page.clock.runFor(2500);
  await expect(page.getByRole('status')).toHaveText('02 / 02');
});

for (const width of [360, 1280]) test(`caption contrast over both real demo photos at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 1100 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(fixture);
  const section = page.locator('#tourism');
  for (const title of ['Danajon Bank', 'Holy Trinity']) {
    await section.getByRole('button', { name: `Show ${title}`, exact: true }).click();
    const boxes = await section.evaluate(el => {
      const origin = el.getBoundingClientRect();
      const nodes = [
        ...el.querySelectorAll('li[data-active="true"] [class*="caption"] h3, li[data-active="true"] [class*="caption"] p'),
        ...el.querySelectorAll('li[data-active="false"] [class*="verticalTitle"]'),
      ];
      return nodes.flatMap(node => {
        const range = document.createRange(); range.selectNodeContents(node);
        const minimum = node.tagName === 'H3' ? 3 : 4.5;
        return Array.from(range.getClientRects()).map(rect => ({ x: rect.x - origin.x, y: rect.y - origin.y,
          width: rect.width, height: rect.height, alpha: node.tagName === 'P' ? .9 : 1, minimum }));
      });
    });
    await section.screenshot({ path: `test-results/gallery-demo-${title.toLowerCase().replaceAll(' ', '-')}-${width}.png` });
    const background = await section.screenshot({ style: '#tourism [data-active="true"] [class*="caption"] :is(h3,p), #tourism [class*="verticalTitle"] { color: transparent !important; }' });
    const ratios = await page.evaluate(async ({ encoded, boxes }) => {
      const image = new Image(); image.src = `data:image/png;base64,${encoded}`; await image.decode();
      const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
      const ctx = canvas.getContext('2d')!; ctx.drawImage(image, 0, 0);
      const pixels = ctx.getImageData(0, 0, image.width, image.height).data;
      const light = (rgb: number[]) => rgb.map(value => {
        const v = value / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
      }).reduce((sum, value, index) => sum + value * [.2126, .7152, .0722][index], 0);
      return boxes.map(box => {
        let ratio = Infinity;
        for (let y = Math.max(0, Math.floor(box.y)); y < Math.min(image.height, box.y + box.height); y += 2) {
          for (let x = Math.max(0, Math.floor(box.x)); x < Math.min(image.width, box.x + box.width); x += 2) {
            const offset = (y * image.width + x) * 4;
            const bg = Array.from(pixels.slice(offset, offset + 3));
            const fg = bg.map(value => 255 * box.alpha + value * (1 - box.alpha));
            ratio = Math.min(ratio, (light(fg) + .05) / (light(bg) + .05));
          }
        }
        return { ratio, minimum: box.minimum };
      });
    }, { encoded: background.toString('base64'), boxes });
    expect(ratios.length).toBeGreaterThan(0);
    for (const result of ratios) expect(result.ratio).toBeGreaterThanOrEqual(result.minimum);
  }
});
