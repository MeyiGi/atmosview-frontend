/**
 * lib/api/wrf.ts
 * WRF model output API calls.
 */

import { fetchImageUrl, fetchJson } from "./client";
import type { WrfMapParams, WrfMeta, WeatherGridData } from "@/types/api";

/**
 * Fetch a WRF variable map as a blob URL (PNG — legacy/export).
 * Maps to: GET /wrf/{metric}?time=WRF_TIMESTAMP
 */
export async function fetchWrfMap({ metric, time }: WrfMapParams): Promise<string> {
  return fetchImageUrl(`/wrf/${metric}`, time ? { time } : undefined);
}

/**
 * Fetch WRF domain metadata (bounds + available timestamps).
 * Maps to: GET /wrf/meta
 */
export async function fetchWrfMeta(): Promise<WrfMeta> {
  return fetchJson<WrfMeta>("/wrf/meta");
}

/**
 * Fetch raw grid data for a WRF metric (primary path for canvas rendering).
 * Maps to: GET /wrf/{metric}/grid?time=WRF_TIMESTAMP
 */
export async function fetchWrfGrid(
  metric: string,
  time?: string
): Promise<WeatherGridData> {
  return fetchJson<WeatherGridData>(`/wrf/${metric}/grid`, time ? { time } : undefined);
}

/**
 * Fetch WRF wind direction grid (derived from U10/V10 on the backend).
 * Maps to: GET /wrf/wind_direction/grid?time=WRF_TIMESTAMP
 */
export async function fetchWrfWindDirection(time?: string): Promise<WeatherGridData> {
  return fetchJson<WeatherGridData>("/wrf/wind_direction/grid", time ? { time } : undefined);
}
