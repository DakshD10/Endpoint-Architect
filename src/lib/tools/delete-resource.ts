/**
 * @file delete-resource.ts
 * @description Tambo tool: DELETE by URL, store response, return success state.
 */

import { executeRequest } from "@/lib/api-executor";
import { setLastApiResponse } from "@/lib/last-api-response-store";
import { z } from "zod";

export const deleteResourceSchema = z.object({
  url: z.string().describe("Full URL to DELETE (e.g. https://jsonplaceholder.typicode.com/posts/1)"),
});

export async function deleteResource(args: { url: string }): Promise<{
  ok: boolean;
  status: number;
  message: string;
}> {
  const url = args?.url ?? "";

  if (!url || typeof url !== "string") {
    return { ok: false, status: 0, message: "Missing URL." };
  }

  const result = await executeRequest({
    url,
    method: "delete",
  });

  setLastApiResponse({
    ok: result.ok,
    status: result.status,
    statusText: result.statusText,
    data: result.data,
    json: result.json,
    headers: result.headers,
    url,
    method: "delete",
  });

  return {
    ok: result.ok,
    status: result.status,
    message: result.ok ? "Resource deleted." : result.statusText,
  };
}
