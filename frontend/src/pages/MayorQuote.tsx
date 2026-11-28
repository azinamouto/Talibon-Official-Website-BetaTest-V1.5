import { useEffect, useRef, useState } from "react";

export default function MayorQuote({ children: message }: { children: string }) {
  const quote = useRef<HTMLQuoteElement>(null);
  const [length, setLength] = useState(message.length);

  useEffect(() => {
    const element = quote.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!element || motion.matches || !window.IntersectionObserver) return;

    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.25) return;
      observer.disconnect();
      const start = performance.now();
      function type(now: number) {
        const visible = Math.min(message.length, Math.floor((now - start) / 15));
        setLength(visible);
        if (visible < message.length) frame = requestAnimationFrame(type);
      }
      frame = requestAnimationFrame(type);
    }, { threshold: 0.25 });

    function stop() {
      observer.disconnect();
      cancelAnimationFrame(frame);
    }
    function onMotionChange() {
      if (motion.matches) {
        stop();
        setLength(message.length);
      }
    }
    setLength(0);
    observer.observe(element);
    motion.addEventListener("change", onMotionChange);
    return () => {
      stop();
      motion.removeEventListener("change", onMotionChange);
    };
  }, [message]);

  return <blockquote ref={quote} className="relative">
    <span className="sr-only">{message}</span>
    <span aria-hidden="true" className="invisible">{message}</span>
    <span aria-hidden="true" className="absolute inset-0">{message.slice(0, length)}</span>
  </blockquote>;
}
