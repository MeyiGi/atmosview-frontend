"use client";

/**
 * app/(dashboard)/logs/page.tsx
 * Full-screen audit log page — overlays on the same dark canvas.
 */

import { useState, useEffect, useCallback } from "react";
import { RefreshCw, ScrollText, X, Wind } from "lucide-react";
import Link from "next/link";

import { LogsTable } from "@/components/logs/LogsTable";
import { Select }    from "@/components/ui/Select";
import { StatusDot } from "@/components/ui/StatusDot";

import { fetchLogs } from "@/lib/api/logs";
import { cn }        from "@/lib/utils/cn";
import type { RequestLog } from "@/types/api";

const LIMIT_OPTIONS = [
  { value: "25",  label: "25 entries" },
  { value: "50",  label: "50 entries" },
  { value: "100", label: "100 entries" },
  { value: "200", label: "200 entries" },
];

const REFRESH_OPTIONS = [
  { value: "0",  label: "Auto-refresh off" },
  { value: "10", label: "Every 10s" },
  { value: "30", label: "Every 30s" },
  { value: "60", label: "Every 60s" },
];

export default function LogsPage() {
  const [logs, setLogs]               = useState<RequestLog[]>([]);
  const [isLoading, setIsLoading]     = useState(true);
  const [error, setError]             = useState<string | null>(null);
  const [limit, setLimit]             = useState("50");
  const [refreshInterval, setRefreshInterval] = useState("0");
  const [lastFetched, setLastFetched] = useState<Date | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchLogs({ limit: Number(limit) });
      setLogs(data);
      setLastFetched(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load logs");
    } finally {
      setIsLoading(false);
    }
  }, [limit]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const ms = Number(refreshInterval) * 1000;
    if (!ms) return;
    const id = setInterval(load, ms);
    return () => clearInterval(id);
  }, [refreshInterval, load]);

  const successCount = logs.filter((l) => l.status === "success").length;
  const errorCount   = logs.length - successCount;
  const errorRate    = logs.length > 0
    ? ((errorCount / logs.length) * 100).toFixed(1)
    : "0.0";

  const isLive = Number(refreshInterval) > 0;

  return (
    <div className="w-full h-full flex flex-col bg-[#04080e] overflow-hidden">

      {/* ── Top bar ── */}
      <header className={cn(
        "flex-shrink-0 flex items-center justify-between px-5 py-3",
        "glass-panel border-x-0 border-t-0"
      )}>
        <div className="flex items-center gap-3">
          <Wind className="w-4 h-4 text-sky-400" aria-hidden="true" />
          <span className="font-display font-bold text-sm text-[#ddeeff]">AtmosView</span>
          <span className="w-px h-4 bg-white/10" aria-hidden="true" />
          <ScrollText className="w-3.5 h-3.5 text-[#3a5570]" aria-hidden="true" />
          <span className="text-xs font-display font-semibold text-[#7a9ab8] tracking-wide">
            Request Logs
          </span>
          {isLive && (
            <div className="flex items-center gap-1.5">
              <StatusDot variant="live" pulse={true} />
              <span className="text-[10px] font-mono-ui text-[#3a5570]">
                {refreshInterval}s
              </span>
            </div>
          )}
          {lastFetched && (
            <span className="text-[10px] font-mono-ui text-[#3a5570]">
              · {lastFetched.toLocaleTimeString()}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Select
            options={REFRESH_OPTIONS}
            value={refreshInterval}
            onChange={(e) => setRefreshInterval(e.target.value)}
            className="w-36 h-7 text-xs"
          />
          <Select
            options={LIMIT_OPTIONS}
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            className="w-28 h-7 text-xs"
          />
          <button
            onClick={load}
            disabled={isLoading}
            aria-label="Refresh logs"
            className={cn(
              "flex items-center gap-1.5 px-2.5 py-1 rounded-lg",
              "text-[11px] font-display font-semibold tracking-wider text-[#7a9ab8]",
              "border border-white/8 hover:border-sky-500/25 hover:text-sky-300",
              "transition-colors duration-150",
              "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-400/60",
              isLoading && "opacity-50 cursor-not-allowed"
            )}
          >
            <RefreshCw className={cn("w-3 h-3", isLoading && "animate-spin")} />
            Refresh
          </button>
          <Link
            href="/gfs"
            className={cn(
              "flex items-center gap-1.5 px-2 py-1 rounded-lg",
              "text-[11px] font-mono-ui text-[#3a5570]",
              "hover:text-[#7a9ab8] hover:bg-white/5",
              "transition-colors duration-150"
            )}
          >
            <X className="w-3 h-3" />
            Close
          </Link>
        </div>
      </header>

      {/* ── Stats strip ── */}
      <div className="flex-shrink-0 flex items-center gap-4 px-5 py-2.5 border-b border-white/5">
        <StatChip label="Total" value={String(logs.length)} />
        <StatChip label="OK" value={String(successCount)} variant="emerald" />
        <StatChip label="Errors" value={String(errorCount)} variant={errorCount > 0 ? "rose" : "dim"} />
        <StatChip label="Error rate" value={`${errorRate}%`} variant={Number(errorRate) > 5 ? "amber" : "dim"} />
      </div>

      {/* ── Table ── */}
      <div className="flex-1 overflow-y-auto">
        <LogsTable logs={logs} isLoading={isLoading} error={error} />
      </div>
    </div>
  );
}

// ─── StatChip ─────────────────────────────────────────────────────────────────

type StatChipProps = {
  label: string;
  value: string;
  variant?: "default" | "emerald" | "rose" | "amber" | "dim";
};

function StatChip({ label, value, variant = "default" }: StatChipProps) {
  const valueColor: Record<string, string> = {
    default: "text-[#ddeeff]",
    emerald: "text-emerald-400",
    rose:    "text-rose-400",
    amber:   "text-amber-400",
    dim:     "text-[#3a5570]",
  };

  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[10px] font-mono-ui text-[#3a5570] uppercase tracking-wider">{label}</span>
      <span className={cn("text-sm font-display font-bold tabular-nums", valueColor[variant])}>
        {value}
      </span>
    </div>
  );
}
