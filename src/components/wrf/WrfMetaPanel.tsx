"use client";

/**
 * components/wrf/WrfMetaPanel.tsx
 * Domain metadata panel: bounds + available timestamp list.
 */

import { Globe, Clock, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatWrfTimestamp } from "@/lib/utils/datetime";
import type { WrfMeta } from "@/types/api";

type WrfMetaPanelProps = {
  meta: WrfMeta | null;
  isLoading: boolean;
  selectedTime: string | undefined;
  onSelectTime: (time: string) => void;
};

export function WrfMetaPanel({
  meta,
  isLoading,
  selectedTime,
  onSelectTime,
}: WrfMetaPanelProps) {
  return (
    <div className="space-y-3">
      {/* Bounds */}
      <Card variant="raised" className="p-3.5">
        <div className="flex items-center gap-2 mb-3">
          <Globe className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
          <span className="text-[10px] font-mono font-semibold text-[#8BA4C0] uppercase tracking-wider">
            Domain Bounds
          </span>
        </div>

        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : meta ? (
          <div className="grid grid-cols-2 gap-1.5">
            <BoundCell label="S" value={`${meta.bounds[0][0]}°`} />
            <BoundCell label="W" value={`${meta.bounds[0][1]}°`} />
            <BoundCell label="N" value={`${meta.bounds[1][0]}°`} />
            <BoundCell label="E" value={`${meta.bounds[1][1]}°`} />
          </div>
        ) : (
          <p className="text-[10px] text-[#4A6580] font-mono">Unavailable</p>
        )}
      </Card>

      {/* Available times */}
      <Card variant="raised" className="p-3.5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            <span className="text-[10px] font-mono font-semibold text-[#8BA4C0] uppercase tracking-wider">
              Available Times
            </span>
          </div>
          {meta && (
            <Badge variant="amber" size="sm">
              {meta.available_times.length}
            </Badge>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-1.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-7 w-full" rounded="md" />
            ))}
          </div>
        ) : meta && meta.available_times.length > 0 ? (
          <div className="space-y-1 max-h-64 overflow-y-auto pr-1 -mr-1">
            {/* Latest shortcut */}
            <TimeButton
              label="Latest available"
              sublabel="auto-select"
              isSelected={selectedTime === undefined}
              onClick={() => onSelectTime("")}
              isLatest
            />
            {/* Individual timestamps */}
            {meta.available_times.map((t) => (
              <TimeButton
                key={t}
                label={formatWrfTimestamp(t)}
                sublabel={t}
                isSelected={selectedTime === t}
                onClick={() => onSelectTime(t)}
              />
            ))}
          </div>
        ) : (
          <p className="text-[10px] text-[#4A6580] font-mono text-center py-4">
            No WRF output files found
          </p>
        )}
      </Card>
    </div>
  );
}

// ─── Sub-components ────────────────────────────────────────────────────────

function BoundCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[9px] font-mono font-bold text-[#4A6580] w-3">{label}</span>
      <span className="text-xs font-mono text-[#F0F6FF]">{value}</span>
    </div>
  );
}

type TimeButtonProps = {
  label: string;
  sublabel: string;
  isSelected: boolean;
  onClick: () => void;
  isLatest?: boolean;
};

function TimeButton({
  label,
  sublabel,
  isSelected,
  onClick,
  isLatest,
}: TimeButtonProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-start gap-2 px-2.5 py-2 rounded-lg text-left",
        "transition-all duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60",
        isSelected
          ? "bg-sky-500/10 border border-sky-500/25 text-[#F0F6FF]"
          : "border border-transparent hover:bg-[#162338] text-[#8BA4C0] hover:text-[#F0F6FF]"
      )}
    >
      <div
        className={cn(
          "mt-0.5 w-1.5 h-1.5 rounded-full flex-shrink-0",
          isSelected ? "bg-sky-400" : isLatest ? "bg-amber-400" : "bg-[#243852]"
        )}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <span className="block text-[11px] font-medium leading-tight">{label}</span>
        <span className="block text-[9px] font-mono text-[#4A6580] mt-0.5 truncate">
          {sublabel}
        </span>
      </div>
    </button>
  );
}
