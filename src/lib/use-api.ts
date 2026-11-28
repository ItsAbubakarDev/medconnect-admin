"use client";

import { useCallback, useEffect, useState } from "react";

import { api, ApiError, messageOf } from "./api";

interface Loaded<T> {
  path: string;
  version: number;
  data: T;
}

interface Failed {
  path: string;
  version: number;
  error: unknown;
}

export interface ApiState<T> {
  /** The data for `path` (possibly from before the last reload); undefined until loaded. */
  data: T | undefined;
  /** The last data loaded for any path, e.g. the previous page of a list while the next loads. */
  previous: T | undefined;
  /** True until the current request settles. */
  loading: boolean;
  /** The current request's failure (message for display, status for 404s). */
  error: { message: string; status: number | null } | null;
  /** Fetch again (after a change); the current data stays on screen meanwhile. */
  reload: () => void;
}

/**
 * GETs `path` (null: nothing to load yet) and re-fetches when it changes or on `reload()`.
 * When the page is shown again after navigating back, the effect runs again, so the data is
 * fresh then too.
 */
export function useApi<T>(path: string | null): ApiState<T> {
  const [version, setVersion] = useState(0);
  const [loaded, setLoaded] = useState<Loaded<T> | null>(null);
  const [failed, setFailed] = useState<Failed | null>(null);

  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    api<T>(path, { signal: controller.signal }).then(
      (data) => {
        if (controller.signal.aborted) return;
        setLoaded({ path, version, data });
        setFailed(null);
      },
      (error) => {
        if (controller.signal.aborted) return;
        setFailed({ path, version, error });
      },
    );
    return () => controller.abort();
  }, [path, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  const current = (r: { path: string; version: number } | null) => r !== null && r.path === path && r.version === version;
  const failure = current(failed) ? failed!.error : null;

  return {
    data: loaded && loaded.path === path ? loaded.data : undefined,
    previous: loaded?.data,
    loading: path !== null && !current(loaded) && !failure,
    error: failure ? { message: messageOf(failure), status: failure instanceof ApiError ? failure.status : null } : null,
    reload,
  };
}
