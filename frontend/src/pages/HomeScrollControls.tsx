import { useEffect, useState, type RefObject } from "react";
import { ChevronUp } from "lucide-react";
import styles from "./HomeSections.module.css";

export default function HomeScrollControls({ bands }: { bands: RefObject<HTMLDivElement | null> }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    const hadJs = root.classList.contains("js");
    root.classList.add("js");
    const sections = bands.current?.querySelectorAll(":scope > section");
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio < 0.1) continue;
        entry.target.removeAttribute("data-reveal-pending");
        observer?.unobserve(entry.target);
      }
    }, { threshold: 0.1 });
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (observer && !motion.matches) sections?.forEach(section => {
      section.setAttribute("data-reveal-pending", "");
      observer.observe(section);
    });
    const clear = () => {
      observer?.disconnect();
      sections?.forEach(section => section.removeAttribute("data-reveal-pending"));
    };
    const onMotion = () => { if (motion.matches) clear(); };
    const onScroll = () => setVisible(window.scrollY > 600);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    motion.addEventListener("change", onMotion);
    return () => {
      clear();
      if (!hadJs) root.classList.remove("js");
      window.removeEventListener("scroll", onScroll);
      motion.removeEventListener("change", onMotion);
    };
  }, [bands]);
  return <button type="button" className={styles.toTop} data-visible={visible}
    tabIndex={visible ? 0 : -1} aria-hidden={!visible} aria-label="Back to top"
    onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })}>
    <ChevronUp aria-hidden="true" />
  </button>;
}
