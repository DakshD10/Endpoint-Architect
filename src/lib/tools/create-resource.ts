/**
 * @file create-resource.ts
 * @description Tambo tool: POST to create a resource, validate body, store response, return created entity.
 */

import { executeRequest } from "@/lib/api-executor";
import { setLastApiResponse } from "@/lib/last-api-response-store";
import { z } from "zod";

export const createResourceSchema = z.object({
  url: z.string().describe("Full URL for POST (e.g. https://jsonplaceholder.typicode.com/posts)"),
  body: z.string().describe("JSON string body (e.g. {\"title\":\"foo\",\"body\":\"bar\",\"userId\":1})"),
});

export async function createResource(args: { url: string; body: string }): Promise<{
  ok: boolean;
  status: number;
  created: unknown;
  message: string;
}> {
  const url = args?.url ?? "";
  let bodyStr = args?.body ?? "{}";

  if (!url || typeof url !== "string") {
    return { ok: false, status: 0, created: null, message: "Missing URL." };
  }

  try {
    if (typeof bodyStr === "object") bodyStr = JSON.stringify(bodyStr);
    JSON.parse(bodyStr);
  } catch {
    return { ok: false, status: 0, created: null, message: "Body must be valid JSON." };
  }

  const result = await executeRequest({
    url,
    method: "post",
    headers: { "Content-Type": "application/json" },
    body: bodyStr,
  });

  setLastApiResponse({
    ok: result.ok,
    status: result.status,
    statusText: result.statusText,
    data: result.data,
    json: result.json,
    headers: result.headers,
    url,
    method: "post",
  });

  let created: unknown = result.json ?? null;
  if (created === null && result.data?.trim()) {
    try {
      created = JSON.parse(result.data);
    } catch {
      created = result.data;
    }
  }
  return {
    ok: result.ok,
    status: result.status,
    created,
    message: result.ok ? "Resource created. Use getLastApiResponse for full response." : result.statusText,
  };
}
