'use client';

// Keeps what was already loaded in memory, so going back to a page paints at
// once and refreshes behind. Lost on reload, and cleared on sign out.
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

const cache = new Map<string, unknown>();
export const clearCache = () => cache.clear();

export function useData<T>(url: string | null, refreshMs?: number) {
  const router = useRouter();
  const [state, setState] = useState<{ url: string | null; data: T | null; error: number | null }>({ url: null, data: null, error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!url) return;
    const abort = new AbortController();
    async function load() {
      try {
        const res = await fetch(url!, { signal: abort.signal });
        if (res.status === 401) {
          clearCache();
          return router.replace('/login');
        }
        if (!res.ok) return setState({ url, data: (cache.get(url!) as T) ?? null, error: res.status });
        const data = (await res.json()) as T;
        cache.set(url!, data);
        setState({ url, data, error: null });
      } catch {
        if (!abort.signal.aborted) setState({ url, data: (cache.get(url!) as T) ?? null, error: 0 });
      }
    }
    void load();
    const timer = refreshMs ? setInterval(load, refreshMs) : undefined;
    return () => {
      abort.abort();
      clearInterval(timer);
    };
  }, [url, refreshMs, version, router]);

  const current = state.url === url;
  const setData = useCallback(
    (data: T) => {
      cache.set(url!, data);
      setState({ url, data, error: null });
    },
    [url],
  );
  return {
    data: current ? state.data : url ? ((cache.get(url) as T) ?? null) : null,
    /** HTTP status of the last failure, 0 if there was no answer. */
    error: current ? state.error : null,
    setData,
    reload: useCallback(() => setVersion((v) => v + 1), []),
  };
}
