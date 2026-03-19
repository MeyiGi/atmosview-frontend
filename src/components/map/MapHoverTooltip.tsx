"use client";

/**
 * components/map/MapHoverTooltip.tsx
 *
 * Floating tooltip showing the interpolated weather value under the cursor.
 * Reads directly from the in-memory grid — zero backend round-trips.
 *
 * Rendered at PAGE level (not inside MapContainer) with position:fixed
 * so it is never clipped by Leaflet's overflow:hidden.
 *
 * The parent page attaches the mousemove listener to the Leaflet container
 * via useMapHover, then passes the HoverState here for display.
 */

import { cn } from "@/lib/utils/cn";
import { formatGridValue } from "@/lib/gridRenderer";

export type HoverState = {
  visible:  boolean;
  /** Viewport (fixed) coordinates */
  clientX:  number;
  clientY:  number;
  lat:      number;
  lon:      number;
  value:    number | null;
};

type MapHoverTooltipProps = {
  state:         HoverState;
  variableLabel: string;
  unit:          string;
};

export function MapHoverTooltip({
  state,
  variableLabel,
  unit,
}: MapHoverTooltipProps) {
  if (!state.visible || state.value === null) return null;

  const GAP = 18;
  const W   = 180;

  // Flip to left when near right edge, flip up near bottom
  const flipX = state.clientX > window.innerWidth  - W - GAP * 2;
  const flipY = state.clientY > window.innerHeight - 120;

  const style: React.CSSProperties = {
    position: "fixed",
    left:     flipX ? undefined : state.clientX + GAP,
    right:    flipX ? window.innerWidth - state.clientX + GAP : undefined,
    top:      flipY ? undefined : state.clientY + GAP,
    bottom:   flipY ? window.innerHeight - state.clientY + GAP : undefined,
    zIndex:   2000,
    pointerEvents: "none",
    width:    W,
  };

  return (
    <div style={style}>
      <div
        className={cn(
          "glass-panel rounded-xl px-3.5 py-2.5",
          "animate-fade-in"
        )}
      >
        {/* Large value — Ventusky-style prominent number */}
        <p className="font-display font-bold text-[24px] text-[#ddeeff] leading-none tabular-nums">
          {formatGridValue(state.value, unit)}
        </p>

        {/* Variable name */}
        <p className="text-[10px] font-mono-ui text-[#7a9ab8] mt-1.5 tracking-widest uppercase">
          {variableLabel}
        </p>

        {/* Lat / lon */}
        <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-white/[0.07]">
          <span className="text-[10px] font-mono-ui text-[#3a5570] tabular-nums">
            {state.lat >= 0
              ? `${state.lat.toFixed(3)}°N`
              : `${Math.abs(state.lat).toFixed(3)}°S`}
          </span>
          <span className="text-[#1a2940]">·</span>
          <span className="text-[10px] font-mono-ui text-[#3a5570] tabular-nums">
            {state.lon >= 0
              ? `${state.lon.toFixed(3)}°E`
              : `${Math.abs(state.lon).toFixed(3)}°W`}
          </span>
        </div>
      </div>
    </div>
  );
}
