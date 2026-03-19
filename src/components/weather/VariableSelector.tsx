"use client";

/**
 * components/weather/VariableSelector.tsx
 * Grid of clickable variable cards. Generic over any variable descriptor
 * that has id, label, unit, and icon — works for both GFS and WRF.
 */

import {
  Thermometer,
  Gauge,
  CloudRain,
  Wind,
  Navigation,
  Droplets,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";

// ─── Icon map ──────────────────────────────────────────────────────────────

const IconMap = {
  thermometer: Thermometer,
  gauge: Gauge,
  "cloud-rain": CloudRain,
  wind: Wind,
  navigation: Navigation,
  droplets: Droplets,
} as const;

type IconKey = keyof typeof IconMap;

// ─── Generic descriptor shape ──────────────────────────────────────────────

export type VariableDescriptorBase = {
  id: string;
  label: string;
  unit: string;
  icon: IconKey;
};

// ─── VariableSelector ──────────────────────────────────────────────────────

type VariableSelectorProps = {
  variables: VariableDescriptorBase[];
  selected: string;
  onChange: (id: string) => void;
};

export function VariableSelector({
  variables,
  selected,
  onChange,
}: VariableSelectorProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Weather variable"
      className="grid grid-cols-2 sm:grid-cols-3 gap-2"
    >
      {variables.map((v) => (
        <VariableCard
          key={v.id}
          descriptor={v}
          isSelected={selected === v.id}
          onClick={() => onChange(v.id)}
        />
      ))}
    </div>
  );
}

// ─── VariableCard ──────────────────────────────────────────────────────────

type VariableCardProps = {
  descriptor: VariableDescriptorBase;
  isSelected: boolean;
  onClick: () => void;
};

function VariableCard({ descriptor, isSelected, onClick }: VariableCardProps) {
  const Icon = IconMap[descriptor.icon];

  return (
    <button
      role="radio"
      aria-checked={isSelected}
      onClick={onClick}
      className={cn(
        "relative flex flex-col gap-2 p-3 rounded-xl text-left",
        "border transition-all duration-200",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60",
        "group",
        isSelected
          ? [
              "bg-sky-500/8 border-sky-500/40",
              "shadow-[0_0_0_1px_rgba(56,189,248,0.15),0_4px_16px_rgba(56,189,248,0.08)]",
            ].join(" ")
          : [
              "bg-[#0D1626] border-[#1A2940]",
              "hover:bg-[#111D30] hover:border-[#243852]",
            ].join(" ")
      )}
    >
      {/* Selected accent line */}
      {isSelected && (
        <span
          className="absolute top-0 left-3 right-3 h-px bg-gradient-to-r from-transparent via-sky-400/60 to-transparent"
          aria-hidden="true"
        />
      )}

      {/* Icon */}
      <div
        className={cn(
          "w-7 h-7 rounded-lg flex items-center justify-center transition-colors",
          isSelected
            ? "bg-sky-500/15 text-sky-400"
            : "bg-[#111D30] text-[#4A6580] group-hover:text-[#8BA4C0]"
        )}
      >
        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
      </div>

      {/* Labels */}
      <div>
        <span
          className={cn(
            "block text-xs font-display font-semibold leading-tight transition-colors",
            isSelected ? "text-[#F0F6FF]" : "text-[#8BA4C0] group-hover:text-[#F0F6FF]"
          )}
        >
          {descriptor.label}
        </span>
        <span className="block text-[10px] font-mono text-[#4A6580] mt-0.5">
          {descriptor.unit}
        </span>
      </div>
    </button>
  );
}
