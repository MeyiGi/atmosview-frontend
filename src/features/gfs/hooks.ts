"use client";

/**
 * features/gfs/hooks.ts
 *
 * Data-fetching hook for GFS weather maps.
 *
 * Key behaviour:
 *  - Preserves the previous imageUrl while a new fetch is in flight, so the
 *    map never goes blank between renders (the MapFetchingOverlay shows
 *    loading state on top of the old frame instead).
 *  - Race-condition safe: stale fetches are silently discarded.
 *  - Blob URLs are revoked on replacement and on unmount to prevent leaks.
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { fetchGfsMap } from "@/lib/api/weather";
import type { GfsVariableId } from "@/types/api";

type UseGfsMapState = {
  /** Current visible image URL — stays populated during subsequent fetches */
  imageUrl: string | null;
  isLoading: boolean;
  error: string | null;
};

export type UseGfsMapReturn = UseGfsMapState & {
  refetch: () => void;
};

export function useGfsMap(
  variable: GfsVariableId,
  time: string
): UseGfsMapReturn {
  const [state, setState] = useState<UseGfsMapState>({
    imageUrl: null,
    isLoading: false,
    error: null,
  });

  const prevUrlRef    = useRef<string | null>(null);
  const generationRef = useRef(0);

  const doFetch = useCallback(async () => {
    if (!time) return;

    const generation = ++generationRef.current;

    // Start loading but KEEP the existing imageUrl visible
    setState((s) => ({ ...s, isLoading: true, error: null }));

    try {
      const url = await fetchGfsMap({ variable, time });

      // Discard if a newer fetch has started
      if (generation !== generationRef.current) {
        URL.revokeObjectURL(url);
        return;
      }

      // Revoke the previous blob now that we have a new one
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
      prevUrlRef.current = url;

      setState({ imageUrl: url, isLoading: false, error: null });
    } catch (err) {
      if (generation !== generationRef.current) return;
      const message = err instanceof Error ? err.message : "Failed to load map";
      // Keep the old imageUrl on error — don't blank the map
      setState((s) => ({ ...s, isLoading: false, error: message }));
    }
  }, [variable, time]);

  useEffect(() => {
    doFetch();
    return () => { generationRef.current++; };
  }, [doFetch]);

  // Revoke final blob on unmount
  useEffect(() => {
    return () => {
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
    };
  }, []);

  return { ...state, refetch: doFetch };
}
