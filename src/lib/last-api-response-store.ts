/**
 * @file last-api-response-store.ts
 * @description Global store for the most recent API response so tools (getLastApiResponse)
 * and components (charts, tables) can use it. Set by executeApiRequest tool and ApiForm.
 */

export interface StoredApiResponse {
  ok: boolean;
  status: number;
  statusText: string;
  data: string;
  json?: unknown;
  headers: Record<string, string>;
  /** Optional: URL that was called (for display). */
  url?: string;
  /** Optional: HTTP method. */
  method?: string;
}

let lastResponse: StoredApiResponse | null = null;

export function setLastApiResponse(response: StoredApiResponse | null): void {
  lastResponse = response;
}

export function getLastApiResponseStore(): StoredApiResponse | null {
  return lastResponse;
}
