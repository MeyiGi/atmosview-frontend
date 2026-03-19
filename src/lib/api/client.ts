/**
 * lib/api/client.ts
 * Base API client with typed response handling and error normalization.
 * All API modules import from here — never use raw fetch elsewhere.
 */

import { API_BASE_URL } from "@/lib/constants/routes";
import type { ApiErrorShape } from "@/types/api";

// ─── Error Class ───────────────────────────────────────────────────────────

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }

  get isServerError(): boolean {
    return this.status >= 500;
  }
}

// ─── Response Helpers ──────────────────────────────────────────────────────

async function extractErrorMessage(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as ApiErrorShape;
    return body.detail ?? `HTTP ${res.status}`;
  } catch {
    return `HTTP ${res.status}: ${res.statusText}`;
  }
}

// ─── Typed Fetchers ────────────────────────────────────────────────────────

/**
 * Fetch JSON from a backend endpoint.
 * Throws ApiError on non-2xx responses.
 */
export async function fetchJson<T>(
  path: string,
  params?: Record<string, string | number | undefined>
): Promise<T> {
  const url = buildUrl(path, params);
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!res.ok) {
    const message = await extractErrorMessage(res);
    throw new ApiError(res.status, message);
  }

  return res.json() as Promise<T>;
}

/**
 * Fetch binary data (PNG image) from a backend endpoint.
 * Returns a URL suitable for <img src=...> via URL.createObjectURL().
 * Throws ApiError on non-2xx responses.
 */
export async function fetchImageUrl(
  path: string,
  params?: Record<string, string | number | undefined>
): Promise<string> {
  const url = buildUrl(path, params);
  const res = await fetch(url, {
    headers: { Accept: "image/png" },
    cache: "no-store",
  });

  if (!res.ok) {
    const message = await extractErrorMessage(res);
    throw new ApiError(res.status, message);
  }

  const blob = await res.blob();
  return URL.createObjectURL(blob);
}

// ─── URL Builder ───────────────────────────────────────────────────────────

export function buildUrl(
  path: string,
  params?: Record<string, string | number | undefined>
): string {
  const base = API_BASE_URL.replace(/\/$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${base}${normalizedPath}`);

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    });
  }

  return url.toString();
}
