import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight, Newspaper } from 'lucide-react';
import { listPublic, type PublicNews, type Listing } from '../services/publicApi';
import { usePublicResource } from '../hooks/usePublicResource';
import { pageNumber } from '../components/PublicContent';
import styles from './NewsCategoryPage.module.css';

const categories: Record<string, string> = { articles: 'ARTICLE', updates: 'UPDATE', announcements: 'ANNOUNCEMENT', advisories: 'ADVISORY', notices: 'NOTICE' };
const categoryLinks = [
  { name: 'All news', href: '/news', code: '' }, { name: 'Articles', href: '/news/articles', code: 'ARTICLE' },
  { name: 'Updates', href: '/news/updates', code: 'UPDATE' }, { name: 'Announcements', href: '/news/announcements', code: 'ANNOUNCEMENT' },
  { name: 'Advisories', href: '/news/advisories', code: 'ADVISORY' }, { name: 'Events', href: '/news/events', code: 'EVENT' },
];
function categoryLabel(value: string) { return categoryLinks.find(item => item.code === value)?.name ?? (value === 'NOTICE' ? 'Notices' : value); }
function dateNumber(value: string) { const number = Date.parse(value); return Number.isFinite(number) ? number : 0; }
function StoryDate({ value }: { value: string }) {
  if (!value || !Number.isFinite(Date.parse(value))) return null;
  return <time dateTime={value}>{new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'Asia/Shanghai' }).format(new Date(value))}</time>;
}
function StoryImage({ item, featured = false }: { item: PublicNews; featured?: boolean }) {
  const [failed, setFailed] = useState<string>();
  return <div className={`${styles.image} ${featured ? styles.featuredImage : ''}`} data-news-image>
    {item.image_url && item.image_url !== failed && <img src={item.image_url} alt={item.image_alt || item.title} loading={featured ? 'eager' : 'lazy'} onError={() => setFailed(item.image_url!)} />}
  </div>;
}
function NewsSkeletons() {
  return <div className={styles.skeletons} role="status" aria-label="Loading news">
    <span className={styles.srOnly}>Loading stories</span>
    <div className={`${styles.featured} ${styles.featuredSkeleton}`} aria-hidden="true"><div className={styles.skeletonImage} /><div className={styles.featuredCopy}><span /><span /><span /><span /></div></div>
    <div className={styles.grid} aria-hidden="true">{[0, 1, 2].map(index => <div key={index} className={styles.storySkeleton}><div className={styles.skeletonImage} /><div><span /><span /><span /></div></div>)}</div>
  </div>;
}

