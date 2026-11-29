import { test, expect } from '@playwright/test';
import { publishedBudgetFixture as fixture } from '../fixtures/budget/publishedBudget';

test.beforeEach(async ({context,page})=>{
  await context.route('**/api/**',r=>r.fulfill({json:{data:[],success:true}}));
  await page.emulateMedia({reducedMotion:'reduce'});
});
for (const published of [false,true]) {
  for (const width of [320,560,768,899,1280,1920]) {
    test(`budget ${published?'published':'pending'} at ${width}px`, async ({page})=>{
      const errors:string[]=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',e=>{if(e.type()==='error')errors.push(e.text());});
      await page.route('**/api/transparency/budget',r=>r.fulfill({json:published?fixture:{documents:[]}}));
      await page.setViewportSize({width,height:1000});
      await page.goto('/transparency/budget',{waitUntil:'domcontentloaded'});
      await expect(page.getByRole('heading',{name:'Budget and finances',level:1})).toBeVisible();
      const root=page.locator('[data-budget-state]');
      await expect(root).toHaveAttribute('data-budget-state',published?'published':'to-be-posted');
      expect(await root.evaluate(el=>el.getBoundingClientRect().width)).toBe(width);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      const hero=root.locator('section').first();
      expect(await hero.evaluate(el=>parseFloat(getComputedStyle(el).paddingTop))).toBe(48);
      const breadcrumb=page.getByRole('navigation',{name:'Breadcrumb'});
      expect(await breadcrumb.evaluate(el=>el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(
        await page.locator('header').evaluateAll(els=>Math.max(...els.map(el=>el.getBoundingClientRect().bottom))));
      await expect(page.getByRole('link',{name:'View full disclosure policy'})).toHaveAttribute('href','/transparency/disclosure');
      await expect(page.getByRole('link',{name:'Browse public downloads'})).toHaveAttribute('href','/downloads');
      if(published) {
        await expect(page.getByRole('link',{name:/Download PDF:/})).toHaveCount(3);
        const social=page.getByRole('button',{name:'Social services: 34 percent, 119 million pesos'});
        await social.focus();
        await expect(social).toHaveAttribute('data-active','true');
        await expect(social).toHaveCSS('outline-color','rgb(0, 50, 160)');
        await expect(page.getByText('₱119M')).toBeVisible();
        const bar=page.getByRole('img',{name:'FY 2026: 350 million pesos'});
        await bar.focus();
        await expect(bar).toHaveCSS('outline-width','2px');
        await expect(root.getByRole('table')).toHaveCount(2);
      } else {
        await expect(root.getByRole('button',{name:/Download PDF:/})).toHaveCount(3);
        for(const button of await root.getByRole('button',{name:/Download PDF:/}).all())await expect(button).toBeDisabled();
        await expect(root.getByText(/₱/)).toHaveCount(0);
        await expect(root.getByRole('button',{name:/percent/})).toHaveCount(0);
        await expect(root.locator('[class*="ghostContent"]').first()).toHaveCSS('animation-name','none');
      }
      await page.evaluate(()=>window.scrollTo(0,0));
      await page.screenshot({path:`node_modules/.cache/budget-review/${published?'published':'pending'}-${width}.png`,fullPage:true});
      expect(errors).toEqual([]);
    });
  }
}
test('incomplete published data stays pending and motion finishes once',async({page})=>{
  await page.route('**/api/transparency/budget',r=>r.fulfill({json:{...fixture,budgetByYear:[]}}));
  await page.goto('/transparency/budget',{waitUntil:'domcontentloaded'});
  await expect(page.locator('[data-budget-state]')).toHaveAttribute('data-budget-state','to-be-posted');
  await expect(page.locator('[data-budget-state]').getByText(/₱/)).toHaveCount(0);
  await page.unroute('**/api/transparency/budget');
  await page.route('**/api/transparency/budget',r=>r.fulfill({json:fixture}));
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.reload({waitUntil:'domcontentloaded'});
  const stats=page.getByRole('region',{name:'Budget at a glance'});
  await stats.scrollIntoViewIfNeeded();
  await expect(stats.locator('[class*="statValue"]').first()).toHaveText('₱350M',{timeout:5000});
  await page.getByRole('region',{name:'Budget charts'}).scrollIntoViewIfNeeded();
  const segment=page.getByRole('img',{name:'Social services: 34 percent, 119 million pesos'});
  await expect(segment).not.toHaveAttribute('stroke-dasharray',/^0 /);
  await expect(segment).toHaveCSS('transition-duration','1s, 0.18s');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(segment).toHaveCSS('transition-duration','0s');
});
