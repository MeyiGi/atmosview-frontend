"use client";

/**
 * components/map/FloatingDataPanel.tsx
 *
 * Floating bottom-right controls that stack below the colour legend.
 *
 * Stack order from bottom-right (upward):
 *   bottom-4  → OpacityControl  (lowest)
 *   bottom-16 → reserved for future controls
 *   bottom-20 → FloatingLegend  (rendered by pages, not this file)
 *
 * MapErrorChip floats at bottom-right above the stack when there's an error.
 */

import { Sliders, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils/cn";

// ─── OpacityControl ───────────────────────────────────────────────────────────

type OpacityControlProps = {
  /** 0–1 */
  value: number;
  onChange: (v: number) => void;
};

export function OpacityControl({ value, onChange }: OpacityControlProps) {
  const pct = Math.round(value * 100);

  return (
    <div
      className={cn(
        "absolute bottom-4 right-4 z-[1000]",
        "glass-panel rounded-xl px-3 py-2",
        "flex items-center gap-3",
        "animate-fade-up"
      )}
    >
      <Sliders
        className="w-3.5 h-3.5 text-[#3a5570] flex-shrink-0"
        aria-hidden="true"
      />

      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={pct}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        aria-label={`Overlay opacity: ${pct}%`}
        className={cn(
          "w-24 h-1 appearance-none rounded-full",
          "bg-white/10 cursor-pointer accent-sky-400",
          // Thumb styles (webkit only — Firefox uses accent-color)
          "[&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3",
          "[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-sky-400",
          "[&::-webkit-slider-thumb]:appearance-none",
          "[&::-webkit-slider-thumb]:shadow-[0_0_6px_rgba(56,189,248,0.5)]",
          "[&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:active:cursor-grabbing"
        )}
      />

      <span className="text-[11px] font-mono-ui text-[#7a9ab8] w-8 tabular-nums">
        {pct}%
      </span>
    </div>
  );
}

// ─── MapErrorChip ─────────────────────────────────────────────────────────────

type MapErrorChipProps = {
  message: string;
  onDismiss?: () => void;
};

export function MapErrorChip({ message, onDismiss }: MapErrorChipProps) {
  return (
    <div
      role="alert"
      aria-live="assertive"
      className={cn(
        "absolute bottom-[68px] right-4 z-[1001]",
        "glass-panel rounded-xl px-3.5 py-3",
        "flex items-start gap-2.5 max-w-[300px]",
        "border border-rose-500/25",
        "animate-fade-up"
      )}
    >
      <AlertTriangle
        className="w-3.5 h-3.5 text-rose-400 flex-shrink-0 mt-px"
        aria-hidden="true"
      />
      <span className="text-[11px] font-mono-ui text-rose-300 leading-relaxed line-clamp-3 flex-1">
        {message}
      </span>
      {onDismiss && (
        <button
          onClick={onDismiss}
          aria-label="Dismiss error"
          className={cn(
            "flex-shrink-0 w-4 h-4 flex items-center justify-center",
            "text-[#3a5570] hover:text-[#7a9ab8]",
            "transition-colors duration-100 leading-none text-xs"
          )}
        >
          ✕
        </button>
      )}
    </div>
  );
}