export default function NewsCategoryPage() {
  const { category } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const page = pageNumber(params.get('page'));
  const q = (params.get('q') || '').slice(0, 100).trim();
  const filter = category ? categories[category] : '';
  // Preserve the existing API, category mapping, search parameters and page size.
  const resource = usePublicResource(useCallback((signal: AbortSignal) =>
    category && !filter ? Promise.resolve({ data: [], pagination: { page, limit: 12, total: 0, totalPages: 0 } }) :
      listPublic<PublicNews>('news', { page, limit: 12, q, category: filter || '' }, signal), [page, q, filter, category]));
  const scope = `${category || ''}\u0000${q}`;
  const [loaded, setLoaded] = useState<{ scope: string; pages: Record<number, Listing<PublicNews>> }>({ scope, pages: {} });
  const [sort, setSort] = useState('newest');
  useEffect(() => {
    if (resource.loading || resource.error || !resource.data) return;
    const response = resource.data;
    setLoaded(previous => ({ scope, pages: { ...(previous.scope === scope ? previous.pages : {}), [page]: response } }));
    // Cache only completed resource responses. A URL change alone must not cache
    // the previous response under the next query/page while the hook starts loading.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resource.data, resource.loading, resource.error]);
  const current = loaded.scope === scope ? loaded.pages[page] : undefined;
  const lastLoaded = loaded.scope === scope ? loaded.pages[Math.max(0, ...Object.keys(loaded.pages).map(Number).filter(number => number <= page))] : undefined;
  const stories = useMemo(() => {
    if (loaded.scope !== scope) return [];
    const unique = new Map<string, PublicNews>();
    Object.keys(loaded.pages).map(Number).filter(number => number <= page).sort((a, b) => a - b).forEach(number => loaded.pages[number].data.forEach(item => unique.set(item.id, item)));
    return [...unique.values()];
  }, [loaded, scope, page]);
  const ordered = useMemo(() => [...stories].sort((a, b) => sort === 'oldest' ? dateNumber(a.date) - dateNumber(b.date) : dateNumber(b.date) - dateNumber(a.date)), [stories, sort]);
  const busy = resource.loading || (!resource.error && !current);
  const total = (current ?? lastLoaded)?.pagination.total ?? 0;
  const filtered = !!q || !!category || page > 1;
  const nothingPublished = !busy && !resource.error && total === 0 && !filtered;
  const featured = ordered[0];
  const sampleData = stories.some(item => Reflect.get(item, 'is_sample') === true || Reflect.get(item, 'is_placeholder') === true);
  const counts = new Map<string, number>();
  stories.forEach(item => counts.set(item.category, (counts.get(item.category) ?? 0) + 1));
  const changeCategory = (href: string) => navigate(`${href}${q ? `?q=${encodeURIComponent(q)}` : ''}`);
  const clearFilters = () => navigate('/news');

  return <main className={styles.page}>
    <div className={styles.hero}>
      <div className={`${styles.container} ${styles.heroGrid}`}>
        <div>
          <nav aria-label="Breadcrumb" className={styles.breadcrumb}><Link to="/">Home</Link><span aria-hidden="true"> / </span><span aria-current="page">News &amp; Updates</span></nav>
          <h1>News &amp; Updates</h1>
          <p className={styles.intro}>Official announcements, advisories, and stories from the Municipality of Talibon, all in one place.</p>
          <form key={`${category}-${q}`} role="search" className={styles.search} onSubmit={event => {
            event.preventDefault();
            const term = String(new FormData(event.currentTarget).get('q') || '').trim();
            setParams(term ? { q: term } : {});
          }}>
            <label htmlFor="news-query" className={styles.srOnly}>Search news</label>
            <input id="news-query" name="q" type="search" maxLength={100} defaultValue={q} placeholder="Search news, advisories, events" />
            <button type="submit">Search</button>
          </form>
        </div>
        <div className={styles.illustration} aria-hidden="true">
          <div className={styles.paper}>
            <div className={styles.paperHeader}><span>T</span>Municipality of Talibon</div>
            <div className={styles.paperBody}><span className={styles.latest}>Latest</span><strong>News &amp; Updates</strong><div className={styles.paperImage} /><i /><i /></div>
            <div className={styles.paperFooter}><span>Official publication</span><span>Updated daily</span></div>
          </div>
        </div>
      </div>
    </div>
    {!nothingPublished && <div className={styles.toolbar}><div className={`${styles.container} ${styles.toolbarInner}`}>
      <div role="group" aria-label="News categories; counts reflect loaded stories" className={styles.filters}>
        {categoryLinks.map(link => <button key={link.href} type="button" aria-pressed={link.code ? filter === link.code : !category} onClick={() => changeCategory(link.href)}>{link.name} <span>{link.code ? counts.get(link.code) ?? 0 : stories.length}</span></button>)}
        {category === 'notices' && <button type="button" aria-pressed onClick={() => changeCategory('/news/notices')}>Notices <span>{counts.get('NOTICE') ?? 0}</span></button>}
      </div>
      <label className={styles.sort}><span className={styles.srOnly}>Sort stories</span><select aria-label="Sort stories" value={sort} onChange={event => setSort(event.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></label>
    </div></div>}
    <div className={`${styles.results} ${nothingPublished ? styles.emptyBand : ''}`}>
      <div className={styles.container}>
        {resource.error ? <div className={styles.emptyPanel} role="alert"><h2>News is temporarily unavailable</h2><p>{resource.error}</p><button className={styles.outline} type="button" onClick={resource.retry}>Try again</button></div> : busy && !stories.length ? <NewsSkeletons /> : nothingPublished ? <section className={styles.emptyPanel} aria-labelledby="news-empty-heading"><span className={styles.iconTile}><Newspaper size={30} aria-hidden="true" /></span><h2 id="news-empty-heading">No news published yet</h2><p>New announcements, advisories, and events from the municipality will appear here once they are published.</p><Link className={styles.outline} to="/">Back to home</Link></section> : <>
          <p className={styles.resultMeta} aria-live="polite" aria-atomic="true">{sampleData && <span className={styles.sample}>Sample data</span>}Showing {ordered.length} of {total} stories</p>
          {!featured ? <section className={styles.emptyPanel} aria-labelledby="news-no-matches"><span className={styles.iconTile}><Newspaper size={30} aria-hidden="true" /></span><h2 id="news-no-matches">No stories match your search</h2><p>Try another search or category.</p><button type="button" className={styles.outline} onClick={clearFilters}>Clear filters</button></section> : <>
            <article className={styles.featured} aria-labelledby="news-featured-title">
              <StoryImage key={featured.id} item={featured} featured />
              <div className={styles.featuredCopy}><span className={styles.tag}>{categoryLabel(featured.category)}</span><h2 id="news-featured-title">{featured.title}</h2><p className={styles.featuredSummary}>{featured.summary}</p>
                <div className={styles.date}><StoryDate value={featured.date} /><span>· {Math.max(1, Math.ceil(((featured.content || '') + ' ' + (featured.summary || '')).trim().split(/\s+/).filter(Boolean).length / 200))} min read</span></div>
                <Link className={styles.outline} to={`/news/view/${encodeURIComponent(featured.id)}`} aria-label={`Read story: ${featured.title}`}>Read story <ArrowRight size={17} aria-hidden="true" /></Link>
              </div>
            </article>
            <div className={styles.grid}>
              {ordered.slice(1).map(item => <Link key={item.id} className={styles.story} to={`/news/view/${encodeURIComponent(item.id)}`} aria-label={item.title}>
                <StoryImage item={item} /><div className={styles.storyBody}><span className={styles.tag}>{categoryLabel(item.category)}</span><h3>{item.title}</h3><p>{item.summary}</p><div className={styles.date}><StoryDate value={item.date} /></div></div>
              </Link>)}
            </div>
          </>}
          {busy && stories.length > 0 && <div className={styles.loadingMore} role="status">Loading more stories…</div>}
          {current && page < current.pagination.totalPages && <div className={styles.more}><button type="button" className={styles.outline} disabled={busy} onClick={() => setParams({ ...(q ? { q } : {}), page: String(page + 1) })}>Load more stories</button></div>}
        </>}
      </div>
    </div>
  </main>;
}
