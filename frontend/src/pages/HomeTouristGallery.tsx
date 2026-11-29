import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import home from "./HomeSections.module.css";
import s from "./HomeTouristGallery.module.css";

export interface TouristSpot { title: string; description: string; image: string | null; alt: string; href: string }
export const touristSpots: TouristSpot[] = [
  { title: "Danajon Bank", description: "One of only six double barrier reefs in the world.", image: "/images/danajon_bank.jpg", href: "/tourism/spots", alt: "Fish swimming over the reef at Danajon Bank" },
  { title: "Holy Trinity", description: "A landmark of faith and history.", image: "/images/holy_trinity.webp", href: "/tourism/spots", alt: "Interior of Holy Trinity Cathedral in Talibon" },
];
const duration = 6000;

export default function HomeTouristGallery({ spots = touristSpots }: { spots?: TouristSpot[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(true);
  const [reduced, setReduced] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [inView, setInView] = useState(false);
  const [entered, setEntered] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [glow, setGlow] = useState({ first: spots[0]?.image ?? null, second: null as string | null, front: 0 });
  const gallery = useRef<HTMLUListElement>(null);
  const panel = useRef<HTMLLIElement>(null);
  const imageLayer = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const hoverTimer = useRef<number | undefined>(undefined);
  const elapsed = useRef(0);
  const id = useId();
  const count = spots.length;
  const selected = spots[active];
  const running = inView && !paused && !hovered && !focused && !hidden && count > 1;

  const select = useCallback((index: number) => {
    if (index === active || !count) return;
    resetParallax();
    elapsed.current = 0;
    progress.current?.style.setProperty("--progress", "0");
    setActive((index + count) % count);
  }, [active, count]);
  function cancelHover() {
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = undefined;
  }
  function resetParallax() {
    imageLayer.current?.style.removeProperty("--pan-x");
    imageLayer.current?.style.removeProperty("--pan-y");
  }

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReduced(motion.matches);
      setPaused(motion.matches);
      if (motion.matches) {
        resetParallax();
        cancelHover();
      }
    };
    sync();
    motion.addEventListener("change", sync);
    const visibility = () => setHidden(document.hidden);
    visibility();
    document.addEventListener("visibilitychange", visibility);
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting);
      if (entry.isIntersecting) setEntered(true);
    }, { threshold: .15 });
    if (gallery.current && observer) observer.observe(gallery.current);
    else { setInView(true); setEntered(true); }
    return () => {
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", visibility);
      observer?.disconnect();
      cancelHover();
    };
  }, []);

  useEffect(() => {
    resetParallax();
    progress.current?.style.setProperty("--progress", "0");
    const photo = selected?.image ?? null;
    setGlow(previous => {
      const current = previous.front === 0 ? previous.first : previous.second;
      if (current === photo) return previous;
      return previous.front === 0 ? { ...previous, second: photo, front: 1 } : { ...previous, first: photo, front: 0 };
    });
  }, [active, selected?.image]);

  useEffect(() => {
    if (!running) return;
    let frame = 0;
    let previous = performance.now();
    function tick(now: number) {
      elapsed.current += now - previous;
      previous = now;
      progress.current?.style.setProperty("--progress", String(Math.min(1, elapsed.current / duration)));
      if (elapsed.current >= duration) { select((active + 1) % count); return; }
      frame = window.requestAnimationFrame(tick);
    }
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [running, active, count, select]);

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    cancelHover();
    const next = (index + (event.key === "ArrowRight" ? 1 : -1) + count) % count;
    select(next);
    buttons.current[next]?.focus();
  }
  function parallax(event: PointerEvent<HTMLUListElement>) {
    if (event.pointerType !== "mouse" || reduced || !panel.current) return;
    const box = panel.current.getBoundingClientRect();
    const x = Math.max(-.5, Math.min(.5, (event.clientX - box.left) / box.width - .5));
    const y = Math.max(-.5, Math.min(.5, (event.clientY - box.top) / box.height - .5));
    imageLayer.current?.style.setProperty("--pan-x", `${-x * 18}px`);
    imageLayer.current?.style.setProperty("--pan-y", `${-y * 14}px`);
  }

  return <section id="tourism" aria-labelledby="spots-heading" className={s.band}
    data-paused={paused} data-in-view={inView}>
    <div className={s.glows} aria-hidden="true">
      {[glow.first, glow.second].map((photo, index) => <div key={index} className={s.glow}
        data-visible={Boolean(photo) && glow.front === index}
        style={{ backgroundImage: photo ? `url(${JSON.stringify(photo)})` : "none" }} />)}
    </div>
    <div className={`${home.inner} ${s.content}`}>
      <header><div><h2 id="spots-heading">Tourist spots</h2><p>The biodiversity and heritage of northern Bohol.</p></div>
        <Link to="/tourism/spots">View all spots</Link>
      </header>
      <div role="region" aria-roledescription="carousel" aria-label="Tourist spot gallery" data-running={running}>
        <ul ref={gallery} className={s.gallery} data-entered={entered}
          onPointerEnter={event => { if (event.pointerType === "mouse") setHovered(true); }}
          onPointerMove={parallax} onPointerLeave={() => { setHovered(false); cancelHover(); resetParallax(); }}
          onFocusCapture={() => setFocused(true)} onBlurCapture={event => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
          }}>
          {spots.map((spot, index) => <li key={`${spot.href}-${index}`} ref={active === index ? panel : undefined}
            className={s.panel} data-active={active === index} style={{ "--entrance-delay": `${index * 90}ms` } as CSSProperties}
            onPointerEnter={event => {
              cancelHover();
              if (event.pointerType === "mouse" && !reduced && active !== index) hoverTimer.current = window.setTimeout(() => select(index), 90);
            }} onPointerLeave={cancelHover}>
            <div className={s.imageLayer} ref={active === index ? imageLayer : undefined}>
              {spot.image ? <img className={s.photo} src={spot.image} alt={spot.alt} loading="lazy" draggable={false} />
                : <div className={s.placeholder} data-demo={import.meta.env.DEV} aria-hidden="true" />}
            </div>
            <div className={s.overlay} aria-hidden="true" />
            <span className={s.number} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            <span className={s.verticalTitle} aria-hidden="true">{spot.title}</span>
            <button type="button" className={s.activate} aria-label={`Show ${spot.title}`} aria-expanded={active === index}
              aria-controls={`${id}-caption-${index}`} ref={element => { buttons.current[index] = element; }}
              onFocus={() => { cancelHover(); select(index); }} onClick={() => { cancelHover(); select(index); }}
              onKeyDown={event => navigate(event, index)} />
            <div className={s.caption} id={`${id}-caption-${index}`} aria-hidden={active !== index}>
              <h3>{spot.title}</h3><p>{spot.description}</p>
              <Link className={s.explore} to={spot.href} tabIndex={active === index ? 0 : -1}>
                Explore destination<span aria-hidden="true" />
              </Link>
            </div>
            {active === index && <span className={s.progress} ref={progress} aria-hidden="true" />}
          </li>)}
        </ul>
        <div className={s.controls}>
          <button type="button" className={s.circle} aria-label="Previous spot" disabled={count < 2} onClick={() => { cancelHover(); select((active + count - 1) % count); }}><ChevronLeft aria-hidden="true" size={20} /></button>
          <span className={s.counter} role="status" aria-live={running ? "off" : "polite"}>{String(active + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}</span>
          <button type="button" className={s.circle} aria-label="Next spot" disabled={count < 2} onClick={() => { cancelHover(); select((active + 1) % count); }}><ChevronRight aria-hidden="true" size={20} /></button>
          <button type="button" className={s.rotation} aria-pressed={paused} onClick={() => setPaused(value => !value)}>{paused ? "Play slideshow" : "Pause slideshow"}</button>
        </div>
      </div>
    </div>
    <div className={s.waves} aria-hidden="true">
      {[0, 1].map(index => <svg key={index} className={s.wave} viewBox="0 0 1440 84" preserveAspectRatio="none" focusable="false">
        <path d="M0 42Q180 0 360 42T720 42Q900 0 1080 42T1440 42V84H0Z" />
      </svg>)}
    </div>
  </section>;
}
