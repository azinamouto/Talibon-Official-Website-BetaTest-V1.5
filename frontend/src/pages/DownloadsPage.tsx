import { useEffect, useState } from 'react';
import { formsApi, type DownloadableForm } from '../services/api';
import DownloadsContent from './downloads/DownloadsContent';
export interface DownloadItem {
  id: string | number;
  title: string;
  url: string;
  category: string;
  fileSize?: string;
  fileType?: 'PDF' | 'DOCX' | 'XLSX' | 'ZIP';
}

function downloadableItem(item: DownloadableForm): DownloadItem | null {
  const url = item.file_url || item.url;
  if (!url || url.trim() === '#' || !item.title.trim()) return null;
  try {
    const parsed = new URL(url, window.location.origin);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const extension = parsed.pathname.split('.').pop()?.toUpperCase();
    const fileType = ['PDF', 'DOCX', 'XLSX', 'ZIP'].includes(extension || '')
      ? extension as DownloadItem['fileType']
      : undefined;
    return {
      id: item.id,
      title: item.title,
      url,
      category: item.category || 'General',
      fileSize: item.file_size || undefined,
      fileType,
    };
  } catch {
    return null;
  }
}

export default function DownloadsPage() {
  const [downloads, setDownloads] = useState<DownloadItem[]>([]);
  const [records, setRecords] = useState<DownloadableForm[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(false);
    const fetchDownloads = async () => {
      try {
        const files = await formsApi.getDownloadablePage(page,controller.signal);
        if (!controller.signal.aborted) {
          setDownloads(files.data.map(downloadableItem).filter((item): item is DownloadItem => item !== null));
          setRecords(files.data);
          setHasMore(files.hasMore);
        }
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    void fetchDownloads();
    return () => controller.abort();
  }, [page]);

  return <DownloadsContent downloads={downloads} records={records} loading={loading} error={error} page={page} hasMore={hasMore} onPage={setPage} />;
}
