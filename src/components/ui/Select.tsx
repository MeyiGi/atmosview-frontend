/**
 * components/ui/Select.tsx
 * Styled native select element wrapped for consistent design.
 */

"use client";

import { cn } from "@/lib/utils/cn";
import { ChevronDown } from "lucide-react";
import type { SelectHTMLAttributes } from "react";

type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> & {
  options: SelectOption[];
  label?: string;
  hint?: string;
  error?: string;
  fullWidth?: boolean;
};

export function Select({
  options,
  label,
  hint,
  error,
  fullWidth = false,
  className,
  id,
  ...props
}: SelectProps) {
  const selectId = id ?? label?.toLowerCase().replace(/\s+/g, "-");

  return (
    <div className={cn("flex flex-col gap-1.5", fullWidth && "w-full")}>
      {label && (
        <label
          htmlFor={selectId}
          className="text-xs font-mono font-medium text-[#8BA4C0] tracking-wider uppercase"
        >
          {label}
        </label>
      )}

      <div className={cn("relative", fullWidth && "w-full")}>
        <select
          id={selectId}
          className={cn(
            "appearance-none w-full h-9",
            "bg-[#0D1626] text-[#F0F6FF] text-sm",
            "border rounded-lg px-3 pr-8",
            "font-body leading-none",
            error ? "border-rose-500/50" : "border-[#1A2940]",
            "hover:border-[#243852]",
            "focus:outline-none focus:ring-2 focus:ring-sky-400/50 focus:border-sky-500/50",
            "transition-colors duration-150",
            "disabled:opacity-40 disabled:cursor-not-allowed",
            "cursor-pointer",
            "[&>option]:bg-[#0D1626] [&>option]:text-[#F0F6FF]",
            className
          )}
          {...props}
        >
          {options.map(({ value, label, disabled }) => (
            <option key={value} value={value} disabled={disabled}>
              {label}
            </option>
          ))}
        </select>

        <ChevronDown
          className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#4A6580] pointer-events-none"
          aria-hidden="true"
        />
      </div>

      {(hint || error) && (
        <p className={cn("text-xs", error ? "text-rose-400" : "text-[#4A6580]")}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}
