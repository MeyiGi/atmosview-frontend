/**
 * lib/windUtils.ts
 *
 * Utilities for wind particle animation.
 *
 * Derives U/V wind components from meteorological speed + direction grids,
 * then projects them into screen-space (pixels/frame) using the current
 * Leaflet map scale. The resulting velocity field is what the particle
 * system consumes — pure screen arithmetic, no lat/lon per frame.
 */

import type { WeatherGridData } from "@/types/api";

// ─── Interfaces ───────────────────────────────────────────────────────────────

export interface LatLngToPixel {
  latLngToContainerPoint(ll: [number, number]): { x: number; y: number };
}

/**
 * Screen-space velocity field at a regular pixel grid.
 * Every FIELD_STEP pixels we store (vx, vy) in pixels-per-frame.
 */
export interface VelocityField {
  vx:        Float32Array;  // pixels/frame eastward
  vy:        Float32Array;  // pixels/frame southward (screen y increases downward)
  fieldW:    number;
  fieldH:    number;
  step:      number;
  physW:     number;
  physH:     number;
}

// ─── Constants ────────────────────────────────────────────────────────────────

/** Sample velocity at every Nth CSS pixel */
const FIELD_STEP = 12;

/** How many pixels a 1 m/s wind moves per animation frame (60fps) */
const PIXELS_PER_MS_PER_FRAME = 0.4;

// ─── Meteorological wind → U/V ────────────────────────────────────────────────

/**
 * Convert meteorological wind direction (degrees FROM which wind blows)
 * to U (eastward) and V (northward) components.
 *
 * Convention: 0° = from North → wind blows South → V < 0, U = 0
 *             90° = from East  → wind blows West  → U < 0, V = 0
 *
 * U = -speed × sin(dir_rad)
 * V = -speed × cos(dir_rad)
 */
export function windToUV(
  speedMs:   number,
  dirDeg:    number
): [number, number] {
  const rad = (dirDeg * Math.PI) / 180;
  return [
    -speedMs * Math.sin(rad),  // U (eastward positive)
    -speedMs * Math.cos(rad),  // V (northward positive)
  ];
}

// ─── Bilinear grid interpolation ─────────────────────────────────────────────

function bisect(arr: readonly number[], v: number): number {
  let lo = 0, hi = arr.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (arr[mid] <= v) lo = mid; else hi = mid - 1;
  }
  return lo;
}

function interpGrid(
  lats:   readonly number[],
  lons:   readonly number[],
  values: readonly (number | null)[][],
  lat:    number,
  lon:    number
): number {
  if (
    lat < lats[0] || lat > lats[lats.length - 1] ||
    lon < lons[0] || lon > lons[lons.length - 1]
  ) return NaN;

  const i0 = bisect(lats, lat), j0 = bisect(lons, lon);
  const i1 = Math.min(i0 + 1, lats.length - 1);
  const j1 = Math.min(j0 + 1, lons.length - 1);

  const v00 = values[i0]?.[j0], v01 = values[i0]?.[j1];
  const v10 = values[i1]?.[j0], v11 = values[i1]?.[j1];
  if (v00 == null || v01 == null || v10 == null || v11 == null) return NaN;

  const dLat = lats[i1] === lats[i0] ? 0 : (lat - lats[i0]) / (lats[i1] - lats[i0]);
  const dLon = lons[j1] === lons[j0] ? 0 : (lon - lons[j0]) / (lons[j1] - lons[j0]);

  return (
    v00 * (1 - dLat) * (1 - dLon) +
    v10 * dLat       * (1 - dLon) +
    v01 * (1 - dLat) * dLon       +
    v11 * dLat       * dLon
  );
}

// ─── Build screen-space velocity field ───────────────────────────────────────

/**
 * Project wind speed+direction grids into a coarse screen-space velocity field.
 * Called once when the map view changes or the wind data updates.
 *
 * @param dpr  devicePixelRatio — converts CSS ↔ physical pixels
 */
