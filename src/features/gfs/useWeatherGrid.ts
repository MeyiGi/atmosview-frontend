"use client";

/**
 * features/gfs/useWeatherGrid.ts
 *
 * Fetches raw grid data from GET /weather/{variable}/grid.
 *
 * Pass variable="__skip__" to disable fetching entirely (useful when
 * conditionally fetching wind grids).
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { fetchGfsGrid } from "@/lib/api/weather";
import type { WeatherGridData } from "@/types/api";

type UseWeatherGridState = {
  grid:      WeatherGridData | null;
  isLoading: boolean;
  error:     string | null;
};

export type UseWeatherGridReturn = UseWeatherGridState & {
  refetch: () => void;
};

const SKIP_SENTINEL = "__skip__";

export function useWeatherGrid(
  variable: string,
  time: string
): UseWeatherGridReturn {
  const [state, setState] = useState<UseWeatherGridState>({
    grid: null, isLoading: false, error: null,
  });

  const generationRef = useRef(0);

  const doFetch = useCallback(async () => {
    if (!time || variable === SKIP_SENTINEL) return;

    const generation = ++generationRef.current;
    setState((s) => ({ ...s, isLoading: true, error: null }));

    try {
      const grid = await fetchGfsGrid(variable, time);
      if (generation !== generationRef.current) return;
      setState({ grid, isLoading: false, error: null });
    } catch (err) {
      if (generation !== generationRef.current) return;
      const message = err instanceof Error ? err.message : "Failed to load grid";
      setState((s) => ({ ...s, isLoading: false, error: message }));
    }
  }, [variable, time]);

  useEffect(() => {
    // Reset grid when skipping
    if (variable === SKIP_SENTINEL) {
      setState({ grid: null, isLoading: false, error: null });
      return;
    }
    doFetch();
    return () => { generationRef.current++; };
  }, [doFetch, variable]);

  return { ...state, refetch: doFetch };
}
