import { test, expect } from '@playwright/test';
import { mockMunicipalContent } from './helpers/municipal-content';
const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j5XkAAAAASUVORK5CYII=', 'base64');
const documents = [
  { id:'alpha', title:'Zoning application', description:'Coastal application requirements', category:'Forms', file_url:'/official/zoning.pdf', file_size:'240 KB', updated_at:'2026-11-12T12:00:00Z' },
  { id:'beta', title:'Building application', description:'Coastal construction requirements', category:'Forms', file_url:'/official/building.docx', file_size:'96 KB', updated_at:'2026-10-10T12:00:00Z' },
  { id:'guide', title:'Citizen guide', description:'Information for residents', category:'Information', file_url:'/official/guide.pdf', updated_at:'2026-11-02T12:00:00Z' },
];
async function prepare(context: import('@playwright/test').BrowserContext, populated: boolean) {
  await context.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.fulfill({json:[]}));
  await context.route('**/api/**', route => route.fulfill({json:[]}));
  await mockMunicipalContent(context, { downloadables: populated ? documents : [], galleries: populated ? [{ id:'album', title:'Municipal collection', description:'Published municipal photographs.', attachments:[
    { id:'photo-a', kind:'photo', title:'Published photograph', alt_text:'Municipal event', caption:'Event photo', preview_url:'/api/media/photo-a/preview', download_url:'/api/media/photo-a/download' },
  ] }] : [] });
  await context.route('**/api/media?**', route => route.fulfill({json:{data: populated && new URL(route.request().url()).searchParams.get('kind') === 'photo' ? [{id:'photo-b',title:'Published municipal photo',alt_text:'Town activity',download_url:'/api/media/photo-b/download'}] : [],hasMore:false}}));
  await context.route('**/api/media/*/preview', route => route.fulfill({contentType:'image/png',body:pixel}));
}
for (const width of [375,768,1280,1920]) test(`Downloadables empty and published states at ${width}px`,async({page,context})=>{
  test.setTimeout(90000);
  await page.setViewportSize({width,height:1000}); await page.emulateMedia({reducedMotion:'reduce'});
  const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  await prepare(context,false);
  await page.goto('/downloads');
  const main=page.getByRole('main');
  await expect(main.getByRole('heading',{level:1,name:'Downloadables',exact:true})).toBeVisible();
  await expect(main.getByRole('heading',{level:1})).toHaveCount(1);
  await expect(page.getByRole('searchbox')).toBeDisabled();
  await expect(page.getByRole('button',{name:'All 0'})).toBeDisabled();
  await expect(page.getByLabel('Sort files')).toHaveCount(0);
  await expect(page.getByText('No downloadable files are currently published.')).toBeVisible();
  await expect(page.getByText('No publications are available in this section.')).toBeVisible();
  await expect(page.getByText('No photos are currently published.')).toBeVisible();
  await expect(main.getByRole('link',{name:/^Download /})).toHaveCount(0);
  await expect(main.getByRole('img')).toHaveCount(0);
  await expect(main.locator('[class*="ghost_"]').first()).toHaveCSS('animation-name','none');
  await expect(page.getByRole('link',{name:'Go to GAD-SDD'})).toHaveAttribute('href','/gad-sdd');
  await expect(page.getByRole('link',{name:'Ordinances',exact:true}).last()).toHaveAttribute('href','/legislative/ordinances');
  await expect(page.getByRole('link',{name:'Resolutions',exact:true}).last()).toHaveAttribute('href','/legislative/resolutions');
  await page.screenshot({path:`test-results/downloads-empty-${width}.png`,fullPage:true});
  await prepare(context,true);await page.reload();
  const files=main.getByRole('region',{name:'Files',exact:true});
  const search=page.getByRole('searchbox');
  await expect(files.locator('article')).toHaveCount(3);
  expect(await files.locator('h3').allTextContents()).toEqual(['Zoning application','Citizen guide','Building application']);
  await expect(files.getByRole('link',{name:'Download Zoning application'})).toHaveAttribute('href','/official/zoning.pdf');
  await expect(files.getByRole('link',{name:'Download Zoning application'})).toHaveAttribute('target','_blank');
  await expect(files.getByText('Nov 12, 2026',{exact:true})).toBeVisible();
  await page.keyboard.press('/');await expect(search).toBeFocused();
  await search.fill('COASTAL');
  await page.getByRole('button',{name:'Forms 2',exact:true}).click();
  await page.getByLabel('Sort files').selectOption('az');
  await page.getByRole('button',{name:'Grid view',exact:true}).click();
  await expect(page.getByRole('button',{name:'Grid view',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(page.getByText('Showing 2 of 3 files')).toBeVisible();
  expect(await files.locator('h3').allTextContents()).toEqual(['Building application','Zoning application']);
  await expect(files.locator('mark')).toHaveCount(2);
  const cols=await files.locator('article').evaluateAll(els=>new Set(els.map(el=>el.getBoundingClientRect().x)).size);
  expect(cols).toBe(width<600?1:2);
  await search.fill('not found');await expect(files.getByRole('heading',{name:'No files found'})).toBeVisible();
  await page.getByRole('button',{name:'Clear search and filters'}).click();
  await expect(search).toHaveValue('');await expect(files.locator('article')).toHaveCount(3);
  await page.getByLabel('Sort files').selectOption('newest');await page.getByRole('button',{name:'List view',exact:true}).click();
  const photos=main.getByRole('region',{name:'Published photo gallery'});
  await expect(photos.getByRole('link',{name:'Published municipal photo'})).toHaveAttribute('href','/api/media/photo-b/download');
  await expect(main.getByRole('link',{name:'Open Municipal collection'})).toHaveAttribute('href','/api/media/photo-a/download');
  await main.getByText('View collection photos',{exact:true}).click();await expect(main.getByRole('link',{name:'Event photo',exact:true})).toHaveAttribute('href','/api/media/photo-a/download');
  await photos.scrollIntoViewIfNeeded();
  await expect(async()=>{const box=await main.locator('[class*="toolbar_"]').boundingBox();const bottom=await page.locator('header').first().evaluate(el=>el.getBoundingClientRect().bottom);expect(Math.abs(box!.y-bottom)).toBeLessThan(2);}).toPass({timeout:5000});
  await page.keyboard.press('Tab');await files.getByRole('link',{name:'Download Zoning application'}).focus();await expect(files.getByRole('link',{name:'Download Zoning application'})).toHaveCSS('outline-style','solid');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.evaluate(()=>{(document.activeElement as HTMLElement)?.blur();scrollTo(0,0);});
  await page.screenshot({path:`test-results/downloads-populated-${width}.png`,fullPage:true});
  expect(errors).toEqual([]);
});

test('document and photo pagination retain the existing endpoints and links',async({page,context})=>{
  test.setTimeout(90000);await page.emulateMedia({reducedMotion:'reduce'});await prepare(context,false);
  const many=Array.from({length:51},(_,index)=>({id:`document-${index}`,title:`Published document ${index}`,category:'Forms',file_url:`/official/file-${index}.pdf`}));
  await mockMunicipalContent(context,{downloadables:many});
  await context.route('**/api/media?**',route=>{
    const url=new URL(route.request().url());const current=Number(url.searchParams.get('page')||1);
    const photo=url.searchParams.get('kind')==='photo';
    return route.fulfill({json:{data:photo?[{id:`photo-${current}`,title:`Published photo ${current}`,alt_text:'Published photo',download_url:`/api/media/photo-${current}/download`}]:[],hasMore:photo&&current===1}});
  });
  await page.goto('/downloads');const files=page.getByRole('region',{name:'Files',exact:true});
  await expect(files.locator('article')).toHaveCount(50);
  await page.getByRole('button',{name:'Next documents',exact:true}).click();
  await expect(files.getByRole('link',{name:'Download Published document 50',exact:true})).toHaveAttribute('href','/official/file-50.pdf');
  await expect(files.locator('article')).toHaveCount(1);
  await page.getByRole('button',{name:'Previous documents',exact:true}).click();await expect(files.locator('article')).toHaveCount(50);
  await page.getByRole('button',{name:'Next photos',exact:true}).click();
  await expect(page.getByRole('link',{name:'Published photo 2',exact:true})).toHaveAttribute('href','/api/media/photo-2/download');
  await page.getByRole('button',{name:'Previous photos',exact:true}).click();
  await expect(page.getByRole('link',{name:'Published photo 1',exact:true})).toHaveAttribute('href','/api/media/photo-1/download');
});

test('motion respects a live preference change and slash remains text while typing',async({page,context})=>{
  test.setTimeout(90000);await prepare(context,false);await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/downloads');const main=page.getByRole('main');
  const ghost=main.locator('[class*="ghost_"]').first();await expect(ghost).not.toHaveCSS('animation-name','none');
  await page.emulateMedia({reducedMotion:'reduce'});await expect(ghost).toHaveCSS('animation-name','none');
  await expect(main.locator('[data-downloads-reveal][data-visible="false"]')).toHaveCount(0);
  await prepare(context,true);await page.reload();const search=page.getByRole('searchbox');await expect(search).toBeEnabled();
  await search.fill('request');await search.press('/');await expect(search).toHaveValue('request/');
});
