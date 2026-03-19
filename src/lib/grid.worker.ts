/**
 * lib/grid.worker.ts
 *
 * Web Worker — pixel-rendering loop.
 *
 * Changes in this version:
 *  - EDGE FADE: pixels within the outer 4% of the data bbox get a smooth
 *    alpha fade so the overlay blends into the basemap (no hard rectangle).
 *  - PRECIP ALPHA: precipitation near zero becomes transparent so dry land
 *    shows through the satellite basemap cleanly.
 */

export type RenderJob = {
  id: number;
  coarseLats:  Float32Array;
  coarseLons:  Float32Array;
  coarseW:     number;
  coarseH:     number;
  step:        number;
  lats:        number[];
  lons:        number[];
  /** Flat row-major values array (NaN = missing) */
  valuesFlat:  Float32Array;
  rows:        number;
  cols:        number;
  vMin:        number;
  vMax:        number;
  lut:         Uint8Array;
  alpha:       number;
  physW:       number;
  physH:       number;
  /** True if this is precipitation — apply near-zero transparency */
  isPrecip:    boolean;
};

// ─── Bisect ───────────────────────────────────────────────────────────────────

function bisect(arr: readonly number[], v: number): number {
  let lo = 0, hi = arr.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (arr[mid] <= v) lo = mid; else hi = mid - 1;
  }
  return lo;
}

// ─── Bilinear weather value ───────────────────────────────────────────────────

function interpValue(
  flat: Float32Array, rows: number, cols: number,
  lats: readonly number[], lons: readonly number[],
  lat: number, lon: number
): number {
  if (lat < lats[0] || lat > lats[rows-1] || lon < lons[0] || lon > lons[cols-1]) return NaN;

  const i0 = Math.min(bisect(lats, lat), rows - 2);
  const j0 = Math.min(bisect(lons, lon), cols - 2);
  const i1 = i0 + 1, j1 = j0 + 1;

  const v00 = flat[i0*cols + j0], v01 = flat[i0*cols + j1];
  const v10 = flat[i1*cols + j0], v11 = flat[i1*cols + j1];

  if (isNaN(v00) || isNaN(v01) || isNaN(v10) || isNaN(v11)) return NaN;

  const dLat = lats[i1] === lats[i0] ? 0 : (lat - lats[i0]) / (lats[i1] - lats[i0]);
  const dLon = lons[j1] === lons[j0] ? 0 : (lon - lons[j0]) / (lons[j1] - lons[j0]);

  return (
    v00*(1-dLat)*(1-dLon) + v10*dLat*(1-dLon) +
    v01*(1-dLat)*dLon     + v11*dLat*dLon
  );
}

// ─── Edge fade ────────────────────────────────────────────────────────────────

/**
 * Returns a 0–1 multiplier for alpha based on how close the point is
 * to the data bbox boundary. Fades over the outermost 5% of the range.
 */
function edgeFade(lat: number, lon: number, job: RenderJob): number {
  const lats = job.lats, lons = job.lons;
  const latMin = lats[0], latMax = lats[lats.length-1];
  const lonMin = lons[0], lonMax = lons[lons.length-1];
  const latMargin = (latMax - latMin) * 0.05;
  const lonMargin = (lonMax - lonMin) * 0.05;

  const fLat = lat < latMin + latMargin
    ? (lat - latMin) / latMargin
    : lat > latMax - latMargin
    ? (latMax - lat) / latMargin
    : 1;

  const fLon = lon < lonMin + lonMargin
    ? (lon - lonMin) / lonMargin
    : lon > lonMax - lonMargin
    ? (lonMax - lon) / lonMargin
    : 1;

  return Math.min(Math.max(fLat, 0), 1) * Math.min(Math.max(fLon, 0), 1);
}

// ─── Main render ──────────────────────────────────────────────────────────────

function render(job: RenderJob): ArrayBuffer {
  const {
    coarseLats, coarseLons, coarseW, coarseH, step,
    lats, lons, valuesFlat, rows, cols,
    vMin, vMax, lut, alpha, physW, physH, isPrecip,
  } = job;

  const range = vMax - vMin || 1;
  const buf   = new Uint8ClampedArray(physW * physH * 4);

  for (let py = 0; py < physH; py++) {
    for (let px = 0; px < physW; px++) {

      // Interpolate lat/lon from coarse grid
      const cx = px / step, cy = py / step;
      const ci = Math.min(Math.floor(cx), coarseW - 2);
      const cj = Math.min(Math.floor(cy), coarseH - 2);
      const fi = cx - ci, fj = cy - cj;

      const b00 = cj*coarseW+ci, b01 = cj*coarseW+(ci+1);
      const b10 = (cj+1)*coarseW+ci, b11 = (cj+1)*coarseW+(ci+1);

      const lat = coarseLats[b00]*(1-fi)*(1-fj) + coarseLats[b01]*fi*(1-fj)
                + coarseLats[b10]*(1-fi)*fj      + coarseLats[b11]*fi*fj;
      const lon = coarseLons[b00]*(1-fi)*(1-fj) + coarseLons[b01]*fi*(1-fj)
                + coarseLons[b10]*(1-fi)*fj      + coarseLons[b11]*fi*fj;

      const value = interpValue(valuesFlat, rows, cols, lats, lons, lat, lon);
      if (isNaN(value)) continue;

      const t   = Math.min(1, Math.max(0, (value - vMin) / range));
      const idx = Math.min(255, Math.round(t * 255));
      const off = (py * physW + px) * 4;

      // Edge fade multiplier
      const edge = edgeFade(lat, lon, job);
      if (edge <= 0) continue;

      // Precipitation: near-zero values are nearly transparent
      let finalAlpha = alpha * edge;
      if (isPrecip) {
        // For precipitation, t near 0 means almost no rain — hide it
        finalAlpha *= Math.min(1, t * 6);  // fully visible at t > 0.17
      }

      buf[off]   = lut[idx*4];
      buf[off+1] = lut[idx*4+1];
      buf[off+2] = lut[idx*4+2];
      buf[off+3] = Math.round(lut[idx*4+3] * finalAlpha);
    }
  }

  return buf.buffer;
}

self.onmessage = (e: MessageEvent<RenderJob>) => {
  try {
    const buffer = render(e.data);
    (self as any).postMessage({ id: e.data.id, buffer }, [buffer]);
  } catch (err) {
    (self as any).postMessage({ id: e.data.id, error: String(err) });
  }
};
