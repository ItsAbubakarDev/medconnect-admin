"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

/**
 * List filters live in the URL (?status=pending&page=2), so a filtered list can be linked to,
 * reloaded and returned to with Back. Components using this must be inside <Suspense>.
 */
export function useQueryParams() {
  const params = useSearchParams();
  const router = useRouter();

  const get = useCallback((key: string) => params.get(key) ?? "", [params]);

  /** Sets (or, with "" / null, removes) the given params. Changing a filter goes back to page 1. */
  const set = useCallback(
    (updates: Record<string, string | number | null>) => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === "") next.delete(key);
        else next.set(key, String(value));
      }
      if (!("page" in updates)) next.delete("page");
      const query = next.toString();
      router.replace(`${window.location.pathname}${query ? `?${query}` : ""}`, { scroll: false });
    },
    [params, router],
  );

  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);

  return { get, set, page };
}
