"use client";

/**
 * components/map/MapCanvas.tsx
 *
 * Leaflet map. Loaded via DynamicMapCanvas (ssr: false).
 *
 * Default view: Bishkek / Central Asia (42.87°N, 74.59°E, zoom 6).
 *
 * Layer stack (z-index):
 *   Basemap tiles     z ~200
 *   WeatherCanvas     z 400   colour field
 *   WindParticles     z 402   animated streamlines
 *   WindArrows        z 401   static direction arrows (low zoom fallback)
 *   BBoxOutline       Leaflet path layer
 *   CoordReadout      Leaflet bottom-left control
 */

import { useEffect, useRef } from "react";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import { WeatherCanvasLayer }   from "./WeatherCanvasLayer";
import { WindParticleLayer }    from "./WindParticleLayer";
import { getBasemap }           from "./BasemapControl";
import type { BasemapId }       from "./BasemapControl";
import type { WeatherGridData } from "@/types/api";

// ── Default view: Central Asia centred on Kyrgyzstan ─────────────────────────
const INITIAL_CENTER: [number, number] = [42.87, 74.59]; // Bishkek
const INITIAL_ZOOM   = 6;

// ─── Types ────────────────────────────────────────────────────────────────────

export type MapCanvasProps = {
  grid:           WeatherGridData | null;
  colorScaleKey:  string;
  opacity:        number;
  basemap:        BasemapId;
  windSpeedGrid?: WeatherGridData | null;
  windDirGrid?:   WeatherGridData | null;
  particleOpacity?: number;
  onMapReady?:    (map: any) => void;
};

// ─── Inner components ─────────────────────────────────────────────────────────

function MapRefCapture({ onMapReady }: { onMapReady?: (map: any) => void }) {
  const map = useMap();
  useEffect(() => { onMapReady?.(map); }, [map, onMapReady]);
  return null;
}

function BBoxOutline() {
  const map = useMap();
  const ref = useRef<any>(null);
  useEffect(() => {
    let cancelled = false;
    import("leaflet").then((L) => {
      if (cancelled) return;
      ref.current?.remove();
      ref.current = L.rectangle([[35, 50], [55, 90]], {
        color: "rgba(255,255,255,0.15)", weight: 0.8,
        fill: false, dashArray: "3 9", interactive: false,
      }).addTo(map);
    });
    return () => { cancelled = true; ref.current?.remove(); };
  }, [map]);
  return null;
}

function CoordReadout() {
  const map = useMap();
  const el  = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    let cancelled = false;
    import("leaflet").then((L) => {
      if (cancelled) return;
      const Ctrl = L.Control.extend({
        onAdd() {
          const d = L.DomUtil.create("div");
          d.style.cssText = [
            "background:rgba(4,8,14,.75)",
            "backdrop-filter:blur(6px)",
            "border:1px solid rgba(255,255,255,.07)",
            "border-radius:8px",
            "padding:3px 10px",
            "font-family:'DM Mono',monospace",
            "font-size:10px",
            "color:#3a5570",
            "letter-spacing:.05em",
            "pointer-events:none",
            "min-width:156px",
            "text-align:center",
          ].join(";");
          d.textContent = "Move cursor over map";
          el.current = d; return d;
        },
        onRemove() {},
      });
      const ctrl = new Ctrl({ position: "bottomleft" });
      ctrl.addTo(map);
      const onMove = (e: L.LeafletMouseEvent) => {
        if (el.current) {
          const { lat, lng } = e.latlng;
          el.current.innerHTML = `${lat.toFixed(3)}°N &nbsp;·&nbsp; ${lng.toFixed(3)}°E`;
        }
      };
      map.on("mousemove", onMove);
      return () => { map.off("mousemove", onMove); ctrl.remove(); };
    });
    return () => { cancelled = true; };
  }, [map]);
  return null;
}

function DynamicBasemap({ id }: { id: BasemapId }) {
  const def = getBasemap(id);
  return (
    <TileLayer
      key={id}
      url={def.url}
      attribution={def.attribution}
      maxZoom={def.maxZoom ?? 19}
      subdomains={(def.subdomains ?? "abc") as any}
    />
  );
}

// ─── MapCanvas ────────────────────────────────────────────────────────────────

export function MapCanvas({
  grid,
  colorScaleKey,
  opacity,
  basemap,
  windSpeedGrid,
  windDirGrid,
  particleOpacity = 0.88,
  onMapReady,
}: MapCanvasProps) {
  const dirGrid = windDirGrid ?? null;

  return (
    <MapContainer
      center={INITIAL_CENTER}
      zoom={INITIAL_ZOOM}
      minZoom={2}
      maxZoom={14}
      style={{ width: "100%", height: "100%", background: "#060d18" }}
      zoomControl={true}
      attributionControl={true}
    >
      <DynamicBasemap id={basemap} />
      <MapRefCapture onMapReady={onMapReady} />
      <BBoxOutline />
      <CoordReadout />

      <WeatherCanvasLayer
        grid={grid}
        colorScaleKey={colorScaleKey}
        opacity={opacity}
      />

      {/* Animated streamlines — shown whenever wind data is available */}
      {windSpeedGrid && dirGrid && (
        <WindParticleLayer
          speedGrid={windSpeedGrid}
          dirGrid={dirGrid}
          opacity={particleOpacity}
        />
      )}
    </MapContainer>
  );
}
