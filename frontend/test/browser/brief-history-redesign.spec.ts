import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const history = JSON.parse(readFileSync(resolve('test/fixtures/about-history.json'), 'utf8'));
async function mockData(context: import('@playwright/test').BrowserContext) {
  await context.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.fulfill({ json: [] }));
  await context.route('**/api/**', route => route.fulfill({ json: new URL(route.request().url()).pathname.endsWith('/about/history') ? history : [] }));
}
for (const width of [375, 768, 1280, 1920]) test(`Brief history content and sticky timeline at ${width}px`, async ({ page, context }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width, height: 1000 });
  await page.clock.setFixedTime(new Date('2026-11-30T12:00:00Z'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mockData(context);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('/about/history');
  const main = page.getByRole('main');
  await expect(main.getByRole('heading', { level: 1, name: 'Brief history', exact: true })).toBeVisible();
  await expect(main.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(main.getByRole('heading', { level: 2 })).toHaveCount(4);
  await expect(main).not.toContainText('Talibon, officially the Municipality');
  await expect(main).not.toContainText('BRIEF HISTORY OF TALIBON');
  await expect(main.getByText('By Yvux A. Apawan', { exact: true })).toBeVisible();
  await expect(main.locator('[data-history-count]')).toHaveText('293');
  const about = page.getByRole('navigation', { name: 'About Talibon', exact: true });
  await expect(about.getByRole('link')).toHaveCount(10);
  await expect(about.locator('[aria-current="page"]')).toHaveText('Brief history');
  const years = page.getByRole('navigation', { name: 'Jump to a year' });
  expect(await years.getByRole('link').allTextContents()).toEqual(history.timeline.map(event => event.year));
  const rows = main.locator('[data-milestone]');
  await expect(rows).toHaveCount(history.timeline.length);
  expect(await rows.locator('p').allTextContents()).toEqual(history.timeline.map(event => event.description));
  await expect(rows.first().getByRole('heading')).toHaveAccessibleName('1733: Founding');
  await expect(rows.first().getByRole('heading')).toHaveCSS('font-size', '21px');
  await expect(main.locator('#history-timeline-heading')).toHaveCSS('font-weight', '700');
  expect(await main.locator('#history-timeline-heading').evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(28);
  const finalChip = years.getByRole('link').last();
  await finalChip.focus();
  await page.keyboard.press('Enter');
  await expect(finalChip).toHaveAttribute('aria-current', 'true');
  await expect(years.locator('[aria-current="true"]')).toHaveCount(1);
  await expect(page).toHaveURL(/#history-milestone-7$/);
  await expect(rows.last()).toBeFocused();
  await expect(rows.last()).toHaveAttribute('data-reached', 'true');
  await expect(async () => {
    const headerBottom = await page.locator('header').first().evaluate(el => el.getBoundingClientRect().bottom);
    const navBounds = await about.boundingBox();
    const chipsBounds = await years.boundingBox();
    const targetBounds = await rows.last().boundingBox();
    expect(Math.abs(navBounds!.y - headerBottom)).toBeLessThan(2);
    expect(chipsBounds!.y).toBeGreaterThanOrEqual(navBounds!.y + navBounds!.height);
    expect(targetBounds!.y).toBeGreaterThanOrEqual(chipsBounds!.y + chipsBounds!.height);
  }).toPass();
  if (width < 760) {
    const headingBounds = await rows.last().locator('h3').boundingBox();
    const proseBounds = await rows.last().locator('p').boundingBox();
    expect(proseBounds!.y).toBeGreaterThan(headingBounds!.y + headingBounds!.height);
  }
  await expect(main.locator('[data-visible="false"]')).toHaveCount(0);
  await expect(rows.first().locator('h3')).toHaveCSS('transition-duration', '0s');
  const explore = main.getByRole('link', { name: 'Brief profile Where Talibon is' });
  await explore.hover();
  await expect(explore).toHaveCSS('background-color', 'rgb(0, 50, 160)');
  await expect(explore).toHaveCSS('color', 'rgb(255, 255, 255)');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.mouse.move(0, 0);
  await page.evaluate(() => { (document.activeElement as HTMLElement)?.blur(); scrollTo(0, 0); });
  await page.screenshot({ path: `test-results/brief-history-${width}.png`, fullPage: true });
  expect(errors).toEqual([]);
});

test('timeline progress follows scroll and reduced motion finishes all entrances', async ({ page, context }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await mockData(context);
  await page.goto('/about/history');
  const main = page.getByRole('main');
  const count = main.locator('[data-history-count]');
  await expect(count).toHaveText(String(new Date().getFullYear() - 1733));
  const list = main.locator('ol');
  await main.locator('#history-milestone-4').scrollIntoViewIfNeeded();
  await expect(async () => {
    const actual = await list.evaluate(el => Number((el as HTMLElement).style.getPropertyValue('--timeline-progress')));
    const expected = await list.evaluate(el => { const r = el.getBoundingClientRect(); return Math.max(0, Math.min(1, (innerHeight * .55 - r.top) / r.height)); });
    expect(Math.abs(actual - expected)).toBeLessThan(.001);
    expect(actual).toBeGreaterThan(0);
  }).toPass();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(main.locator('[data-visible="false"]')).toHaveCount(0);
  await expect(main.getByRole('heading', { level: 1 })).toHaveCSS('animation-name', 'none');
  await main.locator('#history-facts-heading').scrollIntoViewIfNeeded();
  await expect(count).toHaveText(String(new Date().getFullYear() - 1733));
});
