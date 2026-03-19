/**
 * lib/colormaps.ts
 *
 * Scientific colormap LUTs — 256 × RGBA entries.
 * Colours match Ventusky's smooth gradient style.
 *
 * Key change from previous version:
 *   Colormaps now use more intermediate stops so the LUT itself is smooth.
 *   Combined with the canvas blur post-process, this eliminates the
 *   blocky/pixelated appearance from coarse grids.
 */

type RGBA = [number, number, number, number];
type Stop = { pos: number; rgba: RGBA };

function buildLut(stops: Stop[], alpha = 210): Uint8Array {
  const lut = new Uint8Array(256 * 4);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let lo = stops[0];
    let hi = stops[stops.length - 1];
    for (let s = 0; s < stops.length - 1; s++) {
      if (t >= stops[s].pos && t <= stops[s + 1].pos) {
        lo = stops[s]; hi = stops[s + 1]; break;
      }
    }
    const f = hi.pos === lo.pos ? 0 : (t - lo.pos) / (hi.pos - lo.pos);
    lut[i*4]   = Math.round(lo.rgba[0] + f * (hi.rgba[0] - lo.rgba[0]));
    lut[i*4+1] = Math.round(lo.rgba[1] + f * (hi.rgba[1] - lo.rgba[1]));
    lut[i*4+2] = Math.round(lo.rgba[2] + f * (hi.rgba[2] - lo.rgba[2]));
    lut[i*4+3] = alpha;
  }
  return lut;
}

// ─── Temperature — RdBu_r (vivid blue→white→red, like Ventusky) ──────────────

const temperatureLut = buildLut([
  { pos: 0.00, rgba: [  5,  48,  97, 255] },  // deep navy blue (very cold)
  { pos: 0.10, rgba: [ 33, 102, 172, 255] },
  { pos: 0.20, rgba: [ 67, 147, 195, 255] },
  { pos: 0.30, rgba: [146, 197, 222, 255] },
  { pos: 0.40, rgba: [209, 229, 240, 255] },
  { pos: 0.48, rgba: [240, 245, 250, 255] },
  { pos: 0.50, rgba: [247, 247, 247, 255] },  // white (0°C)
  { pos: 0.52, rgba: [254, 240, 217, 255] },
  { pos: 0.60, rgba: [253, 204, 138, 255] },
  { pos: 0.70, rgba: [252, 141,  89, 255] },
  { pos: 0.80, rgba: [227,  74,  51, 255] },
  { pos: 0.90, rgba: [189,   0,  38, 255] },
  { pos: 1.00, rgba: [103,   0,  31, 255] },  // dark crimson (very hot)
], 220);

// ─── Pressure — smooth purple→teal→yellow (viridis) ──────────────────────────

const pressureLut = buildLut([
  { pos: 0.00, rgba: [ 68,   1,  84, 255] },
  { pos: 0.10, rgba: [ 71,  44, 122, 255] },
  { pos: 0.20, rgba: [ 59,  82, 139, 255] },
  { pos: 0.30, rgba: [ 44, 113, 142, 255] },
  { pos: 0.40, rgba: [ 33, 144, 141, 255] },
  { pos: 0.50, rgba: [ 39, 173, 129, 255] },
  { pos: 0.60, rgba: [ 92, 200, 100, 255] },
  { pos: 0.70, rgba: [170, 220,  50, 255] },
  { pos: 0.80, rgba: [221, 235,  30, 255] },
  { pos: 1.00, rgba: [253, 231,  37, 255] },
], 200);

// ─── Precipitation — white→cyan→blue→navy ────────────────────────────────────
// Near-transparent at 0 so dry areas show the satellite basemap clearly.

const precipitationLut = buildLut([
  { pos: 0.00, rgba: [255, 255, 255, 255] },  // will be made transparent by alpha
  { pos: 0.02, rgba: [224, 243, 255, 255] },
  { pos: 0.10, rgba: [186, 228, 255, 255] },
  { pos: 0.20, rgba: [107, 188, 255, 255] },
  { pos: 0.35, rgba: [ 49, 130, 210, 255] },
  { pos: 0.55, rgba: [  8,  81, 156, 255] },
  { pos: 0.75, rgba: [  8,  48, 107, 255] },
  { pos: 1.00, rgba: [  4,  20,  70, 255] },
], 215);

// ─── Wind speed — yellow→orange→red (Ventusky-style) ─────────────────────────

const windSpeedLut = buildLut([
  { pos: 0.00, rgba: [255, 255, 220, 255] },
  { pos: 0.12, rgba: [255, 237, 160, 255] },
  { pos: 0.25, rgba: [254, 204,  92, 255] },
  { pos: 0.38, rgba: [253, 141,  60, 255] },
  { pos: 0.50, rgba: [240,  59,  32, 255] },
  { pos: 0.65, rgba: [204,   0,  35, 255] },
  { pos: 0.80, rgba: [145,   0,  63, 255] },
  { pos: 1.00, rgba: [ 77,   0,  75, 255] },
], 210);

// ─── Wind direction — HSV hue wheel ──────────────────────────────────────────

const windDirectionLut = buildLut([
  { pos: 0.000, rgba: [255,   0,   0, 255] },
  { pos: 0.167, rgba: [255, 255,   0, 255] },
  { pos: 0.333, rgba: [  0, 255,   0, 255] },
  { pos: 0.500, rgba: [  0, 255, 255, 255] },
  { pos: 0.667, rgba: [  0,   0, 255, 255] },
  { pos: 0.833, rgba: [255,   0, 255, 255] },
  { pos: 1.000, rgba: [255,   0,   0, 255] },
], 200);

// ─── Humidity — light-green→teal→navy (GnBu) ─────────────────────────────────

const humidityLut = buildLut([
  { pos: 0.00, rgba: [240, 252, 230, 255] },
  { pos: 0.15, rgba: [186, 228, 188, 255] },
  { pos: 0.30, rgba: [123, 204, 196, 255] },
  { pos: 0.50, rgba: [ 67, 162, 202, 255] },
  { pos: 0.70, rgba: [  8, 104, 172, 255] },
  { pos: 0.85, rgba: [  8,  64, 129, 255] },
  { pos: 1.00, rgba: [  4,  28,  70, 255] },
], 210);

// ─── Export ───────────────────────────────────────────────────────────────────

export const COLORMAPS: Record<string, Uint8Array> = {
  temperature:    temperatureLut,
  pressure:       pressureLut,
  precipitation:  precipitationLut,
  wind_speed:     windSpeedLut,
  wind_direction: windDirectionLut,
  humidity:       humidityLut,
  wind:           windSpeedLut,
};

export function sampleLut(lut: Uint8Array, t: number): [number,number,number,number] {
  const idx = Math.min(255, Math.max(0, Math.round(t * 255)));
  return [lut[idx*4], lut[idx*4+1], lut[idx*4+2], lut[idx*4+3]];
}
