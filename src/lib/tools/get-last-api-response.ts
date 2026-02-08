/**
 * @file get-last-api-response.ts
 * @description Tambo tool: returns the most recent API response from the shared store.
 * AI uses this to visualize data (chart, table) or show feedback after POST/DELETE.
 */

import { getLastApiResponseStore } from "@/lib/last-api-response-store";

export function getLastApiResponse(): {
  response: unknown;
  ok: boolean;
  status: number;
  hasData: boolean;
} {
  const res = getLastApiResponseStore();
  if (!res) {
    return { response: null, ok: false, status: 0, hasData: false };
  }
  return {
    response: res.json ?? res.data,
    ok: res.ok,
    status: res.status,
    hasData: Boolean(res.json ?? (res.data && res.data.trim())),
  };
}
