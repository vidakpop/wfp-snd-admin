"use client";

/**
 * Live-resource hook — the single state machine every wired page uses.
 *
 *  demo     no NEXT_PUBLIC_API_BASE_URL is configured: the page serves the
 *           deterministic demo registry (src/lib/demo/registry.ts) and says
 *           so honestly via the data-source chip.
 *  loading  live fetch in flight (initial mount, retry or reload) — pages
 *           show skeletons.
 *  live     data arrived from the FastAPI backend.
 *  error    fetch failed: the page shows the error + Retry banner and the
 *           demo registry below it (never a blank hole, never mixed rows).
 *           A 401 is handled in apiGet (token cleared, /sign-in redirect);
 *           while that redirect lands the resource stays in `loading`.
 *
 * Fetch lifecycle: the fetcher is held in a latest-ref so callers may pass
 * inline closures; `retry()`/`reload()` (event handlers) bump a request id
 * which re-runs the fetch effect with the fetcher as of the latest render.
 * Components whose fetcher closes over filter state must call `reload()`
 * in their filter-change handlers. In-flight responses from a superseded
 * request are discarded via the cancellation flag.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ApiError,
  DEMO_MODE,
  subscribeApiRevalidation,
} from "@/lib/api";

export type ResourcePhase = "demo" | "loading" | "live" | "error";

export interface LiveResource<T> {
  phase: ResourcePhase;
  data: T | null;
  error: ApiError | null;
  /** Re-run the live fetch (Retry banner). */
  retry: () => void;
  /** Re-run the live fetch after filter state changed (e.g. cohort filter). */
  reload: () => void;
}

function toApiError(cause: unknown): ApiError {
  if (cause instanceof ApiError) return cause;
  return new ApiError((cause as Error)?.message ?? "Unknown live-data error", 0);
}

export function useLiveResource<T>(
  fetcher: () => Promise<T>,
): LiveResource<T> {
  const fetcherRef = useRef(fetcher);

  const [phase, setPhase] = useState<ResourcePhase>(
    DEMO_MODE ? "demo" : "loading",
  );
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [requestId, setRequestId] = useState(0);

  // Keep the ref current after every render (effects are the sanctioned
  // place to write refs) so the fetch below uses the latest closure.
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  useEffect(() => {
    if (DEMO_MODE) return;
    let cancelled = false;

    fetcherRef
      .current()
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setError(null);
        setPhase("live");
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        const apiError = toApiError(cause);
        if (apiError.isUnauthorized) {
          // apiGet already cleared the token and started the /sign-in
          // redirect — hold the skeleton until the browser navigates.
          return;
        }
        setError(apiError);
        setData(null);
        setPhase("error");
      });

    return () => {
      cancelled = true;
    };
  }, [requestId]);

  const reload = useCallback(() => {
    if (DEMO_MODE) return;
    setPhase("loading");
    setRequestId((n) => n + 1);
  }, []);

  // Cache pokes (background revalidation, post-mutation invalidation):
  // re-read without a skeleton flash — fresh entries resolve from
  // memory, cleared ones go to the network. A failed re-read keeps the
  // last good render; apiGet's 401 handling owns the redirect case.
  const sync = useCallback(() => {
    if (DEMO_MODE) return;
    fetcherRef
      .current()
      .then((result) => {
        setData(result);
        setError(null);
        setPhase("live");
      })
      .catch(() => {
        /* keep the last good render */
      });
  }, []);

  useEffect(() => {
    if (DEMO_MODE) return;
    return subscribeApiRevalidation(sync);
  }, [sync]);

  return { phase, data, error, retry: reload, reload };
}
