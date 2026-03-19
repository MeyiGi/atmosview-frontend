"use client";

/**
 * components/map/FloatingTopBar.tsx
 *
 * Transparent top-edge HUD strip.
 *
 * Left:   Logo · source mode tabs (GFS / WRF / Logs)
 * Centre: Variable label · timestamp · loading / ready indicator
 * Right:  Region coordinates
 */

import Link from "next/link";
import { Wind, Satellite, Layers, ScrollText, Loader2, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export type MapSourceMode = "gfs" | "wrf";

type FloatingTopBarProps = {
  mode: MapSourceMode;
  variableLabel: string;
  timestamp: string;
  isLoading: boolean;
  hasData: boolean;
};

export function FloatingTopBar({
  mode,
  variableLabel,
  timestamp,
  isLoading,
  hasData,
}: FloatingTopBarProps) {
  return (
    <header
      className={cn(
        "absolute top-0 left-0 right-0 z-[1000]",
        "flex items-center justify-between",
        "px-4 h-11",
        "glass-panel border-x-0 border-t-0",
        "pointer-events-none select-none"
      )}
    >
      {/* ── Left ── */}
      <div className="flex items-center gap-3 pointer-events-auto">
        {/* Logo */}
        <div className="flex items-center gap-2">
          <Wind className="w-4 h-4 text-sky-400" aria-hidden="true" />
          <span className="font-display font-bold text-[13px] text-[#ddeeff] tracking-wide leading-none">
            AtmosView
          </span>
        </div>

        <span className="w-px h-3.5 bg-white/10" aria-hidden="true" />

        {/* Mode tabs */}
        <nav
          className="flex items-center gap-0.5 p-0.5 rounded-lg bg-white/[0.04] border border-white/[0.06]"
          aria-label="Data source"
        >
          <ModeTab href="/gfs"  Icon={Satellite}  label="GFS"  isActive={mode === "gfs"} />
          <ModeTab href="/wrf"  Icon={Layers}      label="WRF"  isActive={mode === "wrf"} />
          <ModeTab href="/logs" Icon={ScrollText}  label="Logs" isActive={false} />
        </nav>
      </div>

      {/* ── Centre ── */}
      <div
        className="absolute left-1/2 -translate-x-1/2 flex items-center gap-2"
        aria-live="polite"
        aria-label="Current selection"
      >
        <span className="text-[12px] font-display font-semibold text-[#ddeeff] tracking-wider">
          {variableLabel}
        </span>

        {timestamp && (
          <>
            <span className="w-1 h-1 rounded-full bg-white/20" aria-hidden="true" />
            <span className="text-[11px] font-mono-ui text-[#7a9ab8] tabular-nums">
              {timestamp}
            </span>
          </>
        )}

        {/* State indicator */}
        {isLoading ? (
          <Loader2
            className="w-3.5 h-3.5 text-sky-400 ml-1"
            style={{ animation: "spin 0.9s linear infinite" }}
            aria-label="Loading"
          />
        ) : hasData ? (
          <CheckCircle2
            className="w-3.5 h-3.5 text-emerald-400/70 ml-1"
            aria-label="Data ready"
          />
        ) : null}
      </div>

      {/* ── Right ── */}
      <div className="text-[10px] font-mono-ui text-[#3a5570] tracking-wide">
        35–55°N · 50–90°E
      </div>
    </header>
  );
}

// ─── ModeTab ──────────────────────────────────────────────────────────────────

type ModeTabProps = {
  href: string;
  Icon: React.ComponentType<{ className?: string }>;
  label: string;
  isActive: boolean;
};

function ModeTab({ href, Icon, label, isActive }: ModeTabProps) {
  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex items-center gap-1.5 px-2.5 py-1 rounded-md",
        "text-[11px] font-display font-semibold tracking-wider uppercase",
        "transition-all duration-150",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-400/50",
        isActive
          ? "bg-sky-500/15 text-sky-300 border border-sky-500/25"
          : "text-[#7a9ab8] border border-transparent hover:text-[#ddeeff] hover:bg-white/5"
      )}
    >
      <Icon className="w-3 h-3" aria-hidden="true" />
      {label}
    </Link>
  );
}
