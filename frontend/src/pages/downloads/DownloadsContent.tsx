import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Download, FileText, Search, List, LayoutGrid, ChevronDown } from 'lucide-react';
import type { DownloadableForm } from '../../services/api';
import type { DownloadItem } from '../DownloadsPage';
import DownloadsGhosts from './DownloadsGhosts';
import DownloadsPhotos from './DownloadsPhotos';
import s from './DownloadsContent.module.css';

type RecordMetadata = DownloadableForm & { description?: string; updated_at?: string; created_at?: string; attachments?: { bytes?: number }[] };
interface Props { downloads: DownloadItem[]; records: DownloadableForm[]; loading: boolean; error: boolean; page: number; hasMore: boolean; onPage: (page: number) => void }
function highlight(text: string, query: string): ReactNode {
  if (!query) return text;
  const parts: ReactNode[] = [];
  const lower = text.toLocaleLowerCase();
  const match = query.toLocaleLowerCase();
  let cursor = 0;
  let index = lower.indexOf(match);
  while (index !== -1) {
    parts.push(text.slice(cursor, index), <mark key={index}>{text.slice(index, index + query.length)}</mark>);
    cursor = index + query.length;
    index = lower.indexOf(match, cursor);
  }
  parts.push(text.slice(cursor));
  return parts;
}
function dateValue(value?: string) { const stamp = value ? Date.parse(value) : NaN; return Number.isFinite(stamp) ? stamp : 0; }

