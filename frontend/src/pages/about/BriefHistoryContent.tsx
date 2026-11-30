import { Link, NavLink } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { ABOUT_NAV_LINKS } from '../../data/aboutNavigation';
import styles from './BriefHistoryContent.module.css';

export interface HistoryMilestone { year: string; title: string; description: string }
export interface BriefHistoryData { content?: string; timeline?: HistoryMilestone[] }

const labels = ['Brief profile', 'Official seal', 'Brief history', 'List of mayors', 'Vicinity map', 'Demographics', 'Location', 'Industry', 'Government services', 'Talibon hymn'];
const emptyEvents: HistoryMilestone[] = [];
const titles: Record<string, string> = {
  'Official Recognition': 'Official recognition', 'American Occupation': 'American occupation',
  'Japanese Occupation': 'Japanese occupation', 'Postwar Era': 'Postwar era', 'Martial Law': 'Martial law', 'Modern Era': 'Modern era',
};
const leaders = [
  { name: 'Nicolas Calagan', initials: 'NC', description: 'First mayor of Talibon, elected when it became a separate municipality from Inabanga in 1733.' },
  { name: 'Atty. Maximino C. Boiser, Sr.', initials: 'MB', description: 'Served as mayor during the Japanese occupation.' },
];

export default function BriefHistoryContent({ data }: { data: BriefHistoryData }) {
  const root = useRef<HTMLDivElement>(null);
  const subnav = useRef<HTMLElement>(null);
  const chips = useRef<HTMLElement>(null);
  const timeline = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);
  const years = Number(new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Asia/Shanghai' }).format(new Date())) - 1733;
  const [count, setCount] = useState(years);
  const events = data.timeline ?? emptyEvents;
  const author = data.content?.match(/^\(([^\r\n]+)\)\s*$/m)?.[1] ?? 'Yvux A. Apawan';

  // TODO: add the real brief history text here
  // The former duplicated profile prose is archived verbatim in
  // ../../data/brief-history-original.json; the API's original content is unchanged.

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const header = document.querySelector('header');
    let scrollFrame = 0;
    let countFrame = 0;
    let counted = false;
    const revealed = element.querySelectorAll<HTMLElement>('[data-reveal]');
    let observer: IntersectionObserver | undefined;

    const measure = () => {
      element.style.setProperty('--history-header-height', `${Math.max(0, header?.getBoundingClientRect().bottom ?? 0)}px`);
      element.style.setProperty('--history-subnav-height', `${subnav.current?.offsetHeight ?? 70}px`);
      element.style.setProperty('--history-chips-height', `${chips.current?.offsetHeight ?? 66}px`);
    };
    const updateProgress = () => {
      scrollFrame = 0;
      measure();
      const list = timeline.current;
      if (!list) return;
      const bounds = list.getBoundingClientRect();
      const readingLine = window.innerHeight * 0.55;
      const progress = Math.max(0, Math.min(1, (readingLine - bounds.top) / (bounds.height || 1)));
      list.style.setProperty('--timeline-progress', String(progress));
      let current = 0;
      list.querySelectorAll<HTMLElement>('[data-milestone]').forEach((row, index) => {
        const dot = row.querySelector<HTMLElement>('[data-dot]');
        const dotBounds = dot?.getBoundingClientRect();
        const reached = !!dotBounds && dotBounds.top + dotBounds.height / 2 <= readingLine;
        row.dataset.reached = String(reached);
        if (reached) current = index;
      });
      setActive(previous => previous === current ? previous : current);
    };
    const onScroll = () => { if (!scrollFrame) scrollFrame = requestAnimationFrame(updateProgress); };
    const finishCount = () => { cancelAnimationFrame(countFrame); setCount(years); counted = true; };
    const startCount = () => {
      if (counted) return;
      counted = true;
      if (media.matches) { setCount(years); return; }
      setCount(0);
      const start = performance.now();
      const tick = (now: number) => {
        const progress = Math.min((now - start) / 1400, 1);
        setCount(Math.round(years * (1 - Math.pow(1 - progress, 3))));
        if (progress < 1) countFrame = requestAnimationFrame(tick);
      };
      countFrame = requestAnimationFrame(tick);
    };
    const showAll = () => {
      revealed.forEach(target => target.dataset.visible = 'true');
      finishCount();
      observer?.disconnect();
    };
    if (media.matches || typeof IntersectionObserver === 'undefined') showAll();
    else {
      revealed.forEach(target => target.dataset.visible = 'false');
      observer = new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        (entry.target as HTMLElement).dataset.visible = 'true';
        observer?.unobserve(entry.target);
        if (entry.target.hasAttribute('data-facts')) startCount();
      }), { threshold: 0.12 });
      revealed.forEach(target => observer?.observe(target));
    }
    const onMotionChange = () => { if (media.matches) showAll(); };
    const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onScroll) : null;
    [header, subnav.current, chips.current, timeline.current].forEach(target => { if (target) resize?.observe(target); });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    media.addEventListener('change', onMotionChange);
    updateProgress();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      media.removeEventListener('change', onMotionChange);
      resize?.disconnect(); observer?.disconnect();
      cancelAnimationFrame(scrollFrame); cancelAnimationFrame(countFrame);
    };
  }, [events, years]);

  function jumpToYear(event: MouseEvent<HTMLAnchorElement>, index: number) {
    // Keep the existing page route; each anchor targets a real milestone ID.
    event.preventDefault();
    const target = document.getElementById(`history-milestone-${index}`);
    if (!target) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ block: 'start', behavior: reduced ? 'instant' : 'smooth' });
    window.history.replaceState(window.history.state, '', `#history-milestone-${index}`);
    target.focus({ preventScroll: true });
  }

  return <div ref={root} className={styles.history}>
    <div className={styles.hero}><div className={styles.container}>
      <p className={styles.breadcrumb}><Link to="/">Home</Link> / About / Brief history</p>
      <h1>Brief history</h1>
      <p className={styles.intro}>From a separate municipality in 1733 to today: the key moments in Talibon's story.</p>
      <p className={styles.byline}>By {author}</p>
    </div></div>
    <nav ref={subnav} className={styles.subnav} aria-label="About Talibon"><div className={styles.navInner}>
      {ABOUT_NAV_LINKS.map((link, index) => <NavLink to={link.href} end key={link.href}>{labels[index]}</NavLink>)}
    </div></nav>
    <section className={styles.band} aria-labelledby="history-facts-heading"><div className={styles.container}>
      <h2 id="history-facts-heading" className={styles.srOnly}>Quick facts</h2>
      <div className={styles.facts} data-reveal data-facts>
        <div className={styles.card}><strong className={styles.number}>1733</strong><p>Became a separate municipality from Inabanga</p></div>
        <div className={styles.card}><strong className={styles.number} aria-label={String(years)}><span aria-hidden="true" data-history-count>{count}</span></strong><p>years of history</p></div>
        <div className={styles.card}><strong className={`${styles.number} ${styles.name}`}>Nicolas Calagan</strong><p>First mayor of Talibon</p></div>
      </div>
    </div></section>
    <section className={`${styles.band} ${styles.tint} ${styles.timelineSection}`} aria-labelledby="history-timeline-heading"><div className={styles.container}>
      <h2 id="history-timeline-heading">Timeline</h2><p className={styles.lead}>Key moments in Talibon's history. Scroll to follow the story.</p>
      {events.length > 0 ? <>
        <nav ref={chips} className={styles.yearNav} aria-label="Jump to a year">
          {events.map((milestone, index) => <a key={index} href={`#history-milestone-${index}`} aria-current={active === index ? 'true' : undefined} onClick={event => jumpToYear(event, index)}>{milestone.year}</a>)}
        </nav>
        <ol ref={timeline} className={styles.timeline} style={{ '--timeline-progress': 0 } as CSSProperties}>
          {events.map((milestone, index) => <li key={index} id={`history-milestone-${index}`} tabIndex={-1} className={styles.milestone} data-milestone data-reveal data-side={index % 2 === 0 ? 'left' : 'right'}>
            <div className={styles.milestoneHeading}>
              <span className={styles.year} aria-hidden="true">{milestone.year}</span>
              <h3><span className={styles.srOnly}>{milestone.year}: </span>{titles[milestone.title] ?? milestone.title}</h3>
            </div>
            <span className={styles.dot} data-dot aria-hidden="true" />
            <div className={`${styles.card} ${styles.storyCard}`}><p>{milestone.description}</p></div>
          </li>)}
        </ol>
      </> : <p className={styles.empty}>No timeline milestones are available at this time.</p>}
    </div></section>
    <section className={styles.band} aria-labelledby="history-leaders-heading"><div className={styles.container} data-reveal>
      <h2 id="history-leaders-heading">Leaders in the story</h2><p className={styles.lead}>Two names from Talibon's timeline.</p>
      <div className={styles.leaders}>{leaders.map(leader => <div className={`${styles.card} ${styles.leader}`} key={leader.name}>
        <span className={styles.avatar} aria-hidden="true">{leader.initials}</span><h3>{leader.name}</h3><p>{leader.description}</p>
      </div>)}</div>
      <Link className={styles.mayorsLink} to="/about/mayors">See the full list of mayors</Link>
    </div></section>
    <section className={`${styles.band} ${styles.tint}`} aria-labelledby="history-explore-heading"><div className={styles.container} data-reveal>
      <h2 id="history-explore-heading">Keep exploring</h2><p className={styles.lead}>More about Talibon.</p>
      <div className={styles.explore}>{[['Brief profile', 'Where Talibon is', '/about/profile'], ['List of mayors', "Talibon's leaders", '/about/mayors'], ['Official seal', 'The meaning behind it', '/about/seal']].map(([title, description, href]) => <Link className={`${styles.card} ${styles.exploreLink}`} to={href} key={href}><div><h3>{title}</h3><p>{description}</p></div><ChevronRight aria-hidden="true" size={22} /></Link>)}</div>
    </div></section>
  </div>;
}
