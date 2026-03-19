"use client";

/**
 * components/map/PressureLabels.tsx
 *
 * Renders pressure H (High) and L (Low) markers exactly like Ventusky.
 *
 * Algorithm:
 *  1. Downsample the pressure grid to a coarse mesh (~1.5° spacing).
 *  2. Find local maxima (H) and minima (L) using a 5×5 neighbourhood.
 *  3. For each extremum, project to screen coords and draw the marker.
 *
 * Markers are re-computed on moveend/zoomend using a Leaflet SVG overlay
 * so they scale with the map and never need a canvas flush.
 *
 * Uses SVG text elements so they stay crisp at all DPRs.
 */

import { useEffect, useRef, useCallback } from "react";
import { useMap } from "react-leaflet";
import type { WeatherGridData } from "@/types/api";

type PressureLabelsProps = {
  pressureGrid: WeatherGridData | null;
};

// Minimum separation between two extrema markers in degrees
const MIN_SEP_DEG = 5.0;

type Extremum = {
  lat:     number;
  lon:     number;
  value:   number;
  isHigh:  boolean;
};

// ─── Find local extrema ───────────────────────────────────────────────────────

function findExtrema(grid: WeatherGridData): Extremum[] {
  const { lats, lons, values } = grid;
  const rows = lats.length;
  const cols = lons.length;
  const R    = 2; // half-window radius (5×5 neighbourhood)

  const candidates: Extremum[] = [];

  for (let i = R; i < rows - R; i += 2) {
    for (let j = R; j < cols - R; j += 2) {
      const center = values[i]?.[j];
      if (center == null || isNaN(center as number)) continue;

      let isMax = true;
      let isMin = true;

      outer: for (let di = -R; di <= R; di++) {
        for (let dj = -R; dj <= R; dj++) {
          if (di === 0 && dj === 0) continue;
          const v = values[i + di]?.[j + dj];
          if (v == null || isNaN(v as number)) { isMax = false; isMin = false; break outer; }
          if (v >= center) isMax = false;
          if (v <= center) isMin = false;
          if (!isMax && !isMin) break outer;
        }
      }

      if (isMax || isMin) {
        candidates.push({
          lat:    lats[i],
          lon:    lons[j],
          value:  center as number,
          isHigh: isMax,
        });
      }
    }
  }

  // Remove markers that are too close to each other
  const kept: Extremum[] = [];
  for (const c of candidates) {
    const tooClose = kept.some((k) => {
      const dlat = Math.abs(k.lat - c.lat);
      const dlon = Math.abs(k.lon - c.lon);
      return Math.sqrt(dlat * dlat + dlon * dlon) < MIN_SEP_DEG;
    });
    if (!tooClose) kept.push(c);
  }

  return kept;
}

// ─── SVG rendering ────────────────────────────────────────────────────────────

function renderMarkers(
  svg:    SVGSVGElement,
  map:    any,
  extrema: Extremum[]
): void {
  // Clear previous markers
  while (svg.firstChild) svg.removeChild(svg.firstChild);

  const bounds = map.getContainer().getBoundingClientRect();
  const W = bounds.width;
  const H = bounds.height;

  // Update SVG size
  svg.setAttribute("width",  String(W));
  svg.setAttribute("height", String(H));

  const mapBounds = map.getBounds();
  const visLatMin = mapBounds.getSouth() - 2;
  const visLatMax = mapBounds.getNorth() + 2;
  const visLonMin = mapBounds.getWest()  - 2;
  const visLonMax = mapBounds.getEast()  + 2;

  for (const e of extrema) {
    // Skip if outside visible area
    if (e.lat < visLatMin || e.lat > visLatMax || e.lon < visLonMin || e.lon > visLonMax) continue;

    const pt = map.latLngToContainerPoint([e.lat, e.lon]);
    if (pt.x < -40 || pt.x > W + 40 || pt.y < -40 || pt.y > H + 40) continue;

    const x = pt.x;
    const y = pt.y;

    // ── Outer circle ─────────────────────────────────────────────────────
    const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx",             String(x));
    circle.setAttribute("cy",             String(y));
    circle.setAttribute("r",              "18");
    circle.setAttribute("fill",           "rgba(4,8,14,0.72)");
    circle.setAttribute("stroke",         e.isHigh ? "rgba(56,189,248,0.5)" : "rgba(251,113,133,0.5)");
    circle.setAttribute("stroke-width",   "1");
    svg.appendChild(circle);

    // ── H / L letter ─────────────────────────────────────────────────────
    const letter = document.createElementNS("http://www.w3.org/2000/svg", "text");
    letter.setAttribute("x",           String(x));
    letter.setAttribute("y",           String(y + 1));
    letter.setAttribute("text-anchor", "middle");
    letter.setAttribute("dominant-baseline", "central");
    letter.setAttribute("font-family", "'Syne', sans-serif");
    letter.setAttribute("font-size",   "13");
    letter.setAttribute("font-weight", "700");
    letter.setAttribute("fill",        e.isHigh ? "#38bdf8" : "#fb7185");
    letter.setAttribute("letter-spacing", "0");
    letter.textContent = e.isHigh ? "H" : "L";
    svg.appendChild(letter);

    // ── hPa value below ───────────────────────────────────────────────────
    const value = document.createElementNS("http://www.w3.org/2000/svg", "text");
    value.setAttribute("x",           String(x));
    value.setAttribute("y",           String(y + 26));
    value.setAttribute("text-anchor", "middle");
    value.setAttribute("font-family", "'DM Mono', monospace");
    value.setAttribute("font-size",   "9");
    value.setAttribute("fill",        "rgba(255,255,255,0.6)");
    value.textContent = `${Math.round(e.value)} hPa`;
    svg.appendChild(value);
  }
}

// ─── Component ────────────────────────────────────────────────────────────────

export function PressureLabels({ pressureGrid }: PressureLabelsProps) {
  const map     = useMap();
  const svgRef  = useRef<SVGSVGElement | null>(null);
  const extremaRef = useRef<Extremum[]>([]);

  // Pre-compute extrema when grid changes (expensive — do once, not per pan)
  useEffect(() => {
    if (!pressureGrid) { extremaRef.current = []; return; }
    extremaRef.current = findExtrema(pressureGrid);
    // Trigger a re-render
    if (svgRef.current) renderMarkers(svgRef.current, map, extremaRef.current);
  }, [pressureGrid, map]);

  // Mount SVG overlay
  useEffect(() => {
    const container = map.getContainer();
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.style.cssText =
      "position:absolute;top:0;left:0;pointer-events:none;z-index:450;overflow:visible;";
    container.appendChild(svg);
    svgRef.current = svg;

    return () => { svg.remove(); svgRef.current = null; };
  }, [map]);

  // Re-render on map move/zoom
  const refresh = useCallback(() => {
    if (!svgRef.current || extremaRef.current.length === 0) return;
    renderMarkers(svgRef.current, map, extremaRef.current);
  }, [map]);

  useEffect(() => {
    map.on("moveend zoomend resize", refresh);
    return () => { map.off("moveend zoomend resize", refresh); };
  }, [map, refresh]);

  return null;
}