export function buildVelocityField(
  speedGrid: WeatherGridData,
  dirGrid:   WeatherGridData,
  map:       LatLngToPixel,
  cssW:      number,
  cssH:      number,
): VelocityField {
  const step   = FIELD_STEP;
  const fieldW = Math.ceil(cssW / step) + 1;
  const fieldH = Math.ceil(cssH / step) + 1;

  const vx = new Float32Array(fieldW * fieldH);
  const vy = new Float32Array(fieldW * fieldH);

  for (let cy = 0; cy < fieldH; cy++) {
    for (let cx = 0; cx < fieldW; cx++) {
      const cssX  = cx * step;
      const cssY  = cy * step;

      // CSS pixel → lat/lon using the Leaflet-compatible interface
      // We need lat/lon at this screen position — use inverse projection
      // We pass a pseudo-point: for field building we need containerPointToLatLng
      // but LatLngToPixel only has latLngToContainerPoint.
      // The caller must pass a richer interface or we embed lat/lon in the field.
      // Solution: accept a raw Leaflet map object typed as `any` in caller.
      const idx = cy * fieldW + cx;
      vx[idx] = 0;
      vy[idx] = 0;
    }
  }

  // Return placeholder — the real build happens in the component which has
  // full access to map.containerPointToLatLng
  return { vx, vy, fieldW, fieldH, step, physW: cssW, physH: cssH };
}

/**
 * Build velocity field using a full Leaflet map object (has both
 * containerPointToLatLng and latLngToContainerPoint).
 */
export function buildVelocityFieldFull(
  speedGrid: WeatherGridData,
  dirGrid:   WeatherGridData,
  map:       any,          // Leaflet L.Map — typed as any to avoid leaflet import here
  cssW:      number,
  cssH:      number
): VelocityField {
  const step   = FIELD_STEP;
  const fieldW = Math.ceil(cssW / step) + 1;
  const fieldH = Math.ceil(cssH / step) + 1;

  const vx = new Float32Array(fieldW * fieldH);
  const vy = new Float32Array(fieldW * fieldH);

  for (let cy = 0; cy < fieldH; cy++) {
    for (let cx = 0; cx < fieldW; cx++) {
      const px    = cx * step;
      const py    = cy * step;
      const ll    = map.containerPointToLatLng({ x: px, y: py });
      const lat   = ll.lat;
      const lon   = ll.lng;
      const idx   = cy * fieldW + cx;

      const speed = interpGrid(speedGrid.lats, speedGrid.lons, speedGrid.values, lat, lon);
      const dir   = interpGrid(dirGrid.lats,   dirGrid.lons,   dirGrid.values,   lat, lon);

      if (isNaN(speed) || isNaN(dir)) {
        vx[idx] = 0;
        vy[idx] = 0;
        continue;
      }

      const [u, v] = windToUV(speed, dir);

      // Convert m/s → screen pixels/frame
      // At a given zoom, 1 degree longitude ≈ some pixel count.
      // We project a point offset by 1° to get the pixel/degree scale.
      const pt0 = map.latLngToContainerPoint([lat, lon]);
      const pt1 = map.latLngToContainerPoint([lat, lon + 1]);
      const pxPerDeg = Math.abs(pt1.x - pt0.x);

      // Earth: ~111 km per degree lat, ~111×cos(lat) per degree lon at that lat
      // 1 m/s east = 1/111000 deg/s lon → pxPerDeg/111000 px/s east
      // At 60fps, ÷60 for px/frame. Scale for visual impact: ×PIXELS_PER_MS_PER_FRAME
      const scale = (pxPerDeg / 111_000) * PIXELS_PER_MS_PER_FRAME * 60;

      const latRad = (lat * Math.PI) / 180;
      const cosLat = Math.cos(latRad);

      vx[idx] = u * scale / cosLat;  // eastward, adjusted for cos(lat)
      vy[idx] = -v * scale;          // northward → upward → negative screen y
    }
  }

  return { vx, vy, fieldW, fieldH, step, physW: cssW, physH: cssH };
}

/**
 * Sample velocity at an arbitrary CSS-pixel position using bilinear
 * interpolation within the pre-built field.
 */
export function sampleVelocity(
  field: VelocityField,
  cssX:  number,
  cssY:  number
): [number, number] {
  const { vx, vy, fieldW, fieldH, step } = field;

  const fx = cssX / step;
  const fy = cssY / step;
  const ci = Math.min(Math.floor(fx), fieldW - 2);
  const cj = Math.min(Math.floor(fy), fieldH - 2);
  const fi = fx - ci;
  const fj = fy - cj;

  const b00 = cj * fieldW + ci;
  const b01 = cj * fieldW + (ci + 1);
  const b10 = (cj + 1) * fieldW + ci;
  const b11 = (cj + 1) * fieldW + (ci + 1);

  const sVx = (
    vx[b00] * (1 - fi) * (1 - fj) +
    vx[b01] * fi       * (1 - fj) +
    vx[b10] * (1 - fi) * fj       +
    vx[b11] * fi       * fj
  );
  const sVy = (
    vy[b00] * (1 - fi) * (1 - fj) +
    vy[b01] * fi       * (1 - fj) +
    vy[b10] * (1 - fi) * fj       +
    vy[b11] * fi       * fj
  );

  return [sVx, sVy];
}
