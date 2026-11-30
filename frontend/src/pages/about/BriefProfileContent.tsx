import { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Ship, ChevronRight } from 'lucide-react';
import { ABOUT_NAV_LINKS } from '../../data/aboutNavigation';
import s from './ProfileView.module.css';

const coordinates = '10° 09′ 06″ N, 124° 17′ 25″ E';
const labels = ['Brief profile', 'Official seal', 'Brief history', 'List of mayors', 'Vicinity map', 'Demographics', 'Location', 'Industry', 'Government services', 'Talibon hymn'];
const distances = [114.8, 49.01, 611.28];
const routes = [['Loay Interior Road, via Loboc and Carmen', 109], ['Bohol Circumferential Road, west exit', 114.8], ['Bohol Circumferential Road, east exit', 150]] as const;

export default function BriefProfileContent({ data }: { data: { content: string } }) {
  const root = useRef<HTMLDivElement>(null);
  const article = useRef<HTMLElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [enhanced, setEnhanced] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [fullHeight, setFullHeight] = useState<number>();
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [counts, setCounts] = useState(distances);
  const author = data.content.match(/^\(([^\r\n]+)\)\s*$/m)?.[1] ?? 'Yvux A. Apawan';
  const paragraphs = data.content.split(/\r?\n(?:[ \t]*\r?\n)+/).filter(p => p.length > 0);

  useEffect(() => {
    setEnhanced(true);
    const element = root.current;
    if (!element) return;
    const header = document.querySelector('header');
    const updateHeader = () => element.style.setProperty('--profile-header-height', `${header?.getBoundingClientRect().bottom ?? 0}px`);
    updateHeader();
    const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateHeader) : null;
    if (header) resize?.observe(header);
    const updateHeight = () => setFullHeight(article.current?.scrollHeight);
    const textResize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateHeight) : null;
    if (article.current) textResize?.observe(article.current);
    updateHeight();
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let observer: IntersectionObserver | undefined;
    const targets = element.querySelectorAll<HTMLElement>('[data-reveal]');
    const finish = () => { cancelAnimationFrame(frame); setCounts(distances); targets.forEach(target => target.dataset.visible = 'true'); observer?.disconnect(); };
    if (media.matches || typeof IntersectionObserver === 'undefined') finish();
    else {
      targets.forEach(target => target.dataset.visible = 'false');
      observer = new IntersectionObserver(entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        (entry.target as HTMLElement).dataset.visible = 'true';
        observer?.unobserve(entry.target);
        if (entry.target.querySelector('[data-counts]')) {
          const start = performance.now();
          const tick = (now: number) => { const progress = Math.min((now - start) / 1400, 1); setCounts(distances.map(d => d * (1 - Math.pow(1 - progress, 3)))); if (progress < 1) frame = requestAnimationFrame(tick); };
          setCounts([0, 0, 0]); frame = requestAnimationFrame(tick);
        }
      }), { threshold: 0.12 });
      targets.forEach(target => observer?.observe(target));
    }
    const onMotion = () => { if (media.matches) finish(); };
    media.addEventListener('change', onMotion);
    return () => { resize?.disconnect(); textResize?.disconnect(); observer?.disconnect(); cancelAnimationFrame(frame); clearTimeout(timer.current); media.removeEventListener('change', onMotion); };
  }, [data.content]);

  async function copyCoordinates() {
    try { await navigator.clipboard.writeText(coordinates); setCopyError(false); setCopied(true); clearTimeout(timer.current); timer.current = setTimeout(() => setCopied(false), 1600); }
    catch { setCopyError(true); }
  }

  return <div ref={root} className={s.profile}>
    <div className={s.hero}><div className={s.container}>
      <p className={s.breadcrumb}><Link to="/">Home</Link> / About / Brief profile</p>
      <h1>Brief profile</h1>
      <p className={s.intro}>Talibon, the official Seafood Capital of Bohol, in the northernmost part of the island province.</p>
      <p className={s.byline}>By {author}</p>
    </div></div>
    <nav className={s.subnav} aria-label="About Talibon"><div className={s.navInner}>{ABOUT_NAV_LINKS.map((link, index) => <NavLink key={link.href} to={link.href} end>{labels[index]}</NavLink>)}</div></nav>
    <section className={s.band} aria-labelledby="profile-glance" data-reveal><div className={s.container}>
      <h2 id="profile-glance">Talibon at a glance</h2><p className={s.lead}>A 1st class municipality in Central Visayas, Philippines.</p>
      <div className={s.stats} data-counts><div className={s.card}><strong className={s.number}>1st <small>class</small></strong><p>Municipal income class</p></div>
        {['km north of Tagbilaran City', 'km southeast of Cebu City', 'km southeast of Manila'].map((label, index) => <div className={s.card} key={label}><strong className={s.number} aria-label={String(distances[index])}><span aria-hidden="true">{counts[index].toFixed(index === 0 ? 1 : 2)}</span></strong><p>{label}</p></div>)}
      </div>
    </div></section>
    <section className={`${s.band} ${s.tint}`} aria-labelledby="profile-location" data-reveal><div className={`${s.container} ${s.locationGrid}`}>
      <div><h2 id="profile-location">Where Talibon is</h2><p className={s.lead}>Located in the northernmost part of Bohol, bounded by the Camotes Sea and four neighboring municipalities.</p>
        {/* TODO: confirm and correct latitude/longitude wording and values (footer map chip shows 10.12°N, 124.28°E) */}
        <div className={s.coordinates}><span>{coordinates}</span><button type="button" onClick={copyCoordinates}>{copied ? 'Copied' : 'Copy'}</button></div>
        <span className={s.copyStatus} role="status">{copyError ? 'Unable to copy. Select the coordinates to copy them manually.' : copied ? 'Coordinates copied.' : ''}</span>
      </div>
      <div className={s.diagram} role="list" aria-label="Talibon and its geographic boundaries">
        {[
          ['North', 'Camotes Sea', 'north'], ['West', 'Getafe', 'west'], ['East', 'Bien Unido', 'east'], ['Southwest', 'Buenavista', 'southwest'], ['South', 'Trinidad', 'south'],
        ].map(([direction, name, position]) => <div role="listitem" key={direction} className={`${s.tile} ${s[position]}`}><span>{direction}</span><strong>{name}</strong></div>)}
        <div className={s.center} role="listitem"><strong>Talibon</strong><span>Bohol</span></div>
      </div>
    </div></section>
    <section className={`${s.band} ${s.seafood}`} aria-labelledby="profile-seafood" data-reveal><div className={`${s.container} ${s.seafoodGrid}`}>
      <div><h2 id="profile-seafood">Seafood Capital of Bohol</h2><p>Its coastline has significant patches of the Danajon Bank, the only documented double barrier reef in the Philippines, teeming with bountiful natural marine resources.</p></div>
      <div className={s.photo}><img src="/images/danajon_bank.jpg" alt="Fish swimming above the coral reef at Danajon Bank" loading="lazy" width="800" height="500" /></div>
    </div></section>
    <section className={s.band} aria-labelledby="profile-travel" data-reveal><div className={s.container}>
      <h2 id="profile-travel">Getting to Talibon</h2><p className={s.lead}>Routes from Tagbilaran City, Cebu City, and Southern Leyte.</p>
      <div className={`${s.card} ${s.routePanel}`}>
        {routes.map(([label, km]) => <div className={s.route} key={label}><span>{label}</span><div className={s.track} aria-hidden="true"><span style={{ width: `${km / 150 * 100}%` }} /></div><strong>{km} km</strong></div>)}
        <p className={s.caption}>Road distances from Tagbilaran City.</p>
      </div>
      <div className={s.boats}>{[['From Cebu City', 'Directly by boat, about 4 hours (36 nautical miles).'], ['From Southern Leyte', 'By boat via Bato, from Ubay, Bohol to Bato, Leyte.']].map(([title, text]) => <div key={title} className={`${s.card} ${s.boat}`}><span className={s.icon}><Ship aria-hidden="true" size={22} /></span><div><h3>{title}</h3><p>{text}</p></div></div>)}</div>
    </div></section>
    <section className={`${s.band} ${s.tint}`} aria-labelledby="profile-full" data-reveal><div className={s.container}>
      <h2 id="profile-full">Read the full profile</h2><p className={s.lead}>The complete brief profile of Talibon.</p>
      <div id="full-profile-text" className={s.fold} data-collapsed={enhanced && !expanded} style={{ maxHeight: enhanced ? expanded ? `${fullHeight ?? 10000}px` : '300px' : undefined }}>
        <article ref={article} className={s.article} aria-label="Brief Profile text">{paragraphs.map((p, index) => <p key={index}>{p}</p>)}</article>
      </div>
      {enhanced && <button type="button" className={s.readMore} aria-expanded={expanded} aria-controls="full-profile-text" onClick={() => setExpanded(value => !value)}>{expanded ? 'Show less' : 'Read more'}</button>}
    </div></section>
    <section className={s.band} aria-labelledby="profile-explore" data-reveal><div className={s.container}>
      <h2 id="profile-explore">Keep exploring</h2><p className={s.lead}>More about Talibon.</p>
      <div className={s.explore}>{[['Brief history', 'How Talibon began', '/about/history'], ['Demographics', 'Its people', '/about/demographics'], ['Vicinity map', 'Where it sits in Bohol', '/about/vicinity']].map(([title, text, href]) => <Link to={href} className={`${s.card} ${s.exploreLink}`} key={href}><div><h3>{title}</h3><p>{text}</p></div><ChevronRight size={22} aria-hidden="true" /></Link>)}</div>
    </div></section>
  </div>;
}
