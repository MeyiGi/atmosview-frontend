/**
 * components/ui/Card.tsx
 * Surface card with optional accent border and hover behavior.
 */

import { cn } from "@/lib/utils/cn";
import type { HTMLAttributes } from "react";

type CardVariant = "default" | "raised" | "ghost" | "accent-sky" | "accent-amber";

type CardProps = HTMLAttributes<HTMLDivElement> & {
  variant?: CardVariant;
  noPadding?: boolean;
};

const variantStyles: Record<CardVariant, string> = {
  default: [
    "bg-[#0D1626] border border-[#1A2940]",
    "shadow-[0_1px_3px_rgba(0,0,0,0.4),0_4px_24px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.04)]",
    "hover:border-[#243852] hover:shadow-[0_2px_8px_rgba(0,0,0,0.5),0_8px_32px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.06)]",
    "transition-[border-color,box-shadow] duration-200",
  ].join(" "),
  raised: [
    "bg-[#111D30] border border-[#243852]",
    "shadow-[0_1px_2px_rgba(0,0,0,0.3)]",
  ].join(" "),
  ghost: "bg-transparent border border-transparent",
  "accent-sky": [
    "bg-[#0D1626] border border-sky-500/30",
    "shadow-[0_0_0_1px_rgba(56,189,248,0.1),0_4px_24px_rgba(0,0,0,0.3)]",
  ].join(" "),
  "accent-amber": [
    "bg-[#0D1626] border border-amber-500/30",
    "shadow-[0_0_0_1px_rgba(245,158,11,0.1),0_4px_24px_rgba(0,0,0,0.3)]",
  ].join(" "),
};

export function Card({
  variant = "default",
  noPadding = false,
  children,
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-xl",
        variantStyles[variant],
        !noPadding && "p-5",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

// ─── Compound sub-components ───────────────────────────────────────────────

type CardHeaderProps = HTMLAttributes<HTMLDivElement>;

export function CardHeader({ children, className, ...props }: CardHeaderProps) {
  return (
    <div
      className={cn("flex items-center justify-between mb-4", className)}
      {...props}
    >
      {children}
    </div>
  );
}

type CardTitleProps = HTMLAttributes<HTMLHeadingElement> & {
  as?: "h1" | "h2" | "h3" | "h4";
};

export function CardTitle({
  as: Tag = "h3",
  children,
  className,
  ...props
}: CardTitleProps) {
  return (
    <Tag
      className={cn(
        "font-display font-semibold text-[#F0F6FF] text-sm tracking-wide",
        className
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}

export function CardDivider({ className }: { className?: string }) {
  return (
    <div
      className={cn("h-px bg-[#1A2940] my-4", className)}
      aria-hidden="true"
    />
  );
}
