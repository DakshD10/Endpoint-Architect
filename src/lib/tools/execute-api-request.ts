/**
 * @file execute-api-request.ts
 * @description Tambo tool: runs GET/POST (or other) request, stores response globally, returns summary.
 */

import { executeRequest } from "@/lib/api-executor";
import { setLastApiResponse } from "@/lib/last-api-response-store";
import { z } from "zod";

export const executeApiRequestSchema = z.object({
  url: z.string().describe("Full URL to call (e.g. https://jsonplaceholder.typicode.com/posts)"),
  method: z.enum(["get", "post", "put", "patch", "delete"]).default("get"),
  body: z.string().optional().describe("JSON string body for POST/PUT/PATCH"),
});

export async function executeApiRequest(args: {
  url: string;
  method?: "get" | "post" | "put" | "patch" | "delete";
  body?: string;
}): Promise<{
  ok: boolean;
  status: number;
  statusText: string;
  hasData: boolean;
  message: string;
}> {
  const url = args?.url ?? "";
  const method = (args?.method ?? "get").toLowerCase();
  const body = args?.body;

  if (!url || typeof url !== "string") {
    return {
      ok: false,
      status: 0,
      statusText: "Missing URL",
      hasData: false,
      message: "Please provide a valid URL.",
    };
  }

  const result = await executeRequest({
    url,
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body,
  });

  setLastApiResponse({
    ok: result.ok,
    status: result.status,
    statusText: result.statusText,
    data: result.data,
    json: result.json,
    headers: result.headers,
    url,
    method,
  });

  return {
    ok: result.ok,
    status: result.status,
    statusText: result.statusText,
    hasData: Boolean(result.json ?? (result.data && result.data.trim())),
    message: result.ok
      ? "Request succeeded. Use getLastApiResponse to get data for charts or tables."
      : `Request failed: ${result.status} ${result.statusText}`,
  };
}
