/**
 * lib/constants/variables.ts
 *
 * Single source of truth for all weather variable metadata.
 * Adding a new variable = add one entry here. Nothing else.
 *
 * colorScale: CSS gradient string approximating the matplotlib colormap used
 *             by the backend renderer — used for the FloatingLegend.
 * range:      Typical meteorological range for Central Asia — for legend ticks.
 */

import type { GfsVariableId, WrfMetricId } from "@/types/api";

// ─── Shared colormap gradient definitions ─────────────────────────────────────

export type ColorScale = {
  /** CSS linear-gradient stops (left = min, right = max) */
  gradient: string;
  /** Typical [min, max] for this variable in Central Asia */
  range: [number, number];
  /** Number of tick labels to show along the legend */
  ticks: number;
};

/**
 * CSS gradients approximate matplotlib colormaps used by the backend:
 * temperature  → RdBu_r (blue → white → red)
 * pressure     → viridis (purple → teal → yellow)
 * precipitation→ Blues  (white → dark-blue)
 * wind_speed   → YlOrRd (yellow → orange → red)
 * wind_dir     → HSV    (full hue cycle)
 * humidity     → GnBu   (light-green → dark-blue)
 * wind (WRF)   → YlOrRd same as wind_speed
 */
export const COLOR_SCALES: Record<string, ColorScale> = {
  temperature: {
    gradient:
      "linear-gradient(to right, #053061, #2166ac, #4393c3, #92c5de, #d1e5f0, #f7f7f7, #fddbc7, #f4a582, #d6604d, #b2182b, #67001f)",
    range: [-30, 45],
    ticks: 6,
  },
  pressure: {
    gradient:
      "linear-gradient(to right, #440154, #482878, #3e4989, #31688e, #26828e, #1f9e89, #35b779, #6ece58, #b5de2b, #fde725)",
    range: [940, 1040],
    ticks: 6,
  },
  precipitation: {
    gradient:
      "linear-gradient(to right, #f7fbff, #deebf7, #c6dbef, #9ecae1, #6baed6, #4292c6, #2171b5, #08519c, #08306b)",
    range: [0, 80],
    ticks: 5,
  },
  wind_speed: {
    gradient:
      "linear-gradient(to right, #ffffb2, #fed976, #feb24c, #fd8d3c, #fc4e2a, #e31a1c, #b10026)",
    range: [0, 30],
    ticks: 5,
  },
  wind_direction: {
    gradient:
      "linear-gradient(to right, #ff0000, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)",
    range: [0, 360],
    ticks: 5,
  },
  humidity: {
    gradient:
      "linear-gradient(to right, #f7fcf0, #e0f3db, #ccebc5, #a8ddb5, #7bccc4, #4eb3d3, #2b8cbe, #0868ac, #084081)",
    range: [0, 0.02],
    ticks: 5,
  },
  wind: {
    gradient:
      "linear-gradient(to right, #ffffb2, #fed976, #feb24c, #fd8d3c, #fc4e2a, #e31a1c, #b10026)",
    range: [0, 25],
    ticks: 5,
  },
};

// ─── GFS Variable Descriptors ─────────────────────────────────────────────────

export type GfsVariableDescriptor = {
  id: GfsVariableId;
  label: string;
  shortLabel: string;
  unit: string;
  description: string;
  accentColor: string;
  icon: "thermometer" | "gauge" | "cloud-rain" | "wind" | "navigation" | "droplets";
  colorScaleKey: string;
};

