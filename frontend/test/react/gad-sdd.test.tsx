import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { GadSddContent } from '../../src/pages/gad-sdd/GadSddPage';
import GadSddPage from '../../src/pages/gad-sdd/GadSddPage';
import { GAD_SDD_URL } from '../../src/pages/gad-sdd/config';
beforeEach(()=>{vi.stubGlobal('matchMedia',()=>({matches:true,addEventListener:vi.fn(),removeEventListener:vi.fn()}));});
it('ships an empty URL and shows disabled actions without an invented link',()=>{
  expect(GAD_SDD_URL).toBe('');render(<MemoryRouter><GadSddPage/></MemoryRouter>);
  expect(screen.getAllByRole('button',{name:'Open GAD-SDD'})).toHaveLength(2);
  screen.getAllByRole('button',{name:'Open GAD-SDD'}).forEach(button=>{expect(button).toBeDisabled();expect(button).toHaveAttribute('aria-disabled','true');expect(button).not.toHaveAttribute('href');});
  expect(screen.getByText('The GAD-SDD link will be available soon.')).toBeVisible();
  expect(screen.queryByRole('link',{name:/GAD-SDD/})).not.toBeInTheDocument();
  expect(screen.queryByText('Click to open GAD-SDD')).not.toBeInTheDocument();
});
it('uses the supplied URL for both actions and the cover, announcing the new tab',()=>{
  const url='https://example.test/gad-platform';render(<MemoryRouter><GadSddContent configuredUrl={url}/></MemoryRouter>);
  const links=screen.getAllByRole('link').filter(link=>link.getAttribute('href')===url);expect(links).toHaveLength(3);
  links.forEach(link=>{expect(link).toHaveAttribute('target','_blank');expect(link).toHaveAttribute('rel','noopener noreferrer');expect(link).toHaveAccessibleName(/new tab/);});
  expect(screen.getByText('GAD-SDD is a separate platform with its own site. It opens in a new tab.')).toBeVisible();
});
it('keeps invalid configuration non-navigable',()=>{
  render(<MemoryRouter><GadSddContent configuredUrl="javascript:alert(1)"/></MemoryRouter>);
  expect(screen.getAllByRole('button',{name:'Open GAD-SDD'})).toHaveLength(2);
  expect(screen.queryByRole('link',{name:/GAD-SDD/})).not.toBeInTheDocument();
});
it('has one h1, two sections, the exact instructions, and a document title',()=>{
  render(<MemoryRouter><GadSddPage/></MemoryRouter>);
  expect(screen.getAllByRole('heading',{level:1})).toHaveLength(1);
  expect(screen.getAllByRole('heading',{level:2}).map(h=>h.textContent)).toEqual(['How to open GAD-SDD','About GAD-SDD']);
  expect(screen.getAllByRole('heading',{level:3}).map(h=>h.textContent)).toEqual(['Select Open GAD-SDD','It opens in a new tab','Come back anytime']);
  expect(document.title).toBe('GAD-SDD | Municipality of Talibon');
  expect(screen.queryByText(/NO CONTENT|GAD-IMS/)).not.toBeInTheDocument();
});
