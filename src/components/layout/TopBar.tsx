"use client";

/**
 * components/layout/TopBar.tsx
 * Page-level header with breadcrumb, title, and action slot.
 */

import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { NAV_ROUTES } from "@/lib/constants/routes";

type TopBarProps = {
  actions?: React.ReactNode;
};

export function TopBar({ actions }: TopBarProps) {
  const pathname = usePathname();
  const currentRoute = NAV_ROUTES.find((r) => pathname.startsWith(r.href));

  return (
    <header className="flex items-center justify-between h-14 px-6 border-b border-[#1A2940] bg-[#060B14]/80 backdrop-blur-sm flex-shrink-0">
      {/* Left: breadcrumb */}
      <div className="flex items-center gap-2.5">
        <span className="text-[#4A6580] text-xs font-mono">
          AtmosView
        </span>
        <span className="text-[#1A2940] text-xs font-mono">/</span>
        {currentRoute && (
          <>
            <span className="text-[#F0F6FF] text-xs font-mono font-medium">
              {currentRoute.label}
            </span>
            <Badge variant="dim" size="sm">
              {currentRoute.description}
            </Badge>
          </>
        )}
      </div>

      {/* Right: actions slot */}
      {actions && (
        <div className="flex items-center gap-2">{actions}</div>
      )}
    </header>
  );
}