export default function DownloadsContent({ downloads, records, loading, error, page, hasMore, onPage }: Props) {
  const root = useRef<HTMLElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [sort, setSort] = useState('newest');
  const [view, setView] = useState('list');
  const terms = query.trim();
  const metadata = useMemo(() => new Map(records.map(record => [record.id, record as RecordMetadata])), [records]);
  const categories = useMemo(() => [...new Set(downloads.map(file => file.category))], [downloads]);
  const filtered = useMemo(() => downloads.filter(file => (category === null || file.category === category) &&
    [file.title, metadata.get(file.id)?.description ?? '', file.category].some(value => value.toLocaleLowerCase().includes(terms.toLocaleLowerCase())))
    .sort((a, b) => sort === 'az' ? a.title.localeCompare(b.title) : dateValue(metadata.get(b.id)?.updated_at || metadata.get(b.id)?.created_at) - dateValue(metadata.get(a.id)?.updated_at || metadata.get(a.id)?.created_at)), [downloads, category, terms, sort, metadata]);

  useEffect(() => { if (category !== null && !categories.includes(category)) setCategory(null); }, [category, categories]);
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey || target?.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"]') || search.current?.disabled) return;
      event.preventDefault(); search.current?.focus();
    };
    document.addEventListener('keydown', keydown);
    const element = root.current;
    const header = document.querySelector('header');
    const measure = () => element?.style.setProperty('--downloads-header-height', `${Math.max(0, header?.getBoundingClientRect().bottom ?? 0)}px`);
    measure();
    const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (header) resize?.observe(header);
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const targets = element?.querySelectorAll<HTMLElement>('[data-downloads-reveal]');
    let observer: IntersectionObserver | undefined;
    const show = () => { targets?.forEach(target => target.dataset.visible = 'true'); observer?.disconnect(); };
    if (media.matches || typeof IntersectionObserver === 'undefined') show();
    else {
      targets?.forEach(target => target.dataset.visible = 'false');
      observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { (entry.target as HTMLElement).dataset.visible = 'true'; observer?.unobserve(entry.target); } }), { threshold: 0.1 });
      targets?.forEach(target => observer?.observe(target));
    }
    const motionChange = () => { if (media.matches) show(); };
    media.addEventListener('change', motionChange);
    return () => { document.removeEventListener('keydown', keydown); resize?.disconnect(); observer?.disconnect(); media.removeEventListener('change', motionChange); };
  }, []);
  const reset = () => { setQuery(''); setCategory(null); search.current?.focus(); };

  return <main ref={root} className={s.page}>
    <div className={s.hero}><div className={s.container}>
      <p className={s.breadcrumb}><Link to="/">Home</Link> / Downloadables</p><h1>Downloadables</h1>
      <p className={s.intro}>Access official forms, application documents, and informative materials from the Municipality of Talibon.</p>
      <div className={s.search}><Search size={21} aria-hidden="true" /><input ref={search} type="search" placeholder="Search forms and documents" aria-label="Search forms and documents" value={query} onChange={event => setQuery(event.target.value)} disabled={loading || error || !downloads.length} /><kbd aria-hidden="true">/</kbd></div>
    </div></div>
    <div className={s.toolbar}><div className={`${s.container} ${s.toolbarInner}`}>
      <div className={s.chips} role="group" aria-label="File categories">
        <button type="button" aria-pressed={category === null} disabled={!downloads.length || loading || error} onClick={() => setCategory(null)}>All <span>{loading || error ? 0 : downloads.length}</span></button>
        {!loading && !error && categories.map(name => <button type="button" key={name} aria-pressed={category === name} onClick={() => setCategory(name)}>{name} <span>{downloads.filter(file => file.category === name).length}</span></button>)}
      </div>
      {!loading && !error && downloads.length > 0 && <div className={s.controls}>
        <label className={s.sort}><span className={s.srOnly}>Sort files</span><select aria-label="Sort files" value={sort} onChange={event => setSort(event.target.value)}><option value="newest">Newest first</option><option value="az">A to Z</option></select><ChevronDown size={15} aria-hidden="true" /></label>
        <div className={s.toggle} role="group" aria-label="File view"><button type="button" aria-label="List view" aria-pressed={view === 'list'} onClick={() => setView('list')}><List size={20} aria-hidden="true" /></button><button type="button" aria-label="Grid view" aria-pressed={view === 'grid'} onClick={() => setView('grid')}><LayoutGrid size={18} aria-hidden="true" /></button></div>
      </div>}
    </div></div>
    <section className={s.band} aria-labelledby="downloads-files"><div className={s.container}>
      <h2 id="downloads-files" className={s.srOnly}>Files</h2>
      {loading ? <DownloadsGhosts kind="files" message="Loading downloadable files…" loading /> : error ? <p role="alert" className={s.notice}>Downloadable files are temporarily unavailable. Please try again later.</p> : !downloads.length ? <DownloadsGhosts kind="files" title="No files found" message="No downloadable files are currently published." /> : <>
        <p className={s.count} aria-live="polite" aria-atomic="true">Showing {filtered.length} of {downloads.length} files</p>
        {filtered.length ? <div className={view === 'grid' ? s.fileGrid : s.fileList} key={`${terms}-${category}-${sort}`} data-file-view={view}>
          {filtered.map((file, index) => {
            const meta = metadata.get(file.id);
            const date = meta?.updated_at || meta?.created_at;
            const bytes = meta?.attachments?.find(attachment => typeof attachment.bytes === 'number')?.bytes;
            const size = file.fileSize || (bytes !== undefined ? `${bytes.toLocaleString('en-US')} bytes` : undefined);
            return <article key={file.id} className={`${s.card} ${s.file}`} style={{ '--row-delay': `${index * 45}ms` } as CSSProperties}>
              <span className={s.badge} aria-hidden="true">{file.fileType ?? <FileText size={23} />}</span>
              <div className={s.fileBody}><h3>{highlight(file.title, terms)}</h3>{meta?.description && <p className={s.fileDescription} title={meta.description}>{highlight(meta.description, terms)}</p>}
                <div className={s.meta}><span className={s.tag}>{highlight(file.category, terms)}</span>{size && <span>{size}</span>}{dateValue(date) > 0 && <>{size && <span aria-hidden="true">·</span>}<time dateTime={date}>{new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'Asia/Shanghai' }).format(new Date(date!))}</time></>}</div>
              </div>
              <a className={s.download} href={file.url} target="_blank" rel="noopener noreferrer" aria-label={`Download ${file.title}`}><Download size={17} aria-hidden="true" />Download</a>
            </article>;
          })}
        </div> : <div className={`${s.card} ${s.noResults}`}><Search size={35} aria-hidden="true" /><h3>No files found</h3><p>No files match "{query}"{category !== null ? ` in ${category}` : ''}</p><button type="button" className={s.outline} onClick={reset}>Clear search and filters</button></div>}
      </>}
      <nav className={s.pagination} aria-label="Document pages">{page > 1 && <button onClick={() => onPage(page - 1)}>Previous documents</button>}{hasMore && !loading && !error && <button onClick={() => onPage(page + 1)}>Next documents</button>}</nav>
    </div></section>
    <DownloadsPhotos />
    <section className={s.band} aria-labelledby="downloads-resources"><div className={s.container} data-downloads-reveal>
      <h2 id="downloads-resources">Specialized resource centers</h2><p className={s.lead}>More resources from the municipality.</p>
      <div className={s.resources}>
        <article className={s.card}><h3>GAD-SDD portal</h3><p>Access comprehensive Gender and Development data, reports, and management tools for the Municipality.</p><div className={s.resourceLinks}><a href="/gad-sdd">Go to GAD-SDD</a></div></article>
        <article className={s.card}><h3>Legislative archive</h3><p>Browse and download enacted municipal ordinances, resolutions, and legislative documents.</p><div className={s.resourceLinks}><a href="/legislative/ordinances">Ordinances</a><a href="/legislative/resolutions">Resolutions</a></div></article>
      </div>
    </div></section>
  </main>;
}
