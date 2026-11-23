import { act, render, screen, fireEvent } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import ContentPage from '../../src/pages/ContentPage';
import OfficeSlideshow from '../../src/components/OfficeSlideshow';
import NavigationClock from '../../src/components/NavigationClock';
import { useIsScrolled } from '../../src/hooks/useIsScrolled';
import { usePublicResource } from '../../src/hooks/usePublicResource';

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

it('cancels queued scroll frames across repeated mount/unmount while frames are suspended', () => {
  const pending = new Map<number, FrameRequestCallback>();
  let next = 0;
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { pending.set(++next, callback); return next; });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => { pending.delete(id); });
  function Probe() { return <span>{String(useIsScrolled())}</span>; }
  for (let cycle = 0; cycle < 100; cycle++) render(<Probe />).unmount();
  console.log(JSON.stringify({ suspendedScrollFramesAfter100Unmounts: pending.size }));
  expect(pending.size).toBe(0);
});

it('commits the initial loading state once and still performs a fresh retry', async () => {
  let renders = 0;
  const load = vi.fn(async () => 'Current response');
  function Probe() {
    renders++;
    const resource = usePublicResource(load);
    return <><span>{resource.loading ? 'Loading' : resource.data}</span><button onClick={resource.retry}>Retry</button></>;
  }
  render(<Probe />);
  await screen.findByText('Current response');
  console.log(JSON.stringify({ initialResourceRenders: renders, requests: load.mock.calls.length }));
  expect(renders).toBe(2);
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  await screen.findByText('Current response');
  expect(load).toHaveBeenCalledTimes(2);
});
