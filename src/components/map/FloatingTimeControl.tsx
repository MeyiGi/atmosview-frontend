"use client";

/**
 * components/map/FloatingTimeControl.tsx
 *
 * Bottom-centre floating time controls.
 *
 * GfsTimeControl — datetime-local input + ±6h / ±24h step buttons + keyboard hints
 * WrfTimeControl — timestamp stepper + play/pause animation control
 *
 * Playback state is OWNED by the parent page and passed in as props,
 * so the keyboard hook and the UI button share a single source of truth.
 */

import { Play, Pause, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { formatWrfTimestamp } from "@/lib/utils/datetime";
import type { PlaybackSpeed } from "@/features/wrf/hooks";

export type { PlaybackSpeed };

// ─── Exported step helper (used by pages for keyboard shortcuts) ──────────────

export function stepIso(iso: string, hours: number): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  d.setUTCHours(d.getUTCHours() + hours);
  return d.toISOString().slice(0, 16);
}

// ─── GfsTimeControl ───────────────────────────────────────────────────────────

type GfsTimeControlProps = {
  value: string;
  onChange: (v: string) => void;
  onFetch: () => void;
  isLoading: boolean;
};

export function GfsTimeControl({ value, onChange, onFetch, isLoading }: GfsTimeControlProps) {
  return (
    <div
      role="group"
      aria-label="Forecast time controls"
      className={cn(
        "absolute bottom-6 left-1/2 -translate-x-1/2 z-[1000]",
        "flex items-center gap-1",
        "glass-panel rounded-2xl px-2 py-1.5",
        "animate-fade-up"
      )}
    >
      <StepBtn aria-label="Back 24 hours (Shift+←)"  onClick={() => onChange(stepIso(value, -24))} double      disabled={isLoading} />
      <StepBtn aria-label="Back 6 hours (←)"          onClick={() => onChange(stepIso(value, -6))}             disabled={isLoading} />

      <div className="flex items-center gap-2 px-3 py-1">
        <Clock className="w-3.5 h-3.5 text-[#3a5570] flex-shrink-0" aria-hidden="true" />
        <input
          type="datetime-local"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-label="Forecast timestamp"
          className={cn(
            "bg-transparent text-[#ddeeff] text-xs font-mono-ui",
            "border-none outline-none [color-scheme:dark] tabular-nums tracking-wide w-[148px]"
          )}
        />
      </div>

      <StepBtn aria-label="Forward 6 hours (→)"      onClick={() => onChange(stepIso(value, 6))}  forward     disabled={isLoading} />
      <StepBtn aria-label="Forward 24 hours (Shift+→)" onClick={() => onChange(stepIso(value, 24))} forward double disabled={isLoading} />

      <Divider />
      <RenderBtn onClick={onFetch} isLoading={isLoading} accent="sky" />
      <KeyHint keys={["←", "→", "1-6"]} />
    </div>
  );
}

// ─── WrfTimeControl ───────────────────────────────────────────────────────────

type WrfTimeControlProps = {
  availableTimes: string[];
  selectedTime: string | undefined;
  onSelect: (t: string | undefined) => void;
  onFetch: () => void;
  isLoading: boolean;
  metaLoading: boolean;
  /** Playback state — owned by parent page so keyboard hook shares it */
  isPlaying: boolean;
  playbackSpeed: PlaybackSpeed;
  onPlayPause: () => void;
  onSpeedChange: (s: PlaybackSpeed) => void;
};

