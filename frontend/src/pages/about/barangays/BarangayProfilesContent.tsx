import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Search, ChevronRight } from 'lucide-react';
import { profilesFrom, type BarangaySource, type BarangayProfile } from './barangayPresentation';
import BarangayProfilePanel, { ProfileSeal, ProfileType } from './BarangayProfilePanel';
import s from './BarangayProfilesContent.module.css';

function highlight(name: string, query: string): ReactNode {
  if (!query) return name;
  const result: ReactNode[] = [];
  let cursor = 0, found = name.toLowerCase().indexOf(query.toLowerCase());
  while (found >= 0) { result.push(name.slice(cursor, found), <mark key={found}>{name.slice(found, found + query.length)}</mark>); cursor = found + query.length; found = name.toLowerCase().indexOf(query.toLowerCase(), cursor); }
  result.push(name.slice(cursor)); return result;
}
export default function BarangayProfilesContent({ data }: { data: readonly BarangaySource[] }) {
  const profiles = useMemo(() => profilesFrom(Array.isArray(data) ? data : []), [data]);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [limit, setLimit] = useState(6);
  const [selected, setSelected] = useState<BarangayProfile | null>(null);
  const [origin, setOrigin] = useState<HTMLButtonElement | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const summary = useRef<HTMLDivElement>(null);
  const total = profiles.length;
  const mainland = profiles.filter(profile => profile.location === 'Mainland').length;
  const island = profiles.filter(profile => profile.location === 'Island').length;
  const [counts, setCounts] = useState([total, mainland, island]);
  const matches = profiles.filter(profile => (filter === 'All' || profile.location === filter) && profile.name.toLowerCase().includes(query.trim().toLowerCase()));
  const visible = matches.slice(0, limit);

  useEffect(() => {
    const header = document.querySelector('header');
    const measure = () => root.current?.style.setProperty('--barangay-header-height', `${Math.max(0, header?.getBoundingClientRect().bottom ?? 0)}px`);
    measure(); const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (header) resize?.observe(header);
    return () => resize?.disconnect();
  }, []);
  useEffect(() => {
    const target = summary.current;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let observer: IntersectionObserver | undefined;
    const numbers = [total, mainland, island];
    const finish = () => { cancelAnimationFrame(frame); setCounts(numbers); if (target) target.dataset.visible = 'true'; observer?.disconnect(); };
    if (media.matches || typeof IntersectionObserver === 'undefined') finish();
    else if (target) {
      target.dataset.visible = 'false';
      setCounts([0, 0, 0]);
      observer = new IntersectionObserver(entries => { if (!entries.some(entry => entry.isIntersecting)) return;
        target.dataset.visible = 'true'; observer?.disconnect();
        const start = performance.now();
        const tick = (now: number) => { const progress = Math.min((now - start) / 1300, 1); setCounts(numbers.map(number => Math.round(number * (1 - Math.pow(1 - progress, 3))))); if (progress < 1) frame = requestAnimationFrame(tick); };
        frame = requestAnimationFrame(tick);
      }, { threshold: .12 }); observer.observe(target);
    }
    const motionChange = () => { if (media.matches) finish(); };
    media.addEventListener('change', motionChange);
    return () => { observer?.disconnect(); cancelAnimationFrame(frame); media.removeEventListener('change', motionChange); };
  }, [total, mainland, island]);
  const reset = () => { setQuery(''); setFilter('All'); setLimit(6); search.current?.focus(); };
  return <div ref={root} className={s.profiles}>
    <div className={s.hero}><div className={s.container}>
      <p className={s.breadcrumb}><Link to="/">Home</Link> / Barangay profiles</p><h1>Barangay profiles</h1>
      <p className={s.intro}>Explore the barangays serving Talibon and its communities.</p>
      <div className={s.search}><Search size={21} aria-hidden="true" /><input ref={search} type="search" aria-label="Search barangays" placeholder="Search barangays" value={query} disabled={!total} onChange={event => { setQuery(event.target.value); setLimit(6); }} /></div>
    </div></div>
    <section className={s.summaryBand} aria-labelledby="barangay-summary"><div className={s.container} ref={summary} data-summary>
      <h2 id="barangay-summary" className={s.srOnly}>Barangay summary</h2>
      <div className={s.stats}>{['Barangays in Talibon', 'Mainland', 'Island'].map((label, index) => <div key={label} className={`${s.card} ${!total ? s.emptyStat : ''}`}>
        <strong className={s.number} aria-label={total ? String([total, mainland, island][index]) : 'Not yet available'}><span aria-hidden="true">{total ? counts[index] : '—'}</span></strong><p>{label}</p>
      </div>)}</div>
      {total > 0 && <><div className={s.bar} role="img" aria-label={`${mainland} mainland and ${island} island barangays`}><span className={s.mainlandSegment} style={{ width: `${mainland / total * 100}%` }} /><span className={s.islandSegment} style={{ width: `${island / total * 100}%` }} /></div><div className={s.legend}><span>Mainland {mainland}</span><span>Island {island}</span></div></>}
    </div></section>
    <div className={s.toolbar}><div className={`${s.container} ${s.chips}`} role="group" aria-label="Filter barangays">
      {(total ? ['All', 'Mainland', 'Island'] : ['All']).map(label => <button key={label} type="button" disabled={!total} aria-pressed={filter === label} onClick={() => { setFilter(label); setLimit(6); }}>{label} <span>{label === 'All' ? total : label === 'Mainland' ? mainland : island}</span></button>)}
    </div></div>
    <section className={s.directoryBand} aria-labelledby="barangay-directory"><div className={s.container}>
      <h2 id="barangay-directory" className={s.srOnly}>Barangay directory</h2>
      {total ? <><p className={s.count} aria-live="polite" aria-atomic="true">Showing {visible.length} of {total} barangays</p>
        {visible.length ? <div className={s.grid} key={`${filter}-${query}`}>
          {visible.map((profile, index) => <button type="button" key={profile.name.toLowerCase()} aria-label={`View profile of ${profile.name}`} className={`${s.card} ${s.profileCard}`} style={{ '--card-delay': `${index * 50}ms` } as CSSProperties} onClick={event => { setOrigin(event.currentTarget); setSelected(profile); }}>
            <div className={s.cardHeader}><ProfileSeal profile={profile} /><div><h3>{highlight(profile.name, query.trim())}</h3><ProfileType location={profile.location} /></div></div>
            <dl className={s.profileDetails}><div><dt>Captain</dt><dd className={profile.captain ? undefined : s.missing}>{profile.captain || 'Not yet available'}</dd></div><div><dt>Office hours</dt><dd className={profile.officeHours ? undefined : s.missing}>{profile.officeHours || 'Not yet available'}</dd></div></dl>
            <div className={s.viewProfile}>View profile<ChevronRight aria-hidden="true" size={21} /></div>
          </button>)}
        </div> : <div className={`${s.card} ${s.noResults}`}><h3>No barangays found</h3><p>No barangay matches "{query}"{filter !== 'All' ? ` in ${filter.toLowerCase()}` : ''}</p><button type="button" className={s.outline} onClick={reset}>Clear search and filters</button></div>}
        {matches.length > visible.length && <button type="button" className={`${s.outline} ${s.showMore}`} onClick={() => setLimit(value => value + 6)}>Show more</button>}
      </> : <div className={s.ghosts}><div className={s.grid} aria-hidden="true">{[0,1,2].map(index => <div key={index} className={s.ghost}><span /><div /><div /><div /></div>)}</div><div className={s.ghostMessage}><h3>No content available at this time.</h3><p>Barangay profiles will appear here once they are published.</p></div></div>}
    </div></section>
    <BarangayProfilePanel profile={selected} origin={origin} onClosed={() => setSelected(null)} />
  </div>;
}
