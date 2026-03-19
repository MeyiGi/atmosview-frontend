"use client";

/**
 * features/shared/useMapHover.ts
 *
 * Tracks mouse movement over the Leaflet map container and returns live
 * interpolated weather values from the in-memory grid.
 *
 * Attaches listeners to the Leaflet container element (map.getContainer())
 * rather than the outer page div, since Leaflet may stopPropagation on
 * some pointer events before they reach the page.
 *
 * The tooltip (MapHoverTooltip) renders at page level with position:fixed,
 * using viewport coordinates (e.clientX/Y) so it is never clipped.
 */

import { useState, useEffect, useRef, useCallback } from "react";
import { queryGridPoint } from "@/lib/gridRenderer";
import type { HoverState } from "@/components/map/MapHoverTooltip";
import type { WeatherGridData } from "@/types/api";

const INITIAL: HoverState = {
  visible: false,
  clientX: 0, clientY: 0,
  lat: 0,     lon: 0,
  value: null,
};

/**
 * @param leafletMapRef  Ref to the Leaflet L.Map instance (from onMapReady)
 * @param grid           Current WeatherGridData — null while loading
 */
export function useMapHover(
  _containerRef: React.RefObject<HTMLDivElement | null>,   // kept for API compat, not used
  leafletMapRef: React.RefObject<any | null>,
  grid: WeatherGridData | null
): HoverState {
  const [state, setState] = useState<HoverState>(INITIAL);
  const rafRef  = useRef<number | null>(null);
  const gridRef = useRef<WeatherGridData | null>(null);

  useEffect(() => { gridRef.current = grid; }, [grid]);

  // Re-attach listeners when the Leaflet map becomes available
  useEffect(() => {
    const lmap = leafletMapRef.current;
    if (!lmap) return;

    const container = lmap.getContainer() as HTMLElement;

    const onMove = (e: MouseEvent) => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        const g = gridRef.current;
        if (!g) { setState((s) => ({ ...s, visible: false })); return; }

        const rect   = container.getBoundingClientRect();
        const px     = e.clientX - rect.left;
        const py     = e.clientY - rect.top;
        const latlng = lmap.containerPointToLatLng({ x: px, y: py });
        const value  = queryGridPoint(g, latlng.lat, latlng.lng);

        setState({
          visible: value !== null,
          clientX: e.clientX,
          clientY: e.clientY,
          lat:     latlng.lat,
          lon:     latlng.lng,
          value,
        });
      });
    };

    const onLeave = () => setState((s) => ({ ...s, visible: false }));

    container.addEventListener("mousemove",  onMove);
    container.addEventListener("mouseleave", onLeave);
    return () => {
      container.removeEventListener("mousemove",  onMove);
      container.removeEventListener("mouseleave", onLeave);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  // Re-run when the map ref populates (initially null, then set by onMapReady)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leafletMapRef.current]);

  return state;
}
