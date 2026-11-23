import { lazy, type ComponentType, type FocusEvent, type PointerEvent } from 'react';

const loaders = new Map<string, () => Promise<unknown>>();
const prefetched = new Set<string>();
// Limit speculative work and avoid staff, map, and chart chunks entirely.
const intentRoutes = new Set(['/about/profile', '/about/history', '/news', '/downloads', '/services', '/privacy-policy']);

export function lazyRoute<T extends ComponentType<any>>(paths: string[], load: () => Promise<{ default: T }>) {
  for (const pathname of paths) if (intentRoutes.has(pathname)) loaders.set(pathname, load);
  return lazy(load);
}

export function canPrefetchCode() {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !connection?.saveData && !/^(slow-2g|2g)$/.test(connection?.effectiveType || '');
}

export function prefetchRoute(href: string) {
  if (!canPrefetchCode()) return;
  const url = new URL(href, window.location.href);
  if (url.origin !== window.location.origin || url.pathname === window.location.pathname || url.search) return;
  const load = loaders.get(url.pathname);
  if (!load || prefetched.has(url.pathname) || prefetched.size >= 4) return;
  prefetched.add(url.pathname);
  // Code only: no API responses, cookies, or staff data are prefetched/cached.
  void load().catch(() => { prefetched.delete(url.pathname); });
}

export function prefetchLink(event: FocusEvent<HTMLDivElement> | PointerEvent<HTMLDivElement>) {
  if ('pointerType' in event && event.pointerType !== 'mouse') return;
  if (!(event.target instanceof Element)) return;
  const link = (event.target as Element).closest<HTMLAnchorElement>('a[href]');
  if (link && !link.download && (!link.target || link.target === '_self')) prefetchRoute(link.href);
}
