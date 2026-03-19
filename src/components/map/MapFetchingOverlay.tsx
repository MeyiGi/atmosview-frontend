"use client";

/**
 * components/map/MapFetchingOverlay.tsx
 *
 * Semi-transparent overlay that sits above the Leaflet map while a new
 * weather render is in flight. Keeps the existing map visible underneath
 * so the user maintains spatial context, while clearly indicating progress.
 *
 * Three states:
 *  - idle:    invisible
 *  - loading: subtle dark veil + animated progress bar + spinner + label
 *  - error:   not used here — MapErrorChip handles that
 */

import { cn } from "@/lib/utils/cn";

type MapFetchingOverlayProps = {
  isLoading: boolean;
  label?: string;
};

export function MapFetchingOverlay({
  isLoading,
  label = "Rendering…",
}: MapFetchingOverlayProps) {
  if (!isLoading) return null;

  return (
    <div
      role="status"
      aria-label={label}
      aria-live="polite"
      className={cn(
        "absolute inset-0 z-[900]",
        "pointer-events-none",
        // Subtle dark veil — keeps the map visible behind
        "bg-[#04080e]/40",
        "animate-fade-in"
      )}
    >
      {/* Top progress bar — indeterminate */}
      <div
        className="absolute top-0 left-0 right-0 h-[2px] overflow-hidden"
        aria-hidden="true"
      >
        <div
          className={cn(
            "h-full w-1/3 rounded-full",
            "bg-gradient-to-r from-transparent via-sky-400 to-transparent",
            "animate-[progress-slide_1.6s_ease-in-out_infinite]"
          )}
        />
      </div>

      {/* Centre indicator */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          className={cn(
            "flex flex-col items-center gap-3",
            "glass-panel rounded-2xl px-6 py-4",
            "animate-fade-up"
          )}
        >
          {/* Animated spinner ring */}
          <div className="relative w-10 h-10" aria-hidden="true">
            {/* Outer ring */}
            <div className="absolute inset-0 rounded-full border border-white/8" />
            {/* Spinning arc */}
            <div
              className="absolute inset-0 rounded-full border-2 border-transparent border-t-sky-400"
              style={{ animation: "spin 0.9s linear infinite" }}
            />
            {/* Inner pulse */}
            <div className="absolute inset-2 rounded-full bg-sky-400/10 animate-pulse" />
          </div>

          <div className="flex flex-col items-center gap-0.5">
            <span className="text-[11px] font-display font-semibold text-[#ddeeff] tracking-wider">
              {label}
            </span>
            <span className="text-[9px] font-mono-ui text-[#3a5570] tracking-[0.15em] uppercase">
              Backend rendering PNG
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
