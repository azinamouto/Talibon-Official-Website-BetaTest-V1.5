import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => vi.unstubAllGlobals());

it('prefetches intended public code once and never prefetches staff or off-origin destinations', async () => {
  vi.resetModules();
  const { lazyRoute, prefetchRoute } = await import('../../src/lib/routePrefetch');
  const profile = vi.fn(async () => ({ default: () => null }));
  const staff = vi.fn(async () => ({ default: () => null }));
  lazyRoute(['/about/profile'], profile);
  lazyRoute(['/cms'], staff);
  prefetchRoute('/about/profile');
  prefetchRoute('/about/profile');
  prefetchRoute('/cms');
  prefetchRoute('https://external.invalid/about/profile');
  expect(profile).toHaveBeenCalledTimes(1);
  expect(staff).not.toHaveBeenCalled();
});

it('respects data saving and slow connections, and bounds speculative modules to four', async () => {
  vi.resetModules();
  const { lazyRoute, prefetchRoute } = await import('../../src/lib/routePrefetch');
  const routes = ['/about/profile', '/about/history', '/news', '/downloads', '/services', '/privacy-policy'];
  const loads = routes.map(() => vi.fn(async () => ({ default: () => null })));
  routes.forEach((route, index) => lazyRoute([route], loads[index]));
  vi.stubGlobal('navigator', { connection: { saveData: true } });
  prefetchRoute(routes[0]);
  expect(loads[0]).not.toHaveBeenCalled();
  vi.stubGlobal('navigator', { connection: { effectiveType: '2g' } });
  prefetchRoute(routes[0]);
  expect(loads[0]).not.toHaveBeenCalled();
  vi.stubGlobal('navigator', { connection: { effectiveType: '4g' } });
  routes.forEach(prefetchRoute);
  expect(loads.reduce((sum, load) => sum + load.mock.calls.length, 0)).toBe(4);
});
