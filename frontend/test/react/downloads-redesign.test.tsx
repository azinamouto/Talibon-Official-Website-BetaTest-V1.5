import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import DownloadsContent from '../../src/pages/downloads/DownloadsContent';
vi.mock('../../src/pages/downloads/DownloadsPhotos', () => ({ default: () => <div /> }));
beforeEach(() => { vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })); });
const downloads = [
  { id: 'a', title: 'Zoning request', url: '/api/media/a/download', category: 'Forms', fileType: 'PDF' as const, fileSize: '240 KB' },
  { id: 'b', title: 'Building request', url: '/api/media/b/download', category: 'Forms', fileType: 'DOCX' as const },
  { id: 'c', title: 'Information guide', url: '/api/media/c/download', category: 'Guides' },
];
const records = [{ id: 'a', title: 'Zoning request', description: 'A coastal permit', updated_at: '2026-01-01' }, { id: 'b', title: 'Building request', description: 'A coastal permit', updated_at: '2026-11-01' }, { id: 'c', title: 'Information guide', updated_at: '2026-10-01' }];
function mount(items = downloads) { return render(<MemoryRouter><DownloadsContent downloads={items} records={records} loading={false} error={false} page={1} hasMore={false} onPage={vi.fn()} /></MemoryRouter>); }
it('combines description search, category, sort and grid view without changing download URLs', () => {
  mount();
  fireEvent.click(screen.getByRole('button', { name: 'Forms 2' }));
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'COASTAL' } });
  expect(screen.getByText('Showing 2 of 3 files')).toHaveAttribute('aria-live', 'polite');
  fireEvent.change(screen.getByLabelText('Sort files'), { target: { value: 'az' } });
  fireEvent.click(screen.getByRole('button', { name: 'Grid view' }));
  const region = screen.getByRole('region', { name: 'Files' });
  expect(within(region).getAllByRole('heading', { level: 3 }).map(el => el.textContent)).toEqual(['Building request', 'Zoning request']);
  expect(region.querySelector('[data-file-view]')).toHaveAttribute('data-file-view', 'grid');
  expect(region.querySelectorAll('mark')).toHaveLength(2);
  expect(screen.getByRole('link', { name: 'Download Building request' })).toHaveAttribute('href', '/api/media/b/download');
  expect(screen.getByRole('link', { name: 'Download Building request' })).toHaveAttribute('target', '_blank');
});
it('clears both filters and treats special search characters literally', () => {
  mount();
  fireEvent.click(screen.getByRole('button', { name: 'Guides 1' }));
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: '[no match]' } });
  expect(screen.getByText('No files match "[no match]" in Guides')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Clear search and filters' }));
  expect(screen.getByRole('searchbox')).toHaveValue('');
  expect(screen.getByText('Showing 3 of 3 files')).toBeVisible();
});
it('shows an honest empty state with disabled search and no download links', () => {
  mount([]);
  expect(screen.getByRole('searchbox')).toBeDisabled();
  expect(screen.getByRole('button', { name: 'All 0' })).toBeDisabled();
  expect(screen.queryByLabelText('Sort files')).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /^Download / })).not.toBeInTheDocument();
  expect(screen.getByText('No downloadable files are currently published.')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Go to GAD-SDD' })).toHaveAttribute('href', '/gad-sdd');
  expect(screen.getByRole('link', { name: 'Ordinances' })).toHaveAttribute('href', '/legislative/ordinances');
  expect(screen.getByRole('link', { name: 'Resolutions' })).toHaveAttribute('href', '/legislative/resolutions');
});
it('focuses search with slash while leaving typing controls alone', () => {
  mount();
  fireEvent.keyDown(document.body, { key: '/' });
  expect(screen.getByRole('searchbox')).toHaveFocus();
  const select = screen.getByLabelText('Sort files'); select.focus();
  fireEvent.keyDown(select, { key: '/' }); expect(select).toHaveFocus();
});