export const GFS_VARIABLES: GfsVariableDescriptor[] = [
  {
    id: "temperature",
    label: "Temperature",
    shortLabel: "Temp",
    unit: "°C",
    description: "2-metre air temperature",
    accentColor: "text-rose-400",
    icon: "thermometer",
    colorScaleKey: "temperature",
  },
  {
    id: "pressure",
    label: "Pressure",
    shortLabel: "Press",
    unit: "hPa",
    description: "Mean sea-level pressure",
    accentColor: "text-sky-400",
    icon: "gauge",
    colorScaleKey: "pressure",
  },
  {
    id: "precipitation",
    label: "Precipitation",
    shortLabel: "Precip",
    unit: "mm",
    description: "Accumulated precipitation",
    accentColor: "text-sky-300",
    icon: "cloud-rain",
    colorScaleKey: "precipitation",
  },
  {
    id: "wind_speed",
    label: "Wind Speed",
    shortLabel: "Speed",
    unit: "m/s",
    description: "10-metre wind speed magnitude",
    accentColor: "text-emerald-400",
    icon: "wind",
    colorScaleKey: "wind_speed",
  },
  {
    id: "wind_direction",
    label: "Wind Direction",
    shortLabel: "Dir",
    unit: "°",
    description: "10-metre wind direction",
    accentColor: "text-amber-400",
    icon: "navigation",
    colorScaleKey: "wind_direction",
  },
  {
    id: "humidity",
    label: "Humidity",
    shortLabel: "Humid",
    unit: "kg/kg",
    description: "Specific humidity",
    accentColor: "text-sky-300",
    icon: "droplets",
    colorScaleKey: "humidity",
  },
] as const;

export function getGfsVariable(id: GfsVariableId): GfsVariableDescriptor {
  const v = GFS_VARIABLES.find((v) => v.id === id);
  if (!v) throw new Error(`Unknown GFS variable: ${id}`);
  return v;
}

// ─── WRF Variable Descriptors ─────────────────────────────────────────────────

export type WrfVariableDescriptor = {
  id: WrfMetricId;
  label: string;
  shortLabel: string;
  unit: string;
  description: string;
  accentColor: string;
  icon: "thermometer" | "gauge" | "cloud-rain" | "wind" | "droplets";
  colorScaleKey: string;
};

export const WRF_VARIABLES: WrfVariableDescriptor[] = [
  {
    id: "temperature",
    label: "Temperature",
    shortLabel: "T2",
    unit: "°C",
    description: "WRF 2-metre temperature (T2)",
    accentColor: "text-rose-400",
    icon: "thermometer",
    colorScaleKey: "temperature",
  },
  {
    id: "pressure",
    label: "Pressure",
    shortLabel: "PSFC",
    unit: "hPa",
    description: "WRF surface pressure (PSFC)",
    accentColor: "text-sky-400",
    icon: "gauge",
    colorScaleKey: "pressure",
  },
  {
    id: "precipitation",
    label: "Precipitation",
    shortLabel: "RAIN",
    unit: "mm",
    description: "Accumulated precipitation (RAINC + RAINNC)",
    accentColor: "text-sky-300",
    icon: "cloud-rain",
    colorScaleKey: "precipitation",
  },
  {
    id: "wind",
    label: "Wind",
    shortLabel: "Wind",
    unit: "m/s",
    description: "Wind speed + direction (U10 & V10)",
    accentColor: "text-emerald-400",
    icon: "wind",
    colorScaleKey: "wind",
  },
  {
    id: "humidity",
    label: "Humidity",
    shortLabel: "Q2",
    unit: "kg/kg",
    description: "2-metre specific humidity (Q2)",
    accentColor: "text-sky-300",
    icon: "droplets",
    colorScaleKey: "humidity",
  },
] as const;

export function getWrfVariable(id: WrfMetricId): WrfVariableDescriptor {
  const v = WRF_VARIABLES.find((v) => v.id === id);
  if (!v) throw new Error(`Unknown WRF variable: ${id}`);
  return v;
}

// ─── Central Asia Bounding Box ────────────────────────────────────────────────

export const CENTRAL_ASIA_BBOX = {
  latMin: 35.0,
  latMax: 55.0,
  lonMin: 50.0,
  lonMax: 90.0,
  label: "Central Asia",
} as const;
