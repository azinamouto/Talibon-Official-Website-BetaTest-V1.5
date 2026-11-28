import { useEffect, useRef, useState } from "react";
import styles from "./HomeSections.module.css";

export default function HomeStat({ target, label, digits = 0, unit = "" }: {
  target: number; label: string; digits?: number; unit?: string;
}) {
  const card = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(target);
  useEffect(() => {
    const element = card.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!element || motion.matches || !window.IntersectionObserver) return;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.4) return;
      observer.unobserve(element);
      const start = performance.now();
      function tick(now: number) {
        const progress = Math.min(1, (now - start) / 1600);
        setValue(target * (1 - (1 - progress) ** 3));
        if (progress < 1) frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    function stop() {
      observer.disconnect();
      cancelAnimationFrame(frame);
    }
    function reduce() {
      if (motion.matches) { stop(); setValue(target); }
    }
    setValue(0);
    observer.observe(element);
    motion.addEventListener("change", reduce);
    return () => { stop(); motion.removeEventListener("change", reduce); };
  }, [target]);
  const format = (n: number) => n.toLocaleString("en-PH", {
    minimumFractionDigits: digits, maximumFractionDigits: digits
  }) + unit;
  return <div className={styles.panel} ref={card}>
    <strong className={styles.stat} aria-hidden="true">{format(value)}</strong>
    <span className="sr-only">{format(target)} </span><p>{label}</p>
  </div>;
}
