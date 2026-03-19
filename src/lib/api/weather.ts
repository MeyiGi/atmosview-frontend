/**
 * lib/api/weather.ts
 *
 * Unit normalisation:
 *   The backend GRIB reader returns temperature in Kelvin and pressure in Pa.
 *   We convert here so the rest of the app always receives °C and hPa.
 */

import { fetchImageUrl, fetchJson } from "./client";
import type { GfsMapParams, WeatherGridData } from "@/types/api";

export async function fetchGfsMap({ variable, time }: GfsMapParams): Promise<string> {
  return fetchImageUrl(`/weather/${variable}`, { time });
}

export async function fetchGfsGrid(variable: string, time: string): Promise<WeatherGridData> {
  const grid = await fetchJson<WeatherGridData>(`/weather/${variable}/grid`, { time });
  return normaliseUnits(variable, grid);
}

// ─── Unit normalisation ───────────────────────────────────────────────────────

function normaliseUnits(variable: string, grid: WeatherGridData): WeatherGridData {
  const sample = firstFiniteValue(grid.values);
  if (sample == null) return grid;

  if (variable === "temperature" && sample > 100) {
    // Kelvin → Celsius
    return { ...grid, values: transformValues(grid.values, v => v - 273.15) };
  }

  if (variable === "pressure" && sample > 10_000) {
    // Pascals → hPa
    return { ...grid, values: transformValues(grid.values, v => v / 100) };
  }

  return grid;
}

function firstFiniteValue(values: (number | null)[][]): number | null {
  for (const row of values) for (const v of row) if (v != null && isFinite(v)) return v;
  return null;
}

function transformValues(
  values: (number | null)[][],
  fn: (v: number) => number
): (number | null)[][] {
  return values.map(row => row.map(v => v != null ? fn(v) : null));
}