export function WrfTimeControl({
  availableTimes,
  selectedTime,
  onSelect,
  onFetch,
  isLoading,
  metaLoading,
  isPlaying,
  playbackSpeed,
  onPlayPause,
  onSpeedChange,
}: WrfTimeControlProps) {
  const allItems = [
    { value: undefined as string | undefined, label: "Latest" },
    ...availableTimes.map((t) => ({ value: t, label: formatWrfTimestamp(t) })),
  ];

  const currentIndex = selectedTime
    ? Math.max(0, allItems.findIndex((i) => i.value === selectedTime))
    : 0;

  const canPrev = currentIndex > 0;
  const canNext = currentIndex < allItems.length - 1;

  const goTo = (index: number) => {
    const c = Math.max(0, Math.min(index, allItems.length - 1));
    onSelect(allItems[c]?.value);
  };

  return (
    <div
      role="group"
      aria-label="WRF timestamp controls"
      className={cn(
        "absolute bottom-6 left-1/2 -translate-x-1/2 z-[1000]",
        "flex items-center gap-1",
        "glass-panel rounded-2xl px-2 py-1.5",
        "animate-fade-up"
      )}
    >
      <StepBtn aria-label="Previous timestep (←)" onClick={() => goTo(currentIndex - 1)} disabled={!canPrev || isLoading} />

      <div className="flex items-center gap-2 px-3 py-1 min-w-[196px] justify-center">
        <Clock className="w-3.5 h-3.5 text-[#3a5570] flex-shrink-0" aria-hidden="true" />
        <span className="text-xs font-mono-ui text-[#ddeeff] tabular-nums" aria-live="polite">
          {metaLoading ? "Loading…" : (allItems[currentIndex]?.label ?? "Latest available")}
        </span>
      </div>

      <StepBtn aria-label="Next timestep (→)" onClick={() => goTo(currentIndex + 1)} disabled={!canNext || isLoading} forward />

      {allItems.length > 1 && (
        <span className="text-[10px] font-mono-ui text-[#3a5570] px-1 tabular-nums w-10 text-center" aria-label={`Frame ${currentIndex + 1} of ${allItems.length}`}>
          {currentIndex + 1}/{allItems.length}
        </span>
      )}

      <Divider />

      {/* Play/Pause */}
      <button
        onClick={onPlayPause}
        disabled={isLoading || allItems.length <= 1}
        aria-label={isPlaying ? "Pause playback (Space)" : "Play animation (Space)"}
        aria-pressed={isPlaying}
        className={cn(
          "flex items-center justify-center w-8 h-8 rounded-xl",
          "border transition-all duration-150",
          "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-400/50",
          isLoading || allItems.length <= 1
            ? "opacity-20 cursor-not-allowed text-[#3a5570] border-transparent"
            : isPlaying
            ? "bg-amber-500/15 border-amber-500/30 text-amber-300 hover:bg-amber-500/25"
            : "text-[#7a9ab8] border-transparent hover:text-[#ddeeff] hover:bg-white/8"
        )}
      >
        {isPlaying
          ? <Pause className="w-3.5 h-3.5" aria-hidden="true" />
          : <Play  className="w-3.5 h-3.5" aria-hidden="true" />
        }
      </button>

      {/* Speed selector — only shown while playing */}
      {isPlaying && (
        <div className="flex items-center gap-0.5" role="group" aria-label="Playback speed">
          {([500, 1000, 2000] as PlaybackSpeed[]).map((s) => (
            <button
              key={s}
              onClick={() => onSpeedChange(s)}
              aria-pressed={playbackSpeed === s}
              className={cn(
                "px-1.5 py-0.5 rounded text-[10px] font-mono-ui transition-colors",
                playbackSpeed === s ? "bg-amber-500/20 text-amber-300" : "text-[#3a5570] hover:text-[#7a9ab8]"
              )}
            >
              {s === 500 ? "2×" : s === 1000 ? "1×" : "½×"}
            </button>
          ))}
        </div>
      )}

      <Divider />
      <RenderBtn onClick={onFetch} isLoading={isLoading} accent="amber" />
      <KeyHint keys={["←", "→", "Space"]} />
    </div>
  );
}

// ─── Shared primitives ────────────────────────────────────────────────────────

type StepBtnProps = {
  onClick: () => void;
  disabled?: boolean;
  forward?: boolean;
  double?: boolean;
  "aria-label": string;
};

function StepBtn({ onClick, disabled, forward = false, double = false, "aria-label": label }: StepBtnProps) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex items-center justify-center w-7 h-7 rounded-lg",
        "text-[#7a9ab8] transition-all duration-100",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-400/50",
        disabled ? "opacity-20 cursor-not-allowed" : "hover:text-[#ddeeff] hover:bg-white/8 active:scale-95"
      )}
    >
      {double ? (
        <span className="flex -space-x-2">
          {forward
            ? <><ChevronRight className="w-3.5 h-3.5" /><ChevronRight className="w-3.5 h-3.5" /></>
            : <><ChevronLeft  className="w-3.5 h-3.5" /><ChevronLeft  className="w-3.5 h-3.5" /></>
          }
        </span>
      ) : forward
        ? <ChevronRight className="w-3.5 h-3.5" />
        : <ChevronLeft  className="w-3.5 h-3.5" />
      }
    </button>
  );
}

function RenderBtn({ onClick, isLoading, accent }: { onClick: () => void; isLoading: boolean; accent: "sky" | "amber" }) {
  const colors = accent === "sky"
    ? "text-sky-300 bg-sky-500/12 border-sky-500/25 hover:bg-sky-500/22"
    : "text-amber-300 bg-amber-500/10 border-amber-500/20 hover:bg-amber-500/18";
  return (
    <button
      onClick={onClick}
      disabled={isLoading}
      aria-label="Render map"
      className={cn(
        "ml-0.5 px-3 py-1.5 rounded-xl",
        "text-[11px] font-display font-bold tracking-wider uppercase border",
        "transition-all duration-150",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-400/50",
        isLoading ? "text-[#3a5570] bg-white/5 border-transparent cursor-not-allowed" : colors
      )}
    >
      {isLoading ? "…" : "Render"}
    </button>
  );
}

function Divider() {
  return <div className="w-px h-5 bg-white/8 mx-0.5" aria-hidden="true" />;
}

function KeyHint({ keys }: { keys: string[] }) {
  return (
    <div className="hidden sm:flex items-center gap-0.5 ml-1" aria-hidden="true">
      {keys.map((k) => (
        <kbd key={k} className="px-1 py-0.5 rounded text-[9px] font-mono-ui bg-white/5 text-[#3a5570] leading-none border border-white/8">
          {k}
        </kbd>
      ))}
    </div>
  );
}
