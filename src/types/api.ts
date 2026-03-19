/* ─────────────────────────────────────────────────────────────────────────────
   types/api.ts
   Single source of truth for all backend API shapes.
   Update here when the backend contract changes.
───────────────────────────────────────────────────────────────────────────── */

// ─── Shared ────────────────────────────────────────────────────────────────

export type ApiErrorShape = {
  detail: string;
};

// ─── GFS / GRIB Weather Maps ───────────────────────────────────────────────

/**
 * Variables supported by GET /weather/{variable}
 * Matches the backend registry in application/variable_specs/
 */
export type GfsVariableId =
  | "temperature"
  | "pressure"
  | "precipitation"
  | "wind_speed"
  | "wind_direction"
  | "humidity";

export type GfsMapParams = {
  variable: GfsVariableId;
  /** ISO 8601 datetime string, e.g. "2025-01-29T00:00" */
  time: string;
};

// ─── WRF Model Maps ────────────────────────────────────────────────────────

/** Metrics supported by GET /wrf/{metric} */
export type WrfMetricId =
  | "temperature"
  | "pressure"
  | "precipitation"
  | "wind"
  | "humidity";

export type WrfMapParams = {
  metric: WrfMetricId;
  /**
   * WRF timestamp format: "2026-03-12_120000" or "2026-03-12_12:00:00"
   * Omit to use the latest available file.
   */
  time?: string;
};

/** Response from GET /wrf/meta */
export type WrfMeta = {
  /** [[lat_min, lon_min], [lat_max, lon_max]] */
  bounds: [[number, number], [number, number]];
  /** Available WRF output timestamps in display format */
  available_times: string[];
};

// ─── Request Logs ──────────────────────────────────────────────────────────

export type LogStatus = "success" | "error";

export type RequestLog = {
  id: number;
  endpoint: string;
  requested_time: string;
  status: LogStatus;
  error_message: string | null;
  /** ISO 8601 datetime string */
  created_at: string;
};

export type LogsParams = {
  limit?: number;
};

// ─── Weather Grid Data ─────────────────────────────────────────────────────────

/**
 * Raw grid data returned by GET /weather/{variable}/grid
 * and GET /wrf/{metric}/grid.
 * The frontend uses this to render a colour field on a canvas element.
 */
export type WeatherGridData = {
  variable:  string;
  unit:      string;
  /** ISO-8601 or "latest" */
  time:      string;
  lat_min:   number;
  lat_max:   number;
  lon_min:   number;
  lon_max:   number;
  /** 1-D array of latitude values, south→north */
  lats:      number[];
  /** 1-D array of longitude values, west→east */
  lons:      number[];
  /**
   * 2-D array of float values, shape [lats.length][lons.length].
   * null means the cell is masked/missing.
   */
  values:    (number | null)[][];
};
