import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { Link } from "react-router-dom";
import home from "./HomeSections.module.css";
import s from "./HomeMayorSection.module.css";

const statements = {
  Vision: "To be a premier center of commerce and eco-tourism in Northern Bohol.",
  Mission: "Empowering citizens through sustainable development and digital governance.",
};
type Tab = keyof typeof statements;
const tabs: Tab[] = ["Vision", "Mission"];

function resetTilt(element: HTMLDivElement | null) {
  for (const property of ["--rotate-x", "--rotate-y", "--outline-x", "--outline-y"]) {
    element?.style.removeProperty(property);
  }
}

export default function HomeMayorSection() {
  const photo = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const lastTypingRequest = useRef(0);
  const [active, setActive] = useState<Tab>("Vision");
  const [visibleLength, setVisibleLength] = useState(statements.Vision.length);
  const [typingRequest, setTypingRequest] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setReducedMotion(media.matches);
      if (media.matches) resetTilt(photo.current);
    };
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (reducedMotion || typingRequest === 0 || lastTypingRequest.current === typingRequest) {
      lastTypingRequest.current = typingRequest;
      setVisibleLength(statements[active].length);
      return;
    }
    lastTypingRequest.current = typingRequest;
    let frame = 0;
    const started = performance.now();
    const length = statements[active].length;
    function type(now: number) {
      const next = Math.min(length, Math.floor((now - started) / 22));
      setVisibleLength(next);
      if (next < length) frame = window.requestAnimationFrame(type);
    }
    frame = window.requestAnimationFrame(type);
    return () => window.cancelAnimationFrame(frame);
  }, [active, typingRequest, reducedMotion]);

  function activate(tab: Tab) {
    setVisibleLength(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? statements[tab].length : 0);
    setActive(tab);
    setTypingRequest(request => request + 1);
  }

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const element = event.currentTarget;
    const bounds = element.getBoundingClientRect();
    const x = Math.max(-0.5, Math.min(0.5, (event.clientX - bounds.left) / bounds.width - 0.5));
    const y = Math.max(-0.5, Math.min(0.5, (event.clientY - bounds.top) / bounds.height - 0.5));
    element.style.setProperty("--rotate-y", `${x * 10}deg`);
    element.style.setProperty("--rotate-x", `${-y * 10}deg`);
    element.style.setProperty("--outline-x", `${16 - x * 16}px`);
    element.style.setProperty("--outline-y", `${16 - y * 16}px`);
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft") next = (index + tabs.length - 1) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    activate(tabs[next]);
    buttons.current[next]?.focus();
  }

  return <section id="about" aria-labelledby="mayor-heading" className={s.section}>
    <div className={home.inner}>
      <div className={s.columns}>
        <div className={s.photo} ref={photo} onPointerMove={tilt}
          onPointerLeave={() => resetTilt(photo.current)} onPointerCancel={() => resetTilt(photo.current)}>
          <div className={s.outline} aria-hidden="true" />
          <div className={s.frame}>
            <img src={import.meta.env.BASE_URL + "images/mayor-janette.webp"}
              alt="Hon. Janette Aurestila-Garcia, Municipal Mayor of Talibon" loading="lazy" />
            <div className={s.namePlate}>
              <strong>Hon. Janette Aurestila-Garcia</strong>
              <span>Municipal Mayor of Talibon, Bohol</span>
            </div>
          </div>
        </div>
        <div className={s.message}>
          <h2 id="mayor-heading">A message from the Mayor</h2>
          <blockquote><span>As the home of the late President Carlos P. Garcia, we carry a legacy of greatness. As Bohol's Seafood Capital, we invite you to experience the bounty of our seas and the warmth of our community. Together, let us continue to build a brighter, more prosperous future for every Talibongnon.</span></blockquote>
          <Link className={s.history} to="/about/history">Read Talibon's history<span aria-hidden="true" /></Link>
        </div>
      </div>
      <div className={s.values}>
        <div className={s.tabs} role="tablist" aria-label="Vision and mission">
          {tabs.map((tab, index) => <button key={tab} ref={element => { buttons.current[index] = element; }}
            type="button" role="tab" id={`mayor-${tab.toLowerCase()}-tab`} aria-controls="mayor-values-panel"
            aria-selected={active === tab} tabIndex={active === tab ? 0 : -1}
            onClick={() => activate(tab)} onKeyDown={event => navigate(event, index)}>{tab}</button>)}
        </div>
        <div id="mayor-values-panel" role="tabpanel" aria-labelledby={`mayor-${active.toLowerCase()}-tab`}
          aria-live="polite" aria-atomic="true" tabIndex={0} className={s.statement}
          data-typing={!reducedMotion && visibleLength < statements[active].length}>
          <span className="sr-only">{statements[active]}</span>
          <span className={s.statementSizer} aria-hidden="true">{statements[active]}</span>
          <span className={s.typedText} aria-hidden="true" data-typed-text>{statements[active].slice(0, reducedMotion ? undefined : visibleLength)}</span>
        </div>
      </div>
    </div>
  </section>;
}
