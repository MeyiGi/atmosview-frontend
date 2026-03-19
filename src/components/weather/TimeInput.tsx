"use client";

/**
 * components/weather/TimeInput.tsx
 * Datetime input with keyboard accessibility and quick-step controls.
 */

import { ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/Button";

type TimeInputProps = {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  /** Step in hours for prev/next buttons. Default: 6 */
  stepHours?: number;
  className?: string;
};

function stepDateTime(value: string, hours: number): string {
  const date = new Date(value);
  if (isNaN(date.getTime())) return value;
  date.setUTCHours(date.getUTCHours() + hours);
  return date.toISOString().slice(0, 16);
}

export function TimeInput({
  value,
  onChange,
  label = "Timestamp",
  stepHours = 6,
  className,
}: TimeInputProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label className="text-xs font-mono font-medium text-[#8BA4C0] tracking-wider uppercase flex items-center gap-1.5">
        <Clock className="w-3 h-3" aria-hidden="true" />
        {label}
      </label>

      <div className="flex items-center gap-1.5">
        {/* Step back */}
        <Button
          variant="secondary"
          size="icon"
          aria-label={`Go back ${stepHours} hours`}
          onClick={() => onChange(stepDateTime(value, -stepHours))}
          className="flex-shrink-0 h-9 w-9"
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>

        {/* Input */}
        <input
          type="datetime-local"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            "flex-1 h-9 px-3",
            "bg-[#0D1626] text-[#F0F6FF] text-sm font-mono",
            "border border-[#1A2940] rounded-lg",
            "hover:border-[#243852]",
            "focus:outline-none focus:ring-2 focus:ring-sky-400/50 focus:border-sky-500/50",
            "transition-colors duration-150",
            "[color-scheme:dark]"
          )}
          aria-label="Forecast timestamp"
        />

        {/* Step forward */}
        <Button
          variant="secondary"
          size="icon"
          aria-label={`Go forward ${stepHours} hours`}
          onClick={() => onChange(stepDateTime(value, stepHours))}
          className="flex-shrink-0 h-9 w-9"
        >
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>

      <p className="text-[10px] font-mono text-[#4A6580]">
        ±{stepHours}h steps · UTC timezone
      </p>
    </div>
  );
}
