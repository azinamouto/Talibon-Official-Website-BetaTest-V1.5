import { useCallback, useEffect, useState } from 'react';
import { Image } from 'lucide-react';
import { listPublic, publicGet, type PublicAttachment } from '../../services/publicApi';
import { usePublicResource } from '../../hooks/usePublicResource';
import DownloadsGhosts from './DownloadsGhosts';
import s from './DownloadsContent.module.css';

type Collection = { id: string; title: string; description: string; attachments: PublicAttachment[] };
type Photo = { id: string; title: string; alt_text: string; download_url: string };

export default function DownloadsPhotos() {
  const [collectionPage, setCollectionPage] = useState(1);
  const collections = usePublicResource(useCallback((signal: AbortSignal) => listPublic<Collection>('public-content/galleries', { page: collectionPage, limit: 12 }, signal), [collectionPage]));
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [state, setState] = useState('loading');
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const controller = new AbortController(); setState('loading');
    publicGet<{ data: Photo[]; hasMore: boolean }>(`media?kind=photo&page=${page}`, controller.signal)
      .then(result => { if (controller.signal.aborted) return; setPhotos(result.data); setMore(result.hasMore); setState('ready'); })
      .catch(() => { if (!controller.signal.aborted) setState('error'); });
    return () => controller.abort();
  }, [page]);

  return <section className={`${s.band} ${s.tint}`} aria-labelledby="downloads-photos"><div className={s.container} data-downloads-reveal>
    <h2 id="downloads-photos">Photos</h2><p className={s.lead}>Photo collections and published photos from the municipality.</p>
    <section aria-label="Photo collections" className={s.photoSection}>
      <h3>Photo collections</h3>
      {collections.loading ? <DownloadsGhosts kind="collections" message="Loading photo collections…" loading /> : collections.error ? <div className={s.notice} role="alert"><p>{collections.error}</p><button type="button" onClick={collections.retry}>Try again</button></div> : !collections.data?.data.length ? <DownloadsGhosts kind="collections" title="No publications" message="No publications are available in this section." /> : <div className={s.collections}>
        {collections.data.data.map(collection => {
          const photos = (collection.attachments ?? []).filter(attachment => attachment.kind === 'photo');
          const cover = photos[0];
          return <article className={`${s.card} ${s.collection}`} key={collection.id}>
            {cover ? <a href={cover.download_url} className={s.cover} aria-label={`Open ${collection.title}`}><img src={cover.preview_url} alt={cover.alt_text || collection.title} loading="lazy" width="640" height="480" /></a> : <div className={s.cover}><Image aria-hidden="true" /></div>}
            <div className={s.collectionBody}><h4>{cover ? <a href={cover.download_url}>{collection.title}</a> : collection.title}</h4><p>{photos.length} {photos.length === 1 ? 'photo' : 'photos'}</p>
              {collection.description && <p className={s.collectionDescription}>{collection.description}</p>}
              {photos.length > 0 && <details><summary>View collection photos</summary><ul>{photos.map(photo => <li key={photo.id}><a href={photo.download_url}>{photo.caption || photo.title}</a></li>)}</ul></details>}
            </div>
          </article>;
        })}
      </div>}
      {collections.data && (collections.data.pagination.totalPages > 1 || collectionPage > 1) && <nav className={s.pagination} aria-label="Photo collection pages">
        <button disabled={collectionPage <= 1} onClick={() => setCollectionPage(value => value - 1)}>Previous collections</button>
        <span>Page {collectionPage} of {collections.data.pagination.totalPages}</span>
        <button disabled={collectionPage >= collections.data.pagination.totalPages} onClick={() => setCollectionPage(value => value + 1)}>Next collections</button>
      </nav>}
    </section>
    <section aria-label="Published photo gallery" className={s.photoSection}>
      <h3>Published photos</h3>
      {state === 'loading' ? <DownloadsGhosts kind="photos" message="Loading photos…" loading /> : state === 'error' ? <p role="alert" className={s.notice}>Photos are temporarily unavailable.</p> : !photos.length ? <DownloadsGhosts kind="photos" title="No photos yet" message="No photos are currently published." /> : <div className={s.photos}>
        {photos.map(photo => <a key={photo.id} href={photo.download_url} aria-label={photo.title} className={s.thumbnail}><img src={`/api/media/${encodeURIComponent(photo.id)}/preview`} alt={photo.alt_text} loading="lazy" width="300" height="300" /></a>)}
      </div>}
      <div className={s.pagination}>
        {page > 1 && <button onClick={() => setPage(value => value - 1)}>Previous photos</button>}
        {more && state === 'ready' && <button onClick={() => setPage(value => value + 1)}>Next photos</button>}
      </div>
    </section>
  </div></section>;
}
