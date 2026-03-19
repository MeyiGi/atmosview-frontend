"use client";

/**
 * components/map/FloatingLegend.tsx
 *
 * Floating colour-scale legend — a critical feature of every professional
 * meteorological map. Shows:
 *  - A gradient bar matching the backend's matplotlib colormap
 *  - Min / max labels with evenly-spaced tick values
 *  - Variable name and physical unit
 *
 * Positioned bottom-right, above the opacity control.
 * Animates in when a new variable is selected.
 */

import { cn } from "@/lib/utils/cn";
import { COLOR_SCALES } from "@/lib/constants/variables";

// ─── Types ────────────────────────────────────────────────────────────────────

type FloatingLegendProps = {
  colorScaleKey: string;
  label: string;
  unit: string;
  /**
   * Actual data range computed from the loaded grid.
   * When supplied, tick labels reflect real data values instead of
   * the fixed meteorological scale — which avoids confusing labels when
   * auto-scaling is active.
   */
  dataRange?: [number, number];
  /** If true, renders a compact single-line version */
  compact?: boolean;
  className?: string;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatTick(value: number, unit: string): string {
  // Scientific notation for very small humidity values
  if (Math.abs(value) < 0.01 && value !== 0) {
    return value.toExponential(1);
  }
  // No decimals for large ranges
  if (Math.abs(value) >= 100) return String(Math.round(value));
  // One decimal for medium ranges
  if (Math.abs(value) >= 10) return value.toFixed(1);
  return value.toFixed(2);
}

function buildTicks(min: number, max: number, count: number): number[] {
  const ticks: number[] = [];
  for (let i = 0; i < count; i++) {
    ticks.push(min + ((max - min) * i) / (count - 1));
  }
  return ticks;
}

// ─── FloatingLegend ───────────────────────────────────────────────────────────

export function FloatingLegend({
  colorScaleKey,
  label,
  unit,
  dataRange,
  compact = false,
  className,
}: FloatingLegendProps) {
  const scale = COLOR_SCALES[colorScaleKey];
  if (!scale) return null;

  // Use actual data range for ticks when available (auto-scaled rendering)
  const [min, max] = dataRange ?? scale.range;
  const ticks = buildTicks(min, max, scale.ticks);

  return (
    <div
      role="img"
      aria-label={`Colour scale for ${label}: ${min} to ${max} ${unit}`}
      className={cn(
        "absolute bottom-20 right-4 z-[1000]",
        "glass-panel rounded-xl overflow-hidden",
        "animate-fade-up select-none",
        compact ? "w-48" : "w-56",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-baseline justify-between px-3 pt-2.5 pb-1">
        <span className="text-[11px] font-display font-semibold text-[#ddeeff] tracking-wide">
          {label}
        </span>
        <span className="text-[10px] font-mono-ui text-[#3a5570]">{unit}</span>
      </div>

      {/* Gradient bar */}
      <div className="px-3 pb-1">
        <div
          className="h-3 w-full rounded-sm"
          style={{ background: scale.gradient }}
          aria-hidden="true"
        />
      </div>

      {/* Tick labels */}
      <div className="relative px-3 pb-2.5" aria-hidden="true">
        {/* Tick marks */}
        <div className="relative h-1.5 w-full">
          {ticks.map((tick, i) => {
            const pct = ((tick - min) / (max - min)) * 100;
            return (
              <div
                key={i}
                className="absolute top-0 w-px h-1.5 bg-white/20"
                style={{ left: `${pct}%` }}
              />
            );
          })}
        </div>

        {/* Tick values */}
        <div className="relative mt-0.5 h-3">
          {ticks.map((tick, i) => {
            const pct = ((tick - min) / (max - min)) * 100;
            // Align first left, last right, others centred
            const transform =
              i === 0
                ? "translateX(0%)"
                : i === ticks.length - 1
                ? "translateX(-100%)"
                : "translateX(-50%)";
            return (
              <span
                key={i}
                className="absolute text-[9px] font-mono-ui text-[#7a9ab8] tabular-nums leading-none"
                style={{ left: `${pct}%`, transform }}
              >
                {formatTick(tick, unit)}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
