import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import Hero from '../../src/components/Hero';

let visibility: (entries: { isIntersecting: boolean }[]) => void;
let play: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: typeof visibility) { visibility = callback; }
    observe() {}
    disconnect() {}
  });
  play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
});

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

function toggle(muted: boolean) {
  act(() => { window.dispatchEvent(new CustomEvent('hero-audio-toggle', { detail: { muted } })); });
}

it('starts with sound and respects manual muting across interactions and visibility changes', async () => {
  const { container } = render(<Hero />);
  const video = container.querySelector('video')!;
  await waitFor(() => expect(play).toHaveBeenCalled());
  expect(video.muted).toBe(false);
  toggle(true);
  fireEvent.click(window);
  act(() => visibility([{ isIntersecting: false }]));
  act(() => visibility([{ isIntersecting: true }]));
  await waitFor(() => expect(video.muted).toBe(true));
  toggle(false);
  await waitFor(() => expect(video.muted).toBe(false));
  act(() => visibility([{ isIntersecting: false }]));
  expect(video.muted).toBe(true);
  act(() => visibility([{ isIntersecting: true }]));
  await waitFor(() => expect(video.muted).toBe(false));
});

it('falls back to muted video when sound autoplay is blocked and retries on interaction', async () => {
  play.mockRejectedValueOnce(new DOMException('Gesture required', 'NotAllowedError'));
  const sync = vi.fn();
  window.addEventListener('hero-audio-sync', sync);
  try {
    const { container } = render(<Hero />);
    const video = container.querySelector('video')!;
    await waitFor(() => expect(play).toHaveBeenCalledTimes(2));
    expect(video.muted).toBe(true);
    expect(sync.mock.calls.at(-1)?.[0].detail.muted).toBe(true);
    fireEvent.keyDown(window, { key: 'Tab' });
    await waitFor(() => expect(video.muted).toBe(false));
    expect(sync.mock.calls.at(-1)?.[0].detail.muted).toBe(false);
  } finally {
    window.removeEventListener('hero-audio-sync', sync);
  }
});

it('does not restore sound from an outdated autoplay rejection after an explicit mute', async () => {
  let rejectPlay!: (reason: Error) => void;
  play.mockImplementationOnce(() => new Promise<void>((_, reject) => { rejectPlay = reject; }));
  const { container } = render(<Hero />);
  toggle(true);
  await act(async () => { rejectPlay(new Error('Autoplay blocked')); });
  fireEvent.click(window);
  expect(container.querySelector('video')!.muted).toBe(true);
});
