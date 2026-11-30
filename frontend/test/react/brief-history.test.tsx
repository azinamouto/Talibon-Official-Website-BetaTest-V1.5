import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import HistoryView from '../../src/pages/about/HistoryView';
const source = JSON.parse(readFileSync(resolve('test/fixtures/about-history.json'), 'utf8'));
const archive = JSON.parse(readFileSync(resolve('src/data/brief-history-original.json'), 'utf8'));
beforeEach(() => { vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })); });
function mount(data = source) { return render(<MemoryRouter initialEntries={['/about/history']}><HistoryView data={data} /></MemoryRouter>); }
it('archives the original prose without rendering it and retains the author', () => {
  mount();
  expect(archive).toEqual(source);
  expect(screen.queryByText(/Talibon, officially the Municipality/)).not.toBeInTheDocument();
  expect(screen.queryByText('BRIEF HISTORY OF TALIBON')).not.toBeInTheDocument();
  expect(screen.getByText('By Yvux A. Apawan')).toBeVisible();
  expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(4);
});
it('renders every milestone description verbatim and accepts further CMS milestones', () => {
  const extra = { year: '2030', title: 'Future milestone', description: '  Additional entry\nwith original spacing.  ' };
  mount({ ...source, timeline: [...source.timeline, extra] });
  const rows = within(screen.getByRole('list')).getAllByRole('listitem');
  expect(rows).toHaveLength(9);
  expect(rows.map(row => row.querySelector('p')?.textContent)).toEqual([...source.timeline, extra].map(event => event.description));
  expect(screen.getByRole('heading', { name: '2030: Future milestone' })).toBeInTheDocument();
  const chips = within(screen.getByRole('navigation', { name: 'Jump to a year' })).getAllByRole('link');
  expect(chips.map(chip => chip.textContent)).toEqual([...source.timeline, extra].map(event => event.year));
});
it('computes years from the render date and selects only the history subnav pill', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2031-01-01T12:00:00Z'));
  try {
    mount();
    expect(screen.getByText('298')).toBeInTheDocument();
    const links = within(screen.getByRole('navigation', { name: 'About Talibon' })).getAllByRole('link');
    expect(links).toHaveLength(10);
    expect(links.filter(link => link.getAttribute('aria-current') === 'page').map(link => link.textContent)).toEqual(['Brief history']);
  } finally { vi.useRealTimers(); }
});
it('does not invent milestones when the timeline is unavailable', () => {
  mount({ ...source, timeline: undefined });
  expect(screen.getByText('No timeline milestones are available at this time.')).toBeVisible();
  expect(screen.queryByRole('navigation', { name: 'Jump to a year' })).not.toBeInTheDocument();
});
