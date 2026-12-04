import { test, expect } from '@playwright/test';

const gadSddUrl = 'https://gender-and-development-sdd.vercel.app';

async function prepare(context: import('@playwright/test').BrowserContext) {
  await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.fulfill({json:[]}));
  await context.route('**/api/**',route=>route.fulfill({json:[]}));
}
for(const width of [375,768,1280,1920]) test(`GAD-SDD access links and legacy redirect at ${width}px`,async({page,context})=>{
  test.setTimeout(90000);await page.setViewportSize({width,height:1000});await page.emulateMedia({reducedMotion:'reduce'});await prepare(context);
  const errors:string[]=[],gadRequests:string[]=[];page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});page.on('request',request=>{if(request.url().includes('/api/executive/gad-ims'))gadRequests.push(request.url());});
  await page.goto('/executive/gad-ims');await expect(page).toHaveURL(/\/gad-sdd$/);await expect(page).toHaveTitle('GAD-SDD | Municipality of Talibon');
  const main=page.getByRole('main');
  await expect(main.getByRole('heading',{level:1,name:'GAD-SDD',exact:true})).toBeVisible();await expect(main.getByRole('heading',{level:1})).toHaveCount(1);
  await expect(main.getByRole('heading',{level:2})).toHaveCount(2);
  await expect(main.getByText('GAD-SDD is a separate platform with its own site. It opens in a new tab.')).toBeVisible();
  const actions=main.getByRole('link',{name:'Open GAD-SDD in a new tab',exact:true});await expect(actions).toHaveCount(2);
  const coverLink=main.getByRole('link',{name:'Open the GAD-SDD platform in a new tab',exact:true});
  for(const link of [...await actions.all(),coverLink]){await expect(link).toHaveAttribute('href',gadSddUrl);await expect(link).toHaveAttribute('target','_blank');await expect(link).toHaveAttribute('rel','noopener noreferrer');}
  await expect(main.getByText('No content available at this time.')).toHaveCount(0);await expect(main.getByText('Access GAD-IMS')).toHaveCount(0);
  const cover=main.locator('[data-platform-preview]');await expect(cover).toHaveCSS('animation-name','none');await expect(cover.locator('[class*="frontSheet"]')).toHaveCSS('animation-name','none');
  await expect(cover.locator('[class*="chart"]>span')).toHaveCount(5);await expect(cover.locator('[class*="chart"]>span').first()).toHaveCSS('transform','matrix(1, 0, 0, 1, 0, 0)');
  const headingBox=await main.getByRole('heading',{level:1}).boundingBox();const headerBottom=await page.locator('header').first().evaluate(el=>el.getBoundingClientRect().bottom);expect(headingBox!.y).toBeGreaterThan(headerBottom);
  const cards=main.getByRole('article');await expect(cards).toHaveCount(3);expect(await cards.first().evaluate(el=>getComputedStyle(el.parentElement!).gridTemplateColumns.split(' ').length)).toBe(width<800?1:3);
  await cards.first().focus();await expect(cards.first()).toHaveCSS('background-color','rgb(0, 50, 160)');await expect(cards.first().locator('p')).toHaveCSS('color','rgba(255, 255, 255, 0.9)');await expect(cards.first()).toHaveCSS('transform','none');
  if(width<1024){await page.getByRole('button',{name:'Open navigation',exact:true}).click();await expect(page.getByRole('link',{name:'GAD-SDD',exact:true})).toHaveAttribute('href','/gad-sdd');await expect(page.getByRole('link',{name:'GAD-IMS',exact:true})).toHaveCount(0);await page.getByRole('button',{name:'Close navigation',exact:true}).click();}
  else{await expect(page.locator('header').first().getByRole('link',{name:'GAD-SDD',exact:true})).toHaveAttribute('href','/gad-sdd');await expect(page.locator('header').first().getByRole('link',{name:'DOWNLOADABLES',exact:true})).toHaveAttribute('href','/downloads');}
  expect(gadRequests).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.evaluate(()=>{(document.activeElement as HTMLElement)?.blur();scrollTo(0,0);});await page.screenshot({path:`test-results/gad-sdd-${width}.png`,fullPage:true});expect(errors).toEqual([]);
});
for (const width of [375, 1280]) {
  test(`GAD-SDD navbar and access button open the system at ${width}px`, async ({ page, context }) => {
    const destination = `${gadSddUrl}/`;
    await prepare(context);
    await context.route(destination, route => route.fulfill({ body: 'GAD-SDD' }));
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    if (width < 1024) await page.getByRole('button', { name: 'Open navigation' }).click();
    await page.getByRole('link', { name: 'GAD-SDD', exact: true }).click();
    await expect(page).toHaveURL(/\/gad-sdd$/);
    const accessLink = page.getByRole('main').getByRole('link', { name: 'Open GAD-SDD in a new tab', exact: true }).first();
    const [platformTab] = await Promise.all([page.waitForEvent('popup'), accessLink.click()]);
    await expect(platformTab).toHaveURL(destination);
    await expect(page).toHaveURL(/\/gad-sdd$/);
  });
}

for(const width of [375,1280]) test(`configured GAD-SDD external links and cover motion at ${width}px`,async({page,context})=>{
  test.setTimeout(90000);await page.setViewportSize({width,height:1000});await page.emulateMedia({reducedMotion:'no-preference'});await prepare(context);
  await page.goto('/test/fixtures/gad-sdd-preview.html');
  const main=page.getByRole('main');const actions=main.getByRole('link',{name:'Open GAD-SDD in a new tab',exact:true}),cover=main.getByRole('link',{name:'Open the GAD-SDD platform in a new tab',exact:true});
  await expect(actions).toHaveCount(2);await expect(cover).toBeVisible();
  for(const link of [...await actions.all(),cover]){await expect(link).toHaveAttribute('href','https://example.test/gad-platform');await expect(link).toHaveAttribute('target','_blank');await expect(link).toHaveAttribute('rel','noopener noreferrer');}
  await expect(cover.locator('[class*="frontSheet"]')).not.toHaveCSS('animation-name','none');
  await cover.scrollIntoViewIfNeeded();const coverBounds=(await cover.boundingBox())!;await page.mouse.move(coverBounds.x+coverBounds.width*.25,coverBounds.y+coverBounds.height*.25);
  expect(await cover.evaluate(el=>(el as HTMLElement).style.getPropertyValue('--cover-y'))).not.toBe('');
  await page.mouse.move(0,0);expect(await cover.evaluate(el=>(el as HTMLElement).style.getPropertyValue('--cover-y'))).toBe('');
  await page.keyboard.press('Tab');await cover.focus();await expect(cover.locator('[class*="coverHint"]')).toHaveCSS('opacity','1');
  await page.emulateMedia({reducedMotion:'reduce'});await expect(cover).toHaveCSS('transform','none');await expect(cover.locator('[class*="frontSheet"]')).toHaveCSS('animation-name','none');
  await expect(cover.locator('[class*="chart"]>span').first()).toHaveCSS('transform','matrix(1, 0, 0, 1, 0, 0)');
  await expect(main.locator('[data-reveal="pending"]')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
