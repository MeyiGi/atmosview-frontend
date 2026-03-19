"use client";

/**
 * components/layout/Sidebar.tsx
 * Primary navigation sidebar with route-aware active states.
 */

import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Satellite,
  Layers,
  ScrollText,
  Activity,
  Wind,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { NAV_ROUTES, type NavRoute } from "@/lib/constants/routes";
import { StatusDot } from "@/components/ui/StatusDot";

// ─── Icon map ──────────────────────────────────────────────────────────────

const IconMap: Record<NavRoute["icon"], React.ComponentType<{ className?: string }>> = {
  satellite: Satellite,
  layers: Layers,
  "scroll-text": ScrollText,
  settings: Activity,
};

// ─── Sidebar Component ─────────────────────────────────────────────────────

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "flex flex-col h-full w-[220px] shrink-0",
        "bg-[#060B14] border-r border-[#1A2940]"
      )}
      aria-label="Primary navigation"
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-[#1A2940]">
        <div className="relative flex-shrink-0">
          <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-500/30 flex items-center justify-center">
            <Wind className="w-4 h-4 text-sky-400" />
          </div>
          <StatusDot
            variant="live"
            pulse
            className="absolute -top-0.5 -right-0.5"
          />
        </div>
        <div className="min-w-0">
          <p className="font-display font-bold text-sm text-[#F0F6FF] tracking-wide leading-none">
            AtmosView
          </p>
          <p className="text-[10px] text-[#4A6580] font-mono mt-0.5 tracking-wider uppercase">
            Met Platform
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-0.5" role="navigation">
        <p className="px-2 mb-3 text-[9px] font-mono font-semibold tracking-[0.15em] text-[#4A6580] uppercase">
          Data Sources
        </p>

        {NAV_ROUTES.map((route) => (
          <NavItem
            key={route.href}
            route={route}
            isActive={pathname.startsWith(route.href)}
          />
        ))}
      </nav>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-[#1A2940]">
        <div className="flex items-center gap-2">
          <StatusDot variant="live" pulse />
          <span className="text-[10px] font-mono text-[#4A6580] tracking-wide">
            API connected
          </span>
        </div>
        <p className="mt-1.5 text-[9px] text-[#1A2940] font-mono">
          Central Asia · 35–55°N · 50–90°E
        </p>
      </div>
    </aside>
  );
}

// ─── NavItem ───────────────────────────────────────────────────────────────

type NavItemProps = {
  route: NavRoute;
  isActive: boolean;
};

function NavItem({ route, isActive }: NavItemProps) {
  const Icon = IconMap[route.icon];

  return (
    <Link
      href={route.href}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "group relative flex items-center gap-3 px-2.5 py-2.5 rounded-lg",
        "text-sm font-body transition-all duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60",
        isActive
          ? [
              "bg-sky-500/10 text-[#F0F6FF]",
              "border border-sky-500/20",
              "shadow-[inset_0_1px_0_rgba(56,189,248,0.1)]",
            ].join(" ")
          : [
              "text-[#8BA4C0] border border-transparent",
              "hover:bg-[#0D1626] hover:text-[#F0F6FF] hover:border-[#1A2940]",
            ].join(" ")
      )}
    >
      {/* Active indicator bar */}
      {isActive && (
        <span
          className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-sky-400 rounded-full"
          aria-hidden="true"
        />
      )}

      <Icon
        className={cn(
          "w-4 h-4 flex-shrink-0 transition-colors",
          isActive ? "text-sky-400" : "text-[#4A6580] group-hover:text-[#8BA4C0]"
        )}
        aria-hidden="true"
      />

      <div className="flex-1 min-w-0">
        <span className="block font-medium text-xs leading-tight">
          {route.label}
        </span>
        <span
          className={cn(
            "block text-[10px] leading-tight mt-0.5 font-mono",
            isActive ? "text-sky-400/70" : "text-[#4A6580]"
          )}
        >
          {route.description}
        </span>
      </div>

      <ChevronRight
        className={cn(
          "w-3 h-3 flex-shrink-0 transition-all duration-150",
          isActive ? "text-sky-400/60" : "text-transparent group-hover:text-[#4A6580]"
        )}
        aria-hidden="true"
      />
    </Link>
  );
}
