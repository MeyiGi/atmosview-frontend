/**
 * components/ui/Badge.tsx
 * Flexible status/label badge with semantic variants.
 */

import { cn } from "@/lib/utils/cn";

type BadgeVariant = "default" | "sky" | "amber" | "emerald" | "rose" | "dim";
type BadgeSize = "sm" | "md";

type BadgeProps = {
  variant?: BadgeVariant;
  size?: BadgeSize;
  children: React.ReactNode;
  className?: string;
  dot?: boolean;
};

const variantStyles: Record<BadgeVariant, string> = {
  default: "bg-[#1A2940] text-[#8BA4C0] border-[#243852]",
  sky: "bg-sky-500/10 text-sky-300 border-sky-500/30",
  amber: "bg-amber-500/10 text-amber-400 border-amber-500/30",
  emerald: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
  rose: "bg-rose-500/10 text-rose-400 border-rose-500/30",
  dim: "bg-white/5 text-[#4A6580] border-white/10",
};

const dotStyles: Record<BadgeVariant, string> = {
  default: "bg-[#8BA4C0]",
  sky: "bg-sky-400",
  amber: "bg-amber-400",
  emerald: "bg-emerald-400",
  rose: "bg-rose-400",
  dim: "bg-[#4A6580]",
};

const sizeStyles: Record<BadgeSize, string> = {
  sm: "px-1.5 py-0.5 text-[10px] gap-1",
  md: "px-2.5 py-1 text-xs gap-1.5",
};

export function Badge({
  variant = "default",
  size = "md",
  children,
  className,
  dot = false,
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center font-mono font-medium tracking-wide border rounded-full",
        variantStyles[variant],
        sizeStyles[size],
        className
      )}
    >
      {dot && (
        <span
          className={cn("w-1.5 h-1.5 rounded-full flex-shrink-0", dotStyles[variant])}
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  );
}
