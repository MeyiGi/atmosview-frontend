/**
 * components/ui/Skeleton.tsx
 * Shimmer loading placeholder.
 */

import { cn } from "@/lib/utils/cn";

type SkeletonProps = {
  className?: string;
  rounded?: "sm" | "md" | "lg" | "full";
};

const roundedStyles = {
  sm: "rounded",
  md: "rounded-md",
  lg: "rounded-xl",
  full: "rounded-full",
};

export function Skeleton({ className, rounded = "md" }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "skeleton-shimmer",
        roundedStyles[rounded],
        className
      )}
    />
  );
}

/** Pre-composed skeleton for map images */
export function MapSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative w-full aspect-[4/3] rounded-xl overflow-hidden",
        "bg-[#0D1626] border border-[#1A2940]",
        className
      )}
      aria-label="Loading map…"
      role="status"
    >
      <div className="skeleton-shimmer absolute inset-0" />
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-[#1A2940] border-t-sky-400 animate-spin" />
        <span className="text-[#4A6580] text-xs font-mono tracking-widest uppercase">
          Rendering…
        </span>
      </div>
    </div>
  );
}
