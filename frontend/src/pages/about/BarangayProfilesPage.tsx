import { useCallback } from 'react';
import { listPublic } from '../../services/publicApi';
import { usePublicResource } from '../../hooks/usePublicResource';
import BarangayProfilesContent from './barangays/BarangayProfilesContent';
import { directoryWithPublished, type BarangaySource } from './barangays/barangayPresentation';
import s from './barangays/BarangayProfilesContent.module.css';

/** Page-only alternative to the shared ContentPage's empty-array gate.
 * Reuse verified names/types and enrich them with published details. */
export default function BarangayProfilesPage() {
  const published = usePublicResource(useCallback((signal: AbortSignal) => listPublic<BarangaySource>('public-content/barangays', { page: 1, limit: 100 }, signal), []));
  const data = directoryWithPublished(published.data?.data ?? []);
  return <main className={s.shell}>
    <BarangayProfilesContent data={data} />
    {published.loading && <p className={s.feedStatus} role="status">Loading published barangay details…</p>}
    {published.error && <div className={s.feedStatus} role="status"><p>Published details are temporarily unavailable. The existing barangay directory is shown.</p><button type="button" onClick={published.retry}>Try again</button></div>}
  </main>;
}
