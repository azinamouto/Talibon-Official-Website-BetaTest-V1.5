import { expect, test } from '@playwright/test';

const fixture = '/test/fixtures/home-eservices/index.html';
for (const width of [360, 768, 959, 960, 1280, 1920]) test(`E-services illustration, copy and fade clearance at ${width}px`, async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.setViewportSize({ width, height: 1200 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(fixture);
  const section = page.locator('#popular-services');
  const svg = section.locator('svg');
  const illustration = svg.locator('..');
  const panel = illustration.locator('..');
  const text = panel.locator(':scope > div').first();
  await expect(svg).toHaveAttribute('viewBox', '0 0 440 320');
  await expect(svg).toHaveAttribute('aria-hidden', 'true');
  await expect(svg).toHaveAttribute('focusable', 'false');
  await expect(svg).not.toHaveAttribute('xmlns');
  await expect(svg.locator('style, img')).toHaveCount(0);
  await expect(svg.locator(':scope > rect:not([x])')).toHaveCount(0);
  await expect(section.getByRole('heading', { level: 2 })).toHaveText('E-services');
  await expect(section.getByText('Coming soon', { exact: true })).toBeVisible();
  await expect(section.locator('h3')).toHaveText(['Online permits', 'Online payments', 'Document requests']);
  const paragraphs = text.locator('p');
  await expect(paragraphs.first()).toHaveCSS('font-size', '16px');
  await expect(paragraphs).toHaveText([
    'Apply, pay, and request documents online. Until launch, please visit the municipal hall for these services.',
    'Business and building permit applications.', 'Real property and business tax.', 'Certificates delivered without the queue.',
    'Follow our announcements to know when e-services go live.',
  ]);
  await expect(section.locator('a, button, input, form')).toHaveCount(0);
  await expect(section).toHaveCSS('background-color', 'rgb(238, 243, 252)');
  await expect(panel).toHaveCSS('background-color', 'rgb(0, 50, 160)');
  await expect(panel).toHaveCSS('border-top-width', '0px');
  await expect(panel).toHaveCSS('border-radius', '14px');
  expect(await panel.evaluate(el => getComputedStyle(el).maskImage)).toContain('110px');
  await expect(panel).toHaveCSS('padding-bottom', width < 760 ? '100px' : '112px');
  await expect(paragraphs.last()).toHaveCSS('color', 'rgb(255, 255, 255)');
  await expect(paragraphs.last()).toHaveCSS('opacity', '0.92');
  await expect(paragraphs.last()).toHaveCSS('font-weight', '500');
  const bounds = await panel.boundingBox();
  for (const content of [svg, paragraphs.last()]) {
    const box = (await content.boundingBox())!;
    expect(bounds!.y + bounds!.height - box.y - box.height).toBeGreaterThanOrEqual(110);
  }
  const artBox = (await illustration.boundingBox())!;
  const textBox = (await text.boundingBox())!;
  if (width < 960) {
    expect(artBox.width).toBeLessThanOrEqual(300);
    expect(artBox.y).toBeLessThan(textBox.y);
  } else {
    expect(artBox.width).toBe(360);
    expect(artBox.x).toBeGreaterThan(textBox.x);
  }
  await expect(svg.locator('[class*="esvc-prog"]')).toHaveCSS('transform', 'matrix(0.62, 0, 0, 1, 0, 0)');
  for (const dot of await svg.locator('[class*="esvc-tw"]').all()) await expect(dot).toHaveCSS('opacity', '0.7');
  expect(await svg.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  const item = section.locator('li').first();
  await expect(item).toHaveCSS('opacity', '0.72');
  await panel.hover();
  await expect(item).toHaveCSS('opacity', '1');
  await expect(item).toHaveCSS('transform', 'none');
  await expect(item).toHaveCSS('transition-duration', '0s');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if ([360, 1280].includes(width)) await section.screenshot({ path: `test-results/eservices-construction-${width}.png` });
  expect(errors).toEqual([]);
});

test('SVG animation timings, directions and reduced-motion changes match the supplied artwork', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(fixture);
  const svg = page.locator('#popular-services svg');
  const firstGear = svg.locator('[class*="esvc-g1"]');
  const secondGear = svg.locator('[class*="esvc-g2"]');
  await expect(firstGear).toHaveCSS('animation-duration', '10s');
  await expect(secondGear).toHaveCSS('animation-duration', '7.5s');
  await expect(secondGear).toHaveCSS('animation-direction', 'reverse');
  await expect(svg.locator('[class*="esvc-prog"]')).toHaveCSS('animation-duration', '4.5s');
  await expect(svg.locator('[class*="esvc-hat"]')).toHaveCSS('animation-duration', '2.6s');
  await expect(svg.locator('[class*="esvc-arm"]')).toHaveCSS('animation-duration', '1.1s');
  await expect(svg.locator('[class*="esvc-t2"]')).toHaveCSS('animation-delay', '0.8s');
  await expect(svg.locator('[class*="esvc-t3"]')).toHaveCSS('animation-delay', '1.5s');
  const animations = await svg.evaluate(el => el.getAnimations({ subtree: true }).map(animation => ({
    timing: animation.effect!.getTiming(), frames: (animation.effect as KeyframeEffect).getKeyframes(),
  })));
  expect(animations).toHaveLength(8);
  expect(animations.every(animation => animation.timing.iterations === Infinity)).toBe(true);
  const progress = animations.find(animation => animation.timing.duration === 4500)!;
  expect(progress.frames.map(frame => frame.offset)).toEqual([0, .85, 1]);
  const hat = animations.find(animation => animation.timing.duration === 2600)!;
  expect(hat.frames.map(frame => frame.transform)).toContain('translateY(-6px)');
  const arm = animations.find(animation => animation.timing.duration === 1100)!;
  expect(arm.frames.map(frame => frame.transform)).toEqual(['rotate(-7deg)', 'rotate(11deg)', 'rotate(-7deg)']);
  const before = await firstGear.evaluate(el => getComputedStyle(el).transform);
  await expect.poll(() => firstGear.evaluate(el => getComputedStyle(el).transform)).not.toBe(before);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(firstGear).toHaveCSS('animation-name', 'none');
  expect(await svg.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
});
