import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./HomeSections.module.css";

export default function HomeStat({ target, label, digits = 0, unit = "", icon, detail }: {
  target: number | string; label: string; digits?: number; unit?: string; icon?: ReactNode; detail?: string;
}) {
  const card = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(target);
  useEffect(() => {
    if (typeof target === "string") return;
    const numericTarget = target;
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
        setValue(numericTarget * (1 - (1 - progress) ** 3));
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
  const format = (n: number | string) => typeof n === "string" ? n : n.toLocaleString("en-PH", {
    minimumFractionDigits: digits, maximumFractionDigits: digits
  }) + unit;
  return <div className={styles.statCard} ref={card}>
    <span className={styles.statIcon} aria-hidden="true">{icon}</span>
    <div><strong className={styles.stat} aria-hidden="true">{format(value)}</strong>
    <span className="sr-only">{format(target)} </span><p>{label}</p>{detail && <small>{detail}</small>}</div>
  </div>;
}
