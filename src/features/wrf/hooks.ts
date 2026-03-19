"use client";

/**
 * features/wrf/hooks.ts
 *
 * Data-fetching hooks for WRF model output.
 * Same "preserve previous frame" pattern as the GFS hook.
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { fetchWrfMap, fetchWrfMeta } from "@/lib/api/wrf";
import type { WrfMeta, WrfMetricId } from "@/types/api";

// ─── useWrfMap ────────────────────────────────────────────────────────────────

type UseWrfMapState = {
  imageUrl: string | null;
  isLoading: boolean;
  error: string | null;
};

export type UseWrfMapReturn = UseWrfMapState & {
  refetch: () => void;
};

export function useWrfMap(
  metric: WrfMetricId,
  time: string | undefined
): UseWrfMapReturn {
  const [state, setState] = useState<UseWrfMapState>({
    imageUrl: null,
    isLoading: false,
    error: null,
  });

  const prevUrlRef    = useRef<string | null>(null);
  const generationRef = useRef(0);

  const doFetch = useCallback(async () => {
    const generation = ++generationRef.current;

    // Keep old image visible during the new fetch
    setState((s) => ({ ...s, isLoading: true, error: null }));

    try {
      const url = await fetchWrfMap({ metric, time });

      if (generation !== generationRef.current) {
        URL.revokeObjectURL(url);
        return;
      }

      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
      prevUrlRef.current = url;

      setState({ imageUrl: url, isLoading: false, error: null });
    } catch (err) {
      if (generation !== generationRef.current) return;
      const message = err instanceof Error ? err.message : "Failed to load WRF map";
      setState((s) => ({ ...s, isLoading: false, error: message }));
    }
  }, [metric, time]);

  useEffect(() => {
    doFetch();
    return () => { generationRef.current++; };
  }, [doFetch]);

  useEffect(() => {
    return () => {
      if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);
    };
  }, []);

  return { ...state, refetch: doFetch };
}

// ─── useWrfMeta ───────────────────────────────────────────────────────────────

type UseWrfMetaReturn = {
  meta: WrfMeta | null;
  isLoading: boolean;
  error: string | null;
};

export function useWrfMeta(): UseWrfMetaReturn {
  const [state, setState] = useState<UseWrfMetaReturn>({
    meta: null,
    isLoading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;

    fetchWrfMeta()
      .then((meta) => {
        if (!cancelled) setState({ meta, isLoading: false, error: null });
      })
      .catch((err) => {
        if (!cancelled) {
          const message =
            err instanceof Error ? err.message : "Failed to load WRF metadata";
          setState({ meta: null, isLoading: false, error: message });
        }
      });

    return () => { cancelled = true; };
  }, []);

  return state;
}

// ─── useWrfPlayback ───────────────────────────────────────────────────────────

export type PlaybackSpeed = 500 | 1000 | 2000;

type UseWrfPlaybackReturn = {
  isPlaying: boolean;
  speed: PlaybackSpeed;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  setSpeed: (s: PlaybackSpeed) => void;
};

/**
 * Drives automatic stepping through WRF available timestamps.
 * Calls onStep(nextIndex) at the configured interval.
 * Stops automatically at the last timestamp.
 */
export function useWrfPlayback(
  currentIndex: number,
  total: number,
  onStep: (nextIndex: number) => void,
  speed: PlaybackSpeed = 1000
): UseWrfPlaybackReturn {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSpeed, setCurrentSpeed] = useState<PlaybackSpeed>(speed);

  // Use refs to avoid stale closures in the interval callback
  const currentIndexRef = useRef(currentIndex);
  const totalRef        = useRef(total);

  useEffect(() => { currentIndexRef.current = currentIndex; }, [currentIndex]);
  useEffect(() => { totalRef.current = total; }, [total]);

  useEffect(() => {
    if (!isPlaying) return;

    const id = setInterval(() => {
      const next = currentIndexRef.current + 1;
      if (next >= totalRef.current) {
        setIsPlaying(false);
        return;
      }
      onStep(next);
    }, currentSpeed);

    return () => clearInterval(id);
  }, [isPlaying, currentSpeed, onStep]);

  // Pause when we run out of timestamps
  useEffect(() => {
    if (isPlaying && currentIndex >= total - 1) {
      setIsPlaying(false);
    }
  }, [isPlaying, currentIndex, total]);

  return {
    isPlaying,
    speed: currentSpeed,
    play:  () => setIsPlaying(true),
    pause: () => setIsPlaying(false),
    toggle: () => setIsPlaying((p) => !p),
    setSpeed: setCurrentSpeed,
  };
}
