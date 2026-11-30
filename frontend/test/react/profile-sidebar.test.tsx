import {render,screen,within} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import {beforeEach,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import ProfileView from '../../src/pages/about/ProfileView';
import {ABOUT_NAV_LINKS,resolveAboutNavigation} from '../../src/data/aboutNavigation';
const data=JSON.parse(readFileSync(resolve('test/fixtures/about-profile.json'),'utf8'));
beforeEach(()=>{vi.stubGlobal('matchMedia',()=>({matches:true,addEventListener:vi.fn(),removeEventListener:vi.fn()}));});
it('preserves every original paragraph and citation in the full profile',()=>{
  const original=JSON.stringify(data);
  render(<MemoryRouter><ProfileView data={data}/></MemoryRouter>);
  const article=screen.getByRole('article',{name:'Brief Profile text'});
  expect([...article.querySelectorAll('p')].map(p=>p.textContent)).toEqual(data.content.split(/\r?\n(?:[ \t]*\r?\n)+/).filter((p:string)=>p.length>0));
  expect(article.querySelector('h2,h3,a')).toBeNull();
  expect(article).toHaveTextContent('[01]');
  expect(article).toHaveTextContent('REFERENCES:');
  expect(JSON.stringify(data)).toBe(original);
});
it('uses all existing routes in the accessible sentence case pill navigation',()=>{
  render(<MemoryRouter initialEntries={['/about/profile']}><ProfileView data={data}/></MemoryRouter>);
  const links=within(screen.getByRole('navigation',{name:'About Talibon'})).getAllByRole('link');
  expect(links.map(a=>a.getAttribute('href'))).toEqual(ABOUT_NAV_LINKS.map(link=>link.href));
  expect(links[0]).toHaveTextContent('Brief profile');
  expect(links.filter(a=>a.getAttribute('aria-current')==='page')).toHaveLength(1);
  expect(screen.getAllByRole('heading',{level:1})).toHaveLength(1);
  expect(screen.getAllByRole('heading',{level:2})).toHaveLength(6);
});
it('honors CMS navigation order and the unchanged shared fallback',()=>{
  const rows=[{section:'TOURISM',name:'Tourism',href:'/tourism/spots'},{section:'ABOUT',name:'Brief History',href:'/about/history'},{section:'ABOUT',name:'Brief Profile',href:'/about/profile'}];
  expect(resolveAboutNavigation(rows)).toEqual(rows.slice(1));
  expect(resolveAboutNavigation([])).toBe(ABOUT_NAV_LINKS);
});
it('preserves ordinary newlines and spaces',()=>{
  render(<MemoryRouter><ProfileView data={{content:'  First line\nsecond line  \n\nLast paragraph'}}/></MemoryRouter>);
  expect([...screen.getByRole('article').querySelectorAll('p')].map(p=>p.textContent)).toEqual(['  First line\nsecond line  ','Last paragraph']);
});
