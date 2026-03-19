"use client";

/**
 * components/logs/LogsTable.tsx
 * Full-width request log table — minimal dark met-tool style.
 */

import { cn }              from "@/lib/utils/cn";
import { Skeleton }        from "@/components/ui/Skeleton";
import { EmptyState }      from "@/components/ui/StatusDot";
import { formatShortDateTime, formatTimeAgo } from "@/lib/utils/datetime";
import { ScrollText }      from "lucide-react";
import type { RequestLog } from "@/types/api";

// ─── Column definitions ───────────────────────────────────────────────────────

const COLUMNS = ["ID", "Endpoint", "Req. Time", "Status", "Error", "Created"] as const;

// ─── LogsTable ────────────────────────────────────────────────────────────────

type LogsTableProps = {
  logs: RequestLog[];
  isLoading: boolean;
  error: string | null;
};

export function LogsTable({ logs, isLoading, error }: LogsTableProps) {
  if (isLoading) return <LogsSkeleton />;

  if (error) {
    return (
      <EmptyState
        title="Failed to load logs"
        description={error}
        className="py-20 text-center"
      />
    );
  }

  if (logs.length === 0) {
    return (
      <EmptyState
        icon={<ScrollText className="w-5 h-5" />}
        title="No logs yet"
        description="API requests will appear here once the backend receives traffic."
        className="py-20"
      />
    );
  }

  return (
    <table className="w-full text-left" aria-label="API request logs">
      <thead className="sticky top-0 z-10">
        <tr className="border-b border-white/5 bg-[#04080e]">
          {COLUMNS.map((col) => (
            <th
              key={col}
              scope="col"
              className="px-5 py-3 text-[10px] font-mono-ui font-semibold text-[#3a5570] uppercase tracking-[0.14em] whitespace-nowrap"
            >
              {col}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {logs.map((log, idx) => (
          <LogRow key={log.id} log={log} idx={idx} />
        ))}
      </tbody>
    </table>
  );
}

// ─── LogRow ───────────────────────────────────────────────────────────────────

function LogRow({ log, idx }: { log: RequestLog; idx: number }) {
  const ok = log.status === "success";
  return (
    <tr
      className={cn(
        "border-b border-white/[0.04] group",
        "hover:bg-white/[0.02] transition-colors duration-100",
        "animate-fade-up"
      )}
      style={{ animationDelay: `${idx * 18}ms`, animationFillMode: "backwards" }}
    >
      {/* ID */}
      <td className="px-5 py-3.5">
        <span className="text-[11px] font-mono-ui text-[#3a5570]">#{log.id}</span>
      </td>

      {/* Endpoint */}
      <td className="px-5 py-3.5">
        <code className="text-xs font-mono-ui text-sky-300 bg-sky-500/8 px-2 py-0.5 rounded">
          {log.endpoint}
        </code>
      </td>

      {/* Requested time */}
      <td className="px-5 py-3.5">
        <span className="text-[11px] font-mono-ui text-[#7a9ab8] tabular-nums">
          {log.requested_time}
        </span>
      </td>

      {/* Status */}
      <td className="px-5 py-3.5">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "w-1.5 h-1.5 rounded-full flex-shrink-0",
              ok ? "bg-emerald-400" : "bg-rose-400"
            )}
            aria-hidden="true"
          />
          <span
            className={cn(
              "text-[11px] font-mono-ui",
              ok ? "text-emerald-400" : "text-rose-400"
            )}
          >
            {log.status}
          </span>
        </div>
      </td>

      {/* Error */}
      <td className="px-5 py-3.5 max-w-[260px]">
        {log.error_message ? (
          <span
            className="text-[11px] font-mono-ui text-rose-400 truncate block"
            title={log.error_message}
          >
            {log.error_message}
          </span>
        ) : (
          <span className="text-[11px] font-mono-ui text-[#1a2940]">—</span>
        )}
      </td>

      {/* Created */}
      <td className="px-5 py-3.5 whitespace-nowrap">
        <div className="flex flex-col gap-0.5">
          <span className="text-[11px] font-mono-ui text-[#7a9ab8] tabular-nums">
            {formatShortDateTime(log.created_at)}
          </span>
          <span className="text-[9px] font-mono-ui text-[#3a5570]">
            {formatTimeAgo(log.created_at)}
          </span>
        </div>
      </td>
    </tr>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function LogsSkeleton() {
  return (
    <table className="w-full" aria-busy="true" aria-label="Loading logs">
      <thead>
        <tr className="border-b border-white/5">
          {COLUMNS.map((col) => (
            <th
              key={col}
              className="px-5 py-3 text-[10px] font-mono-ui text-[#3a5570] uppercase tracking-[0.14em]"
            >
              {col}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: 10 }).map((_, i) => (
          <tr
            key={i}
            className="border-b border-white/[0.04] animate-fade-up"
            style={{ animationDelay: `${i * 25}ms` }}
          >
            <td className="px-5 py-4"><Skeleton className="h-3 w-8" /></td>
            <td className="px-5 py-4"><Skeleton className="h-5 w-32" rounded="sm" /></td>
            <td className="px-5 py-4"><Skeleton className="h-3 w-28" /></td>
            <td className="px-5 py-4"><Skeleton className="h-3 w-16" /></td>
            <td className="px-5 py-4"><Skeleton className="h-3 w-44" /></td>
            <td className="px-5 py-4"><Skeleton className="h-3 w-24" /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
