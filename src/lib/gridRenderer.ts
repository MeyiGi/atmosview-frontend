/**
 * lib/gridRenderer.ts
 *
 * Coordinates async pixel rendering via a Web Worker.
 *
 * KEY CHANGE — AUTO-SCALING:
 *   Instead of using fixed meteorological ranges (which cause uniform single-colour
 *   overlays when the actual data has a small spread), we compute the p2/p98
 *   percentile of each grid's actual values and use that as vMin/vMax.
 *   wind_direction is the only exception (it needs a fixed 0–360 range).
 *
 * Unit normalisation (K→°C, Pa→hPa) is applied when flattenGrid is first called.
 */

import type { WeatherGridData } from "@/types/api";
import { COLORMAPS }    from "@/lib/colormaps";
import { COLOR_SCALES } from "@/lib/constants/variables";
import type { RenderJob } from "./grid.worker";

export interface LeafletMapLike {
  containerPointToLatLng(pt: { x: number; y: number }): { lat: number; lng: number };
}

// ─── Worker pool ──────────────────────────────────────────────────────────────

let _worker:   Worker | null = null;
let _jobId     = 0;

const _pending = new Map<number, {
  physW: number; physH: number;
  onDone:  (d: ImageData) => void;
  onError: (m: string)    => void;
}>();

function getWorker(): Worker {
  if (_worker) return _worker;
  _worker = new Worker(new URL("./grid.worker.ts", import.meta.url));
  _worker.onmessage = (e: MessageEvent) => {
    const { id, buffer, error } = e.data as { id: number; buffer?: ArrayBuffer; error?: string };
    const entry = _pending.get(id);
    if (!entry) return;
    _pending.delete(id);
    if (error) { entry.onError(error); return; }
    if (buffer) {
      const arr  = new Uint8ClampedArray(buffer);
      const data = new ImageData(arr, entry.physW, entry.physH);
      entry.onDone(data);
    }
  };
  _worker.onerror = (e) => console.error("[grid.worker]", e.message);
  return _worker;
}

export function resetWorker(): void {
  _worker?.terminate();
  _worker = null;
  _pending.clear();
}

// ─── Unit normalisation ───────────────────────────────────────────────────────
// Detect raw GRIB units and convert to display units in-place on the flat array.

function normaliseFlatInPlace(flat: Float32Array, colorScaleKey: string): void {
  let sample = NaN;
  for (let i = 0; i < flat.length; i++) {
    if (!isNaN(flat[i])) { sample = flat[i]; break; }
  }
  if (isNaN(sample)) return;

  if (colorScaleKey === "temperature" && sample > 100) {
    for (let i = 0; i < flat.length; i++) if (!isNaN(flat[i])) flat[i] -= 273.15;
  } else if (colorScaleKey === "pressure" && sample > 10_000) {
    for (let i = 0; i < flat.length; i++) if (!isNaN(flat[i])) flat[i] /= 100;
  }
}

// ─── Auto-scaling: p2 / p98 percentile ───────────────────────────────────────
//
// Using the actual data range (not a fixed meteorological range) ensures
// that every variable shows its full colour gradient regardless of how
// small the real spread is.
//
// wind_direction is excluded because 0–360 is meaningful and wraps around.

const FIXED_RANGE_KEYS = new Set(["wind_direction"]);

export function computeAutoRange(flat: Float32Array, colorScaleKey: string): [number, number] {
  // Wind direction must stay fixed 0–360
  const scale = COLOR_SCALES[colorScaleKey];
  if (FIXED_RANGE_KEYS.has(colorScaleKey) || !scale) {
    return scale ? scale.range : [0, 1];
  }

  // Collect finite values
  const valid: number[] = [];
  for (let i = 0; i < flat.length; i++) {
    const v = flat[i];
    if (!isNaN(v) && isFinite(v)) valid.push(v);
  }
  if (valid.length === 0) return scale.range;

  valid.sort((a, b) => a - b);
  const n   = valid.length;
  const lo  = valid[Math.floor(n * 0.02)];
  const hi  = valid[Math.min(Math.ceil(n * 0.98), n - 1)];

  if (lo === hi) return [lo - 1, lo + 1];

  // 5% margin on each side so the gradient isn't clipped at the very edge
  const margin = (hi - lo) * 0.05;
  return [lo - margin, hi + margin];
}

// ─── Flatten & cache ──────────────────────────────────────────────────────────

type GridWithCache = WeatherGridData & {
  _flat?:          Float32Array;
  _normalised?:    boolean;
  _colorScaleKey?: string;
  _autoRange?:     [number, number];
};

function flattenGrid(grid: WeatherGridData): Float32Array {
  const rows = grid.lats.length;
  const cols = grid.lons.length;
  const flat = new Float32Array(rows * cols);
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const v = grid.values[i]?.[j];
      flat[i * cols + j] = v == null ? NaN : v;
    }
  }
  return flat;
}

function getFlat(grid: GridWithCache, colorScaleKey: string): Float32Array {
  if (!grid._flat) {
    grid._flat = flattenGrid(grid);
  }
  if (!grid._normalised || grid._colorScaleKey !== colorScaleKey) {
    normaliseFlatInPlace(grid._flat, colorScaleKey);
    grid._normalised    = true;
    grid._colorScaleKey = colorScaleKey;
    grid._autoRange     = undefined; // invalidate cached range
  }
  return grid._flat;
}

