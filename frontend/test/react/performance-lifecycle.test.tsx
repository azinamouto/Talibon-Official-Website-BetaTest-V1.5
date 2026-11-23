import { act, render, screen, fireEvent } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import ContentPage from '../../src/pages/ContentPage';
import OfficeSlideshow from '../../src/components/OfficeSlideshow';
import NavigationClock from '../../src/components/NavigationClock';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it('aborts superseded content loads and prevents stale responses from replacing the new page', async () => {
  let firstSignal: AbortSignal | undefined;
  let finish!: (value: unknown) => void;
  const first = vi.fn((signal?: AbortSignal) => {
    firstSignal = signal;
    return new Promise(resolve => { finish = resolve; });
  });
  const second = vi.fn(async () => ({ content: 'Current content' }));
  const display = (data: any) => <p>{data.content}</p>;
  const view = render(<ContentPage title="First" fetchData={first} renderContent={display} />);
  view.rerender(<ContentPage title="Second" fetchData={second} renderContent={display} />);
  expect(firstSignal?.aborted).toBe(true);
  expect(await screen.findByText('Current content')).toBeInTheDocument();
  await act(async () => { finish({ content: 'Stale content' }); });
  expect(screen.queryByText('Stale content')).not.toBeInTheDocument();
});

it('keeps clock timers off on narrow screens and cleans them up after unmount', () => {
  vi.useFakeTimers();
  const media = { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() };
  vi.stubGlobal('matchMedia', () => media);
  const view = render(<NavigationClock />);
  expect(vi.getTimerCount()).toBe(0);
  const changed = media.addEventListener.mock.calls[0][1];
  act(() => { media.matches = true; changed(); });
  expect(vi.getTimerCount()).toBe(1);
  view.unmount();
  expect(vi.getTimerCount()).toBe(0);
  expect(media.removeEventListener).toHaveBeenCalledWith('change', changed);
});

it('keeps an active slide transition across resizes within the same breakpoint', () => {
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true });
  const view = render(<MemoryRouter><OfficeSlideshow><a href="/one">One</a><a href="/two">Two</a></OfficeSlideshow></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Next office' }));
  expect(view.container.querySelector('[data-moving]')).toHaveAttribute('data-moving', 'true');
  fireEvent(window, new Event('resize'));
  expect(view.container.querySelector('[data-moving]')).toHaveAttribute('data-moving', 'true');
  act(() => { vi.advanceTimersByTime(400); });
  expect(view.container.querySelector('[data-moving]')).toHaveAttribute('data-moving', 'false');
});
