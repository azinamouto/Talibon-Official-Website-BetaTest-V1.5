import React, { Profiler } from 'react';
import { act, render, cleanup } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import Navbar from '../../src/components/Navbar';

const counter = vi.hoisted(() => ({ links: 0 }));
vi.mock('react-router-dom', () => ({
  Link: ({ to, children, ...props }: any) => { counter.links++; return <a href={to} {...props}>{children}</a>; },
  useLocation: () => ({ pathname: '/' }),
}));
vi.mock('react-router-hash-link', () => ({ HashLink: ({ to, children, ...props }: any) => <a href={to} {...props}>{children}</a> }));
vi.mock('../../src/contexts/StaffAuthContext', () => ({ useStaffAuth: () => ({ staff: null, signOut: () => {} }) }));
vi.mock('../../src/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: 'en', setLanguage: () => {}, t: (key: string) => key }) }));
vi.mock('../../src/contexts/UIContext', () => ({ useUI: () => ({ isNavigationOpen: false, setNavigationOpen: () => {} }) }));
vi.mock('../../src/hooks/useIsScrolled', () => ({ useIsScrolled: () => false }));
afterEach(() => { cleanup(); vi.useRealTimers(); vi.unstubAllGlobals(); });

it('measures navigation work during ten clock ticks', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-23T00:00:00Z'));
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }));
  const durations: number[] = [];
  const view = render(<Profiler id="navigation" onRender={(_id, phase, actualDuration) => { if (phase === 'update') durations.push(actualDuration); }}><Navbar /></Profiler>);
  const initialLinks = counter.links;
  const before = view.container.textContent;
  for (let tick = 0; tick < 10; tick++) act(() => { vi.advanceTimersByTime(1000); });
  const repeatedLinkRenders = counter.links - initialLinks;
  expect(view.container.textContent).not.toEqual(before);
  const label = process.env.TALGOV_CLOCK_LABEL;
  if (label) {
    expect(['baseline', 'after']).toContain(label);
    const output = path.resolve('../docs/r2/evidence/performance-20261123');
    mkdirSync(output, { recursive: true });
    writeFileSync(path.join(output, `${label}-clock.json`), JSON.stringify({ label, scope: 'jsdom React Profiler, ten one-second ticks, navigation links instrumented; no browser timing claim', initialLinks, repeatedLinkRenders, updateCommits: durations.length, totalReactDurationMs: durations.reduce((sum, value) => sum + value, 0), durationsMs: durations }, null, 2) + '\n');
  } else {
    expect(repeatedLinkRenders).toBe(0);
  }
});
