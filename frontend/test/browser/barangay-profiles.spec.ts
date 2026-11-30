import { test, expect } from '@playwright/test';
import { BARANGAY_REFERENCE } from '../../src/data/barangayDirectory';
const names=BARANGAY_REFERENCE.map(item=>item.name);
async function prepare(context: import('@playwright/test').BrowserContext) {
  await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.fulfill({json:[]}));
  await context.route('**/api/**',route=>{
    const path=new URL(route.request().url()).pathname;
    return route.fulfill({json:path.endsWith('/about/barangays')?names:path.endsWith('/public-content/barangays')?{data:[{id:'bagacay-published',name:'Bagacay',captain_name:'Published captain',office_hours:'Published office hours',contact_number:'Published contact'}],pagination:{page:1,limit:100,total:1,totalPages:1}}:[]});
  });
}
for(const width of [375,768,1280,1920]) test(`Barangay profiles filters, seals and panel at ${width}px`,async({page,context})=>{
  test.setTimeout(90000);await page.setViewportSize({width,height:1000});await page.emulateMedia({reducedMotion:'reduce'});await prepare(context);
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  await page.goto('/about/barangays');const main=page.getByRole('main');
  await expect(main.getByRole('heading',{name:'Barangay profiles',level:1,exact:true})).toBeVisible();await expect(main.getByRole('heading',{level:1})).toHaveCount(1);
  await expect(main.getByRole('img',{name:'17 mainland and 8 island barangays'})).toBeVisible();
  await expect(main.getByText('Showing 6 of 25 barangays')).toBeVisible();
  const cards=main.getByRole('button',{name:/^View profile of /});await expect(cards).toHaveCount(6);
  expect(await cards.locator('h3').allTextContents()).toEqual(names.slice(0,6));
  await expect(cards.first().locator('h3')).toHaveCSS('font-size','19px');
  await expect(cards.first().getByRole('img')).toHaveJSProperty('complete',true);
  expect(await cards.first().getByRole('img').evaluate((el:HTMLImageElement)=>el.naturalWidth)).toBeGreaterThan(0);
  const columns=await cards.first().evaluate(el=>getComputedStyle(el.parentElement!).gridTemplateColumns.split(' ').length);expect(columns).toBe(width<600?1:width<900?2:3);
  await page.getByRole('button',{name:'Show more',exact:true}).click();await expect(cards).toHaveCount(12);
  await page.getByRole('button',{name:'Island 8',exact:true}).click();await expect(cards).toHaveCount(6);
  const search=main.getByRole('searchbox');await search.fill('CAL');await expect(cards).toHaveCount(1);await expect(cards.first().locator('mark')).toHaveText('Cal');
  await search.fill('unmatched');await expect(main.getByText('No barangay matches "unmatched" in island')).toBeVisible();
  await page.getByRole('button',{name:'Clear search and filters'}).click();await expect(search).toHaveValue('');await expect(cards).toHaveCount(6);
  const card=page.getByRole('button',{name:'View profile of Bagacay',exact:true});await card.focus();await page.keyboard.press('Enter');
  const panel=page.getByRole('dialog',{name:'Bagacay',exact:true});await expect(panel).toBeVisible();await expect(panel).toHaveAttribute('aria-modal','true');
  const close=panel.getByRole('button',{name:'Close barangay profile'}),back=panel.getByRole('button',{name:'Back to all barangays'});
  await expect(close).toBeFocused();await expect(close).toHaveCSS('outline-style','solid');
  await page.keyboard.press('Shift+Tab');await expect(back).toBeFocused();await page.keyboard.press('Tab');await expect(close).toBeFocused();
  await expect(panel.getByText('Mainland barangay of Talibon')).toBeVisible();await expect(panel.getByText('Published captain')).toBeVisible();
  await expect(panel.getByText('Published office hours')).toBeVisible();await expect(panel.getByText('Published contact')).toBeVisible();
  await page.keyboard.press('Escape');await expect(panel).not.toBeVisible();await expect(card).toBeFocused();
  await card.click();await panel.getByRole('button',{name:'Back to all barangays'}).click();await expect(panel).not.toBeVisible();await expect(card).toBeFocused();
  await card.click();await panel.getByRole('button',{name:'Close barangay profile'}).click();await expect(panel).not.toBeVisible();await expect(card).toBeFocused();
  if(width>420){await card.click();await page.mouse.click(8,500);await expect(panel).not.toBeVisible();await expect(card).toBeFocused();}
  await main.locator('[class*="toolbar_"]').evaluate(el=>scrollTo(0,scrollY+el.getBoundingClientRect().top+200));
  await expect(async()=>{const box=await main.locator('[class*="toolbar_"]').boundingBox();const bottom=await page.locator('header').first().evaluate(el=>el.getBoundingClientRect().bottom);expect(Math.abs(box!.y-bottom)).toBeLessThan(2);}).toPass({timeout:5000});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await expect(cards.first()).toHaveCSS('animation-name','none');
  await page.evaluate(()=>{(document.activeElement as HTMLElement)?.blur();scrollTo(0,0);});await page.screenshot({path:`test-results/barangay-profiles-${width}.png`,fullPage:true});
  expect(errors).toEqual([]);
});

test('route shows the verified directory with an empty CMS feed and merges published details',async({page,context})=>{
  test.setTimeout(90000);await prepare(context);await page.emulateMedia({reducedMotion:'reduce'});
  let published=false;
  await context.route('**/api/public-content/barangays?**',route=>route.fulfill({json:{data:published?[{id:'bagacay-published',name:'Bagacay',captain_name:'Published captain',office_hours:'Published office hours',contact_number:'Published contact'}]:[],pagination:{page:1,limit:100,total:published?1:0,totalPages:published?1:0}}}));
  await page.goto('/about/barangays');
  await expect(page.getByRole('img',{name:'17 mainland and 8 island barangays'})).toBeVisible();
  await expect(page.getByRole('button',{name:/^View profile of /})).toHaveCount(6);
  await expect(page.getByText('Not yet available',{exact:true})).toHaveCount(12);
  published=true;await page.reload();
  const card=page.getByRole('button',{name:'View profile of Bagacay'});await expect(card).toContainText('Published captain');await card.click();
  const panel=page.getByRole('dialog',{name:'Bagacay'});await expect(panel.getByText('Published contact')).toBeVisible();
  await expect(panel).toHaveCSS('width','420px');
  await page.screenshot({path:'test-results/barangay-panel.png'});
  await panel.getByRole('button',{name:'Close barangay profile'}).click();
  await expect(card).toBeFocused();
});

test('empty design and live reduced motion show all content without invented figures',async({page,context})=>{
  test.setTimeout(90000);await prepare(context);await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/test/fixtures/barangay-preview.html?empty');
  await expect(page.getByRole('searchbox')).toBeDisabled();await expect(page.getByRole('button',{name:'All 0'})).toBeDisabled();
  await expect(page.getByText('—',{exact:true})).toHaveCount(3);await expect(page.getByRole('button',{name:/^View profile of /})).toHaveCount(0);
  await expect(page.getByText('No content available at this time.',{exact:true})).toBeVisible();
  await expect(page.locator('[class*="ghost_"]').first()).not.toHaveCSS('animation-name','none');
  await page.emulateMedia({reducedMotion:'reduce'});await expect(page.locator('[class*="ghost_"]').first()).toHaveCSS('animation-name','none');
  await expect(page.locator('[data-summary]')).toHaveAttribute('data-visible','true');
  await page.screenshot({path:'test-results/barangay-profiles-empty.png',fullPage:true});
});
