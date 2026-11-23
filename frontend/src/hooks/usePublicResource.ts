import { useEffect, useState } from 'react';

export function usePublicResource<T>(load: (signal: AbortSignal) => Promise<T>, enabled = true) {
  const [state, setState] = useState<{ data: T | null; loading: boolean; error: string | null }>({ data: null, loading: true, error: null });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    // Initial mounts already have this state. Keep retries/changed loaders fresh
    // without committing the same loading state a second time on every mount.
    setState(current => current.loading && current.data === null && current.error === null
      ? current : { data: null, loading: true, error: null });
    load(controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ data, loading: false, error: null });
    }).catch(error => {
      if (!controller.signal.aborted) setState({ data: null, loading: false, error: error?.status === 429 ? error.message : 'Unable to load content. Please try again.' });
    });
    return () => controller.abort();
  }, [load, attempt, enabled]);
  return { ...state, retry: () => setAttempt(value => value + 1) };
}