// ─── Coarse projection grid ───────────────────────────────────────────────────

const STEP = 8;

function buildCoarseGrid(map: LeafletMapLike, physW: number, physH: number, dpr: number, step: number) {
  const coarseW = Math.ceil(physW / step) + 1;
  const coarseH = Math.ceil(physH / step) + 1;
  const lats    = new Float32Array(coarseW * coarseH);
  const lons    = new Float32Array(coarseW * coarseH);

  for (let cy = 0; cy < coarseH; cy++) {
    for (let cx = 0; cx < coarseW; cx++) {
      const { lat, lng } = map.containerPointToLatLng({
        x: (cx * step) / dpr,
        y: (cy * step) / dpr,
      });
      lats[cy * coarseW + cx] = lat;
      lons[cy * coarseW + cx] = lng;
    }
  }
  return { coarseLats: lats, coarseLons: lons, coarseW, coarseH };
}

// ─── Public render function ───────────────────────────────────────────────────

export function renderGridAsync(
  grid:          WeatherGridData,
  map:           LeafletMapLike,
  colorScaleKey: string,
  opacity:       number,
  physW:         number,
  physH:         number,
  dpr:           number,
  onDone:        (d: ImageData) => void,
  onError:       (m: string)    => void
): void {
  const lut   = COLORMAPS[colorScaleKey];
  const scale = COLOR_SCALES[colorScaleKey];
  if (!lut || !scale) { onError(`Unknown colormap: ${colorScaleKey}`); return; }

  const g = grid as GridWithCache;

  // Flatten + normalise units (cached after first call)
  const flat = getFlat(g, colorScaleKey);

  // Auto-scale range from actual data (cached per data load)
  if (!g._autoRange) {
    g._autoRange = computeAutoRange(flat, colorScaleKey);
  }
  const [vMin, vMax] = g._autoRange;

  const { coarseLats, coarseLons, coarseW, coarseH } =
    buildCoarseGrid(map, physW, physH, dpr, STEP);

  const valuesFlat = new Float32Array(flat); // copy for transfer
  const id         = ++_jobId;

  _pending.set(id, { physW, physH, onDone, onError });

  const job: RenderJob = {
    id,
    coarseLats, coarseLons, coarseW, coarseH, step: STEP,
    lats:        Array.from(grid.lats),
    lons:        Array.from(grid.lons),
    valuesFlat,
    rows:        grid.lats.length,
    cols:        grid.lons.length,
    vMin,
    vMax,
    lut:         new Uint8Array(lut),
    alpha:       Math.min(1, Math.max(0, opacity)),
    physW, physH,
    isPrecip:    colorScaleKey === "precipitation",
  };

  getWorker().postMessage(job, [
    coarseLats.buffer,
    coarseLons.buffer,
    valuesFlat.buffer,
  ]);
}

// ─── Point query (hover tooltip) ─────────────────────────────────────────────

function bisect(arr: readonly number[], v: number): number {
  let lo = 0, hi = arr.length - 1;
  while (lo < hi) { const m = (lo+hi+1)>>1; if (arr[m]<=v) lo=m; else hi=m-1; }
  return lo;
}

export function queryGridPoint(grid: WeatherGridData, lat: number, lon: number): number | null {
  const g = grid as GridWithCache;
  const { lats, lons } = g;
  if (!g._colorScaleKey) return null;
  if (lat < lats[0] || lat > lats[lats.length-1] || lon < lons[0] || lon > lons[lons.length-1]) return null;

  const flat = getFlat(g, g._colorScaleKey);
  const cols = lons.length;
  const i0   = Math.min(bisect(lats, lat), lats.length-2);
  const j0   = Math.min(bisect(lons, lon), lons.length-2);

  const v00=flat[i0*cols+j0], v01=flat[i0*cols+(j0+1)];
  const v10=flat[(i0+1)*cols+j0], v11=flat[(i0+1)*cols+(j0+1)];
  if (isNaN(v00)||isNaN(v01)||isNaN(v10)||isNaN(v11)) return null;

  const dLat = lats[i0+1]===lats[i0] ? 0 : (lat-lats[i0])/(lats[i0+1]-lats[i0]);
  const dLon = lons[j0+1]===lons[j0] ? 0 : (lon-lons[j0])/(lons[j0+1]-lons[j0]);

  return v00*(1-dLat)*(1-dLon) + v10*dLat*(1-dLon) + v01*(1-dLat)*dLon + v11*dLat*dLon;
}

// ─── Formatting ───────────────────────────────────────────────────────────────

export function formatGridValue(value: number, unit: string): string {
  switch (unit) {
    case "kg/kg": return value.toExponential(2);
    case "°":     return `${Math.round(((value%360)+360)%360)}°`;
    case "hPa":   return `${value.toFixed(1)} hPa`;
    case "mm":    return `${value.toFixed(1)} mm`;
    case "m/s":   return `${value.toFixed(1)} m/s`;
    case "°C":    return `${value.toFixed(1)}°C`;
    default:      return `${value.toFixed(2)} ${unit}`;
  }
}

export function degreesToCompass(deg: number): string {
  const d = ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"];
  return d[Math.round(((deg%360)+360)%360/22.5)%16];
}
