import { useCallback } from 'react';
import { tourismApi } from '../../services/api';
import { usePublicResource } from '../../hooks/usePublicResource';
import PublishedCollections from '../../components/PublishedCollections';
import SpotsView, { type Spot } from './SpotsView';
import s from './SpotsView.module.css';

export default function TouristSpotsPage() {
  const resource = usePublicResource(useCallback(() => tourismApi.getSpots(), []));
  return <main className={s.page}>
    <SpotsView data={(resource.data ?? []) as Spot[]} loading={resource.loading} error={resource.error} onRetry={resource.retry} />
    {!resource.loading && !resource.error && !!resource.data?.length && <div className={s.galleries}><PublishedCollections category="tourism" title="Tourism galleries" /></div>}
  </main>;
}
