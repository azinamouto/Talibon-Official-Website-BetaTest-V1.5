import { useEffect, useRef, useState } from 'react';

export function useBudgetInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [entered, setEntered] = useState(false);
  const [reduced, setReduced] = useState(() => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const preference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    function update() { setReduced(preference?.matches ?? false); }
    preference?.addEventListener('change', update);
    return () => preference?.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    const element = ref.current;
    if (reduced || !element || !window.IntersectionObserver) { setEntered(true); return; }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setEntered(true); observer.disconnect(); }
    }, { threshold: 0.12 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [reduced]);
  return { ref, entered: entered || reduced, reduced };
}
export function useBudgetCount(value: number, entered: boolean, reduced: boolean) {
  const [display, setDisplay] = useState(value);
  const animated = useRef<number | null>(null);
  useEffect(() => {
    if (reduced) { setDisplay(value); animated.current = value; return; }
    if (!entered) { setDisplay(0); return; }
    if (animated.current === value) { setDisplay(value); return; }
    let frame = 0;
    const start = performance.now();
    function tick(now: number) {
      const progress = Math.min(1, (now - start) / 1400);
      setDisplay(value * (1 - (1 - progress) ** 3));
      if (progress < 1) frame = requestAnimationFrame(tick);
      else animated.current = value;
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, entered, reduced]);
  return reduced ? value : display;
}
