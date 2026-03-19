/**
 * components/ui/StatusDot.tsx
 * Animated status indicator dot.
 */

import { cn } from "@/lib/utils/cn";

type StatusVariant = "live" | "success" | "warning" | "error" | "idle";

type StatusDotProps = {
  variant?: StatusVariant;
  label?: string;
  className?: string;
  pulse?: boolean;
};

const dotColor: Record<StatusVariant, string> = {
  live: "bg-emerald-400",
  success: "bg-emerald-400",
  warning: "bg-amber-400",
  error: "bg-rose-400",
  idle: "bg-[#4A6580]",
};

const ringColor: Record<StatusVariant, string> = {
  live: "bg-emerald-400/30",
  success: "bg-emerald-400/30",
  warning: "bg-amber-400/30",
  error: "bg-rose-400/30",
  idle: "bg-[#4A6580]/30",
};

export function StatusDot({
  variant = "idle",
  label,
  className,
  pulse = false,
}: StatusDotProps) {
  const shouldPulse = pulse || variant === "live";

  return (
    <span
      role="status"
      aria-label={label ?? variant}
      className={cn("relative inline-flex items-center justify-center", className)}
    >
      {shouldPulse && (
        <span
          className={cn(
            "absolute inline-flex w-full h-full rounded-full animate-ping opacity-75",
            ringColor[variant]
          )}
          aria-hidden="true"
        />
      )}
      <span className={cn("relative inline-flex w-2 h-2 rounded-full", dotColor[variant])} />
    </span>
  );
}

// ─── EmptyState ────────────────────────────────────────────────────────────

type EmptyStateProps = {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
};

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 py-16 px-8 text-center",
        className
      )}
    >
      {icon && (
        <div className="w-12 h-12 rounded-full bg-[#111D30] border border-[#1A2940] flex items-center justify-center text-[#4A6580] mb-1">
          {icon}
        </div>
      )}
      <p className="font-display font-semibold text-sm text-[#8BA4C0]">{title}</p>
      {description && (
        <p className="text-xs text-[#4A6580] max-w-xs leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

// ─── ErrorState ────────────────────────────────────────────────────────────

type ErrorStateProps = {
  title?: string;
  message: string;
  onRetry?: () => void;
  className?: string;
};

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center gap-3 py-12 px-8 text-center",
        className
      )}
    >
      <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
        <svg
          className="w-5 h-5 text-rose-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
          />
        </svg>
      </div>
      <div className="space-y-1">
        <p className="font-display font-semibold text-sm text-[#F0F6FF]">{title}</p>
        <p className="text-xs text-[#8BA4C0] max-w-xs leading-relaxed font-mono">{message}</p>
      </div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-1 text-xs text-sky-400 hover:text-sky-300 underline underline-offset-2 transition-colors"
        >
          Try again
        </button>
      )}
    </div>
  );
}
