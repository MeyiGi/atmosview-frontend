"use client";

/**
 * components/map/BasemapControl.tsx
 *
 * Floating basemap selector — switches between dark/satellite/terrain tiles.
 * Positioned bottom-left above the coordinate readout.
 */

import { cn } from "@/lib/utils/cn";

export type BasemapId = "dark" | "satellite" | "terrain";

type BasemapDef = {
  id:    BasemapId;
  label: string;
  emoji: string;
  url:   string;
  attribution: string;
  maxZoom?: number;
  subdomains?: string;
};

export const BASEMAPS: BasemapDef[] = [
  {
    id:    "dark",
    label: "Dark",
    emoji: "◼",
    url:   "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    attribution: "&copy; OSM &copy; CARTO",
    subdomains: "abcd",
    maxZoom: 19,
  },
  {
    id:    "satellite",
    label: "Satellite",
    emoji: "◉",
    url:   "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "&copy; Esri &copy; NASA/JPL/NGA/USGS",
    maxZoom: 17,
  },
  {
    id:    "terrain",
    label: "Terrain",
    emoji: "◫",
    url:   "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    attribution: "&copy; OpenTopoMap contributors",
    subdomains: "abc",
    maxZoom: 15,
  },
];

export function getBasemap(id: BasemapId): BasemapDef {
  return BASEMAPS.find((b) => b.id === id) ?? BASEMAPS[0];
}

// ─── Component ────────────────────────────────────────────────────────────────

type BasemapControlProps = {
  selected: BasemapId;
  onChange: (id: BasemapId) => void;
};

export function BasemapControl({ selected, onChange }: BasemapControlProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Basemap"
      className={cn(
        "absolute bottom-6 left-16 z-[1000]",
        "flex items-center gap-1 p-1",
        "glass-panel rounded-xl"
      )}
    >
      {BASEMAPS.map((b) => (
        <button
          key={b.id}
          role="radio"
          aria-checked={selected === b.id}
          aria-label={`${b.label} basemap`}
          onClick={() => onChange(b.id)}
          className={cn(
            "flex items-center gap-1.5 px-2.5 py-1 rounded-lg",
            "text-[10px] font-display font-semibold tracking-widest uppercase",
            "transition-all duration-150",
            "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-400/50",
            selected === b.id
              ? "bg-sky-500/15 text-sky-300 border border-sky-500/25"
              : "text-[#3a5570] border border-transparent hover:text-[#7a9ab8] hover:bg-white/5"
          )}
        >
          <span aria-hidden="true" className="text-[9px]">{b.emoji}</span>
          {b.label}
        </button>
      ))}
    </div>
  );
}
