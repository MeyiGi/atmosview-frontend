/**
 * lib/constants/routes.ts
 * Navigation structure. Add new sections here — sidebar updates automatically.
 */

export type NavRoute = {
  href: string;
  label: string;
  shortLabel: string;
  description: string;
  icon: "satellite" | "layers" | "scroll-text" | "settings";
  badge?: string;
};

export const NAV_ROUTES: NavRoute[] = [
  {
    href: "/gfs",
    label: "GFS Explorer",
    shortLabel: "GFS",
    description: "Global Forecast System",
    icon: "satellite",
  },
  {
    href: "/wrf",
    label: "WRF Model",
    shortLabel: "WRF",
    description: "Regional Model Output",
    icon: "layers",
  },
  {
    href: "/logs",
    label: "Request Logs",
    shortLabel: "Logs",
    description: "API Audit Trail",
    icon: "scroll-text",
  },
] as const;

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
