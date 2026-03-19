/**
 * lib/utils/datetime.ts
 * Datetime formatting and parsing helpers for weather timestamps.
 * All helpers are pure functions with no side-effects.
 */

/**
 * Format an ISO 8601 datetime string for display.
 * e.g. "2025-01-29T00:00" → "Jan 29, 2025 · 00:00 UTC"
 */
export function formatDisplayDateTime(isoString: string): string {
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return isoString;

    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
      hour12: false,
    })
      .format(date)
      .replace(",", " ·")
      .concat(" UTC");
  } catch {
    return isoString;
  }
}

/**
 * Format a full ISO 8601 datetime string for display (shorter version).
 * e.g. "2025-01-29T14:30:00" → "Jan 29, 14:30"
 */
export function formatShortDateTime(isoString: string): string {
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return isoString;

    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
      hour12: false,
    }).format(date);
  } catch {
    return isoString;
  }
}

/**
 * Format a WRF-style timestamp for display.
 * e.g. "2026-03-12_120000" → "Mar 12, 2026 · 12:00 UTC"
 */
export function formatWrfTimestamp(wrfTime: string): string {
  try {
    // WRF format: "YYYY-MM-DD_HHMMSS" or "YYYY-MM-DD_HH:MM:SS"
    const normalized = wrfTime.replace(
      /(\d{4}-\d{2}-\d{2})_(\d{2})(\d{2})(\d{2})/,
      "$1T$2:$3:$4"
    );
    return formatDisplayDateTime(normalized);
  } catch {
    return wrfTime;
  }
}

/**
 * Get a browser-compatible datetime-local value from an ISO string.
 * e.g. "2025-01-29T00:00:00" → "2025-01-29T00:00"
 */
export function toDatetimeLocalValue(isoString: string): string {
  return isoString.slice(0, 16);
}

/**
 * Get a default GFS query time: yesterday at 00:00 UTC.
 * GFS data is typically available with a 6–12 hour lag.
 */
export function getDefaultGfsTime(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  d.setUTCHours(0, 0, 0, 0);
  return toDatetimeLocalValue(d.toISOString());
}

/**
 * Format "time ago" from an ISO datetime string.
 * e.g. "2025-01-29T14:30:00" → "3 hours ago"
 */
export function formatTimeAgo(isoString: string): string {
  try {
    const then = new Date(isoString).getTime();
    const now = Date.now();
    const diffMs = now - then;

    const seconds = Math.floor(diffMs / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  } catch {
    return isoString;
  }
}
