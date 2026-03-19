/**
 * lib/api/logs.ts
 * Request audit log API calls.
 */

import { fetchJson } from "./client";
import type { LogsParams, RequestLog } from "@/types/api";

/**
 * Fetch recent API request logs.
 * Maps to: GET /logs?limit=N
 */
export async function fetchLogs({ limit = 50 }: LogsParams = {}): Promise<RequestLog[]> {
  return fetchJson<RequestLog[]>("/logs", { limit });
}
