/**
 * components/ui/Button.tsx
 * Versatile button with size and variant system.
 */

import { cn } from "@/lib/utils/cn";
import { type ButtonHTMLAttributes, forwardRef } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg" | "icon";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
};

const variantStyles: Record<ButtonVariant, string> = {
  primary: [
    "bg-sky-500 text-white border-transparent",
    "hover:bg-sky-400 active:bg-sky-600",
    "shadow-[0_1px_2px_rgba(0,0,0,0.3),0_0_16px_rgba(14,165,233,0.2)]",
    "hover:shadow-[0_2px_8px_rgba(0,0,0,0.4),0_0_24px_rgba(56,189,248,0.3)]",
    "disabled:bg-sky-500/30 disabled:text-sky-300/40 disabled:shadow-none disabled:cursor-not-allowed",
  ].join(" "),
  secondary: [
    "bg-[#111D30] text-[#F0F6FF] border-[#1A2940]",
    "hover:bg-[#162338] hover:border-[#243852]",
    "active:bg-[#0D1626]",
    "disabled:opacity-40 disabled:cursor-not-allowed",
  ].join(" "),
  ghost: [
    "bg-transparent text-[#8BA4C0] border-transparent",
    "hover:bg-[#111D30] hover:text-[#F0F6FF] hover:border-[#1A2940]",
    "active:bg-[#0D1626]",
    "disabled:opacity-40 disabled:cursor-not-allowed",
  ].join(" "),
  danger: [
    "bg-rose-500/10 text-rose-400 border-rose-500/30",
    "hover:bg-rose-500/20 hover:border-rose-500/50",
    "active:bg-rose-500/30",
    "disabled:opacity-40 disabled:cursor-not-allowed",
  ].join(" "),
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "h-7 px-3 text-xs gap-1.5",
  md: "h-9 px-4 text-sm gap-2",
  lg: "h-11 px-6 text-base gap-2.5",
  icon: "h-9 w-9 p-0",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "secondary",
      size = "md",
      isLoading = false,
      children,
      className,
      disabled,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          "inline-flex items-center justify-center",
          "font-body font-medium tracking-wide",
          "border rounded-lg",
          "transition-all duration-150 ease-out",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-1 focus-visible:ring-offset-[#060B14]",
          "select-none",
          variantStyles[variant],
          sizeStyles[size],
          className
        )}
        {...props}
      >
        {isLoading ? (
          <>
            <LoadingSpinner size={size} />
            {children}
          </>
        ) : (
          children
        )}
      </button>
    );
  }
);

Button.displayName = "Button";

// ─── Internal spinner ──────────────────────────────────────────────────────

function LoadingSpinner({ size }: { size: ButtonSize }) {
  const spinnerSize = size === "sm" ? "w-3 h-3" : "w-4 h-4";
  return (
    <svg
      className={cn("animate-spin text-current", spinnerSize)}
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
      />
    </svg>
  );
}
