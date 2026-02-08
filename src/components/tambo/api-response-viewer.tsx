"use client";

/**
 * ApiResponseViewer – displays API response (status, headers, JSON/text body).
 * Used alongside ApiForm; can be pinned to canvas to show last response.
 */
import { cn } from "@/lib/utils";
import * as React from "react";
import { z } from "zod";

export const apiResponseViewerSchema = z.object({
  /** Response to display (from executeRequest or ApiForm onResponse) */
  response: z
    .object({
      ok: z.boolean(),
      status: z.number(),
      statusText: z.string(),
      data: z.string(),
      json: z.unknown().optional(),
      // Tambo does not support z.record(); use unknown so headers object still works at runtime
      headers: z.unknown().optional(),
    })
    .nullable()
    .optional()
    .describe("ExecuteRequestResult; when null/undefined shows placeholder"),
  title: z.string().optional().describe("Optional section title"),
  /** Max height for body (default 320px) */
  maxHeight: z.string().optional().describe("CSS max-height for response body"),
});

export type ApiResponseViewerProps = z.infer<typeof apiResponseViewerSchema>;

function safeStringify(value: unknown): string {
  try {
    return typeof value === "string"
      ? value
      : JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export const ApiResponseViewer = React.forwardRef<
  HTMLDivElement,
  ApiResponseViewerProps
>(({ response, title = "Response", maxHeight = "320px" }, ref) => {
  const body =
    response?.json != null
      ? safeStringify(response.json)
      : (response?.data != null ? String(response.data) : "");
  const status = response?.status ?? 0;
  const statusText = response?.statusText ?? "";
  const statusClass = response?.ok ? "text-green-600 dark:text-green-400" : "text-destructive";
  const headers =
    response?.headers != null &&
    typeof response.headers === "object" &&
    !Array.isArray(response.headers)
      ? (response.headers as Record<string, string>)
      : {};

  return (
    <div
      ref={ref}
      className="w-full rounded-2xl border border-border/60 bg-card/80 backdrop-blur-sm p-4 space-y-2 shadow-sm"
    >
      {title && (
        <h3 className="text-sm font-medium text-foreground">{title}</h3>
      )}
      {!response ? (
        <p className="text-sm text-muted-foreground">
          No response yet. Run a request from the API form.
        </p>
      ) : (
        <>
          <div className="flex items-center gap-2 flex-wrap">
            <span className={cn("text-sm font-semibold", statusClass)}>
              {status} {statusText}
            </span>
            {response.ok && (
              <span className="text-xs text-muted-foreground">OK</span>
            )}
          </div>
          {Object.keys(headers).length > 0 && (
            <details className="text-xs">
              <summary className="cursor-pointer text-muted-foreground">
                Headers
              </summary>
              <pre className="mt-2 font-mono bg-muted/40 rounded-xl border border-border/60 p-3 overflow-auto max-h-24">
                {Object.entries(headers)
                  .map(([k, v]) => `${k}: ${v}`)
                  .join("\n")}
              </pre>
            </details>
          )}
          <div>
            <span className="text-xs font-medium text-muted-foreground block mb-1">
              Body
            </span>
            <pre
              className="font-mono text-xs bg-muted/40 rounded-xl p-3 overflow-auto border border-border/60"
              style={{ maxHeight }}
            >
              {body || "(empty)"}
            </pre>
          </div>
        </>
      )}
    </div>
  );
});
ApiResponseViewer.displayName = "ApiResponseViewer";
