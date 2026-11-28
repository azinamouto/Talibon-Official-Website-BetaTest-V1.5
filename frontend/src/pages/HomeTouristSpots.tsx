import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import home from "./HomeSections.module.css";
import s from "./HomeTouristSpots.module.css";

const spots = [
  { title: "Danajon Bank", description: "One of only six double barrier reefs in the world.", image: "/images/danajon_bank.jpg", href: "/tourism/spots", alt: "Fish swimming over the reef at Danajon Bank" },
  { title: "Holy Trinity", description: "A landmark of faith and history.", image: "/images/holy_trinity.webp", href: "/tourism/spots", alt: "Interior of Holy Trinity Cathedral in Talibon" },
];

export default function HomeTouristSpots() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [inView, setInView] = useState(false);
  const carousel = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number; index: number } | null>(null);
  const count = spots.length;
  const spot = spots[active];
  const move = (step: number) => setActive(i => (i + step + count) % count);
  const rotating = inView && !paused && !reducedMotion && count > 1;
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReducedMotion(motion.matches);
    syncMotion();
    motion.addEventListener("change", syncMotion);
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    if (carousel.current) observer.observe(carousel.current);
    return () => {
      motion.removeEventListener("change", syncMotion);
      observer.disconnect();
    };
  }, []);
  useEffect(() => {
    if (!rotating) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setActive(i => (i + 1) % count);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [rotating, count, active]);

  return <section id="tourism" aria-labelledby="spots-heading" className={s.band}>
    <div className={home.inner}><header>
      <div><h2 id="spots-heading">Tourist spots</h2><p>The biodiversity and heritage of northern Bohol.</p></div>
      <Link to="/tourism/spots">View all spots</Link>
    </header></div>
    <div role="region" aria-roledescription="carousel" aria-label="Tourist spots" tabIndex={0}
      ref={carousel} className={s.carousel} onKeyDown={event => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        move(event.key === "ArrowRight" ? 1 : -1);
      }}>
      <div className={s.stage}>
        <div className={s.track} onPointerDown={event => {
          if (!event.isPrimary || event.button !== 0) return;
          const slide = (event.target as HTMLElement).closest<HTMLElement>("[data-index]");
          start.current = { x: event.clientX, y: event.clientY, index: slide ? Number(slide.dataset.index) : -1 };
          event.currentTarget.setPointerCapture(event.pointerId);
        }} onPointerUp={event => {
          if (!event.isPrimary || !start.current) return;
          const { x, y, index } = start.current;
          start.current = null;
          const dx = event.clientX - x;
          const dy = event.clientY - y;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
          else if (index >= 0 && Math.hypot(dx, dy) < 8) setActive(index);
        }} onLostPointerCapture={() => { start.current = null; }}>
          {spots.map((item, index) => {
            const right = (index - active + count) % count;
            const offset = right > count / 2 ? right - count : right;
            const visible = Math.abs(offset) <= 2;
            return <div key={item.title} className={s.slide} data-index={index}
              data-offset={visible ? offset : "hidden"} aria-hidden={offset !== 0}>
              <img src={item.image} alt={item.alt} draggable={false} loading="lazy" />
            </div>;
          })}
          {count === 2 && <div className={s.slide} data-index={1 - active} data-offset="-1" aria-hidden="true">
            <img src={spots[1 - active].image} alt="" draggable={false} loading="lazy" />
          </div>}
        </div>
        {count >= 2 && <>
          <button type="button" className={s.prev} aria-label="Previous spot" onClick={() => move(-1)}><ChevronLeft /></button>
          <button type="button" className={s.next} aria-label="Next spot" onClick={() => move(1)}><ChevronRight /></button>
        </>}
      </div>
      <div className={s.caption} aria-live={rotating ? "off" : "polite"} aria-atomic="true">
        <h3>{spot.title}</h3><p>{spot.description}</p><Link to={spot.href}>Explore destination</Link>
      </div>
      <div className={s.dots}>{spots.map((item, index) =>
        <button key={item.title} type="button" aria-current={active === index || undefined}
          aria-label={`Show spot ${index + 1}`} onClick={() => setActive(index)} />
      )}</div>
      {!reducedMotion && count > 1 && <button type="button" className={s.rotation}
        onClick={() => setPaused(previous => !previous)}>
        {paused ? "Resume slideshow" : "Pause slideshow"}
      </button>}
    </div>
  </section>;
}
