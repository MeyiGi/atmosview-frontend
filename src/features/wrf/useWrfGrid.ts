"use client";

/**
 * features/wrf/useWrfGrid.ts
 *
 * Fetches raw WRF grid data from GET /wrf/{metric}/grid.
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { fetchWrfGrid } from "@/lib/api/wrf";
import type { WeatherGridData } from "@/types/api";

type UseWrfGridState = {
  grid:      WeatherGridData | null;
  isLoading: boolean;
  error:     string | null;
};

export type UseWrfGridReturn = UseWrfGridState & {
  refetch: () => void;
};

export function useWrfGrid(
  metric: string,
  time: string | undefined
): UseWrfGridReturn {
  const [state, setState] = useState<UseWrfGridState>({
    grid:      null,
    isLoading: false,
    error:     null,
  });

  const generationRef = useRef(0);

  const doFetch = useCallback(async () => {
    const generation = ++generationRef.current;
    setState((s) => ({ ...s, isLoading: true, error: null }));

    try {
      const grid = await fetchWrfGrid(metric, time);
      if (generation !== generationRef.current) return;
      setState({ grid, isLoading: false, error: null });
    } catch (err) {
      if (generation !== generationRef.current) return;
      const message = err instanceof Error ? err.message : "Failed to load WRF grid";
      setState((s) => ({ ...s, isLoading: false, error: message }));
    }
  }, [metric, time]);

  useEffect(() => {
    doFetch();
    return () => { generationRef.current++; };
  }, [doFetch]);

  return { ...state, refetch: doFetch };
}
