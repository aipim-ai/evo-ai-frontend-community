import { useCallback, useEffect, useRef, useState } from 'react';
import { contactUpdatesService } from '@/services/contacts';
import type { ContactUpdatesDay } from '@/types/contacts';

// Today's feed refreshes on its own while the page is visible.
export const UPDATES_POLL_MS = 60_000;

export interface UseContactUpdatesReturn {
  day: ContactUpdatesDay | null;
  loading: boolean;
  error: boolean;
  reload: () => Promise<void>;
}

const viewerTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

// The team's contact updates of one day (YYYY-MM-DD, the viewer's calendar).
export function useContactUpdates(date: string, live: boolean): UseContactUpdatesReturn {
  const [day, setDay] = useState<ContactUpdatesDay | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const controllerRef = useRef<AbortController | null>(null);

  const load = useCallback(
    async (quiet: boolean) => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      if (!quiet) setLoading(true);
      try {
        const result = await contactUpdatesService.listDay(date, {
          timezone: viewerTimeZone(),
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setDay(result);
        setError(false);
      } catch (err) {
        if (controller.signal.aborted) return;
        console.error('Error loading contact updates:', err);
        // A failed background refresh keeps what is on screen.
        if (!quiet) setError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    },
    [date],
  );

  useEffect(() => {
    setDay(null);
    void load(false);
    return () => controllerRef.current?.abort();
  }, [load]);

  useEffect(() => {
    if (!live) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') void load(true);
    }, UPDATES_POLL_MS);
    return () => window.clearInterval(id);
  }, [live, load]);

  const reload = useCallback(() => load(false), [load]);
  return { day, loading, error, reload };
}
