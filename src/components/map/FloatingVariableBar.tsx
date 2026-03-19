"use client";

/**
 * FloatingVariableBar.tsx — clean minimal variable selector.
 * Simple text list, no glows, no icons, no glass effects.
 */

import { cn } from "@/lib/utils/cn";
import type { VariableDescriptorBase } from "@/components/weather/VariableSelector";

type Props = {
  variables: VariableDescriptorBase[];
  selected:  string;
  onChange:  (id: string) => void;
};

export function FloatingVariableBar({ variables, selected, onChange }: Props) {
  return (
    <div
      role="radiogroup"
      aria-label="Weather variable"
      className={cn(
        "absolute left-3 top-1/2 -translate-y-1/2 z-[1000]",
        "flex flex-col",
        "bg-[#0a1628]/90 border border-white/10 rounded-lg overflow-hidden",
        "backdrop-blur-sm"
      )}
    >
      {variables.map((v) => (
        <button
          key={v.id}
          role="radio"
          aria-checked={selected === v.id}
          onClick={() => onChange(v.id)}
          className={cn(
            "px-3 py-2 text-left text-[11px] font-mono tracking-wide transition-colors",
            "border-b border-white/5 last:border-b-0",
            selected === v.id
              ? "bg-white/10 text-white"
              : "text-white/40 hover:text-white/70 hover:bg-white/5"
          )}
        >
          {v.shortLabel ?? v.label}
        </button>
      ))}
    </div>
  );
}
