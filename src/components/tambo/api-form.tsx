"use client";

/**
 * ApiForm – dynamic form for a single endpoint: path params, query params, request body.
 * Defensive against partial/undefined props from LLM: guards endpoint, no reliance on endpoint.key.
 */
import { buildUrl, executeRequest, type ExecuteRequestResult } from "@/lib/api-executor";
import { setLastApiResponse } from "@/lib/last-api-response-store";
import type { OpenAPIParameter } from "@/lib/openapi-types";
import { cn } from "@/lib/utils";
import { Loader2, Send } from "lucide-react";
import * as React from "react";
import { z } from "zod";


const paramSchema = z.object({
  name: z.string(),
  in: z.enum(["path", "query", "header", "cookie"]),
  required: z.boolean().optional(),
  description: z.string().optional(),
  schema: z.any().optional(),
});

export const apiFormSchema = z.object({
  /** Parsed endpoint. Optional so component can render placeholder when LLM has not sent it yet. */
  endpoint: z
    .object({
      key: z.string().optional(),
      method: z.string(),
      path: z.string(),
      pathParams: z.array(paramSchema).optional().default([]),
      queryParams: z.array(paramSchema).optional().default([]),
      requestBody: z.any().optional(),
      summary: z.string().optional(),
    })
    .optional()
    .describe("The API endpoint to build the form for"),
  baseUrl: z.string().optional().describe("Base URL for requests"),
  onResponse: z
    .function()
    .args(z.any())
    .returns(z.void())
    .optional()
    .describe("Called with ExecuteRequestResult when request completes"),
  title: z.string().optional().describe("Optional form title"),
});

export type ApiFormProps = z.infer<typeof apiFormSchema>;

/** Stable id for an endpoint; never rely on endpoint.key from LLM. */
function getEndpointId(endpoint: { method?: string; path?: string } | undefined): string {
  if (!endpoint) return "";
  const method = endpoint.method ?? "";
  const path = endpoint.path ?? "";
  return `${method}:${path}`;
}

/** True if we have enough to render the form (method + path). */
function hasValidEndpoint(endpoint: ApiFormProps["endpoint"]): boolean {
  return (
    endpoint != null &&
    typeof endpoint === "object" &&
    typeof endpoint.method === "string" &&
    endpoint.method.length > 0 &&
    typeof endpoint.path === "string" &&
    endpoint.path.length > 0
  );
}

function ParamInput({
  param,
  value,
  onChange,
  className,
}: {
  param: OpenAPIParameter & { name?: string };
  value: string;
  onChange: (v: string) => void;
  className?: string;
}) {
  const name = param?.name ?? "param";
  const id = `param-${name}`;
  const isPath = param?.in === "path";
  return (
    <div className={cn("group", className)}>
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground mb-1.5 block group-focus-within:text-primary transition-colors">
        {name}
        {param?.required && <span className="text-destructive ml-0.5">*</span>}
        {param?.description && (
          <span className="text-muted-foreground/70 font-normal ml-1">
            — {param.description}
          </span>
        )}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={
          param?.schema?.default != null
            ? String(param.schema.default)
            : isPath
              ? `{${name}}`
              : ""
        }
        className="w-full h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-all font-mono shadow-sm"
      />
    </div>
  );
}

export const ApiForm = React.forwardRef<HTMLDivElement, ApiFormProps>(
  ({ endpoint, baseUrl = "", onResponse, title }, ref) => {
    const [pathValues, setPathValues] = React.useState<Record<string, string>>({});
    const [queryValues, setQueryValues] = React.useState<Record<string, string>>({});
    const [bodyText, setBodyText] = React.useState("{}");
    const [loading, setLoading] = React.useState(false);
    const [lastResponse, setLastResponse] = React.useState<ExecuteRequestResult | null>(null);
    const [validationError, setValidationError] = React.useState<string | null>(null);
   

    const pathParams = endpoint?.pathParams ?? [];
    const queryParams = endpoint?.queryParams ?? [];
    const requestBody = endpoint?.requestBody;
    const method = endpoint?.method ?? "get";
    const path = endpoint?.path ?? "";
    const endpointId = getEndpointId(endpoint);

    React.useEffect(() => {
      if (!hasValidEndpoint(endpoint)) return;
      const pathInit: Record<string, string> = {};
      pathParams.forEach((p) => {
        const n = p?.name;
        if (n) pathInit[n] = pathValues[n] ?? "";
      });
      setPathValues((prev) => ({ ...pathInit, ...prev }));
      const queryInit: Record<string, string> = {};
      queryParams.forEach((p) => {
        const n = p?.name;
        if (n) queryInit[n] = queryValues[n] ?? "";
      });
      setQueryValues((prev) => ({ ...queryInit, ...prev }));
    }, [endpointId]); // eslint-disable-line react-hooks/exhaustive-deps

    const handleSubmit = React.useCallback(
      async (e: React.FormEvent) => {
        e.preventDefault();
        if (!hasValidEndpoint(endpoint)) return;
        setValidationError(null);
        const missingPath = pathParams
          .filter((p) => p?.required)
          .find((p) => p?.name && !(pathValues[p.name]?.trim()));
        if (missingPath?.name) {
          setValidationError(`Path parameter "${missingPath.name}" is required.`);
          return;
        }
        const bodyContent = requestBody?.content?.["application/json"];
        if (bodyContent && bodyText.trim()) {
          try {
            JSON.parse(bodyText);
          } catch {
            setValidationError("Request body must be valid JSON.");
            return;
          }
        }
        setLoading(true);
        setLastResponse(null);
        try {
          const url = buildUrl(baseUrl, path, pathValues);
          const body =
            bodyContent && bodyText.trim() ? bodyText : undefined;
          const result = await executeRequest({
            url,
            method,
            query: Object.keys(queryValues).length ? queryValues : undefined,
            headers: body ? { "Content-Type": "application/json" } : undefined,
            body,
          });
          setLastResponse(result);
          setLastApiResponse({
            ok: result.ok,
            status: result.status,
            statusText: result.statusText,
            data: result.data,
            json: result.json,
            headers: result.headers,
            method,
            url: buildUrl(baseUrl, path, pathValues),
          });
          onResponse?.(result);
        } catch {
          // Error already surfaced via setLastApiResponse / onResponse
        } finally {
          setLoading(false);
        }
      },
      // pathParams/requestBody derived from endpoint; omit to avoid unstable deps
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [baseUrl, endpoint, path, method, pathValues, queryValues, bodyText, onResponse],
    );

    const setPath = (name: string, value: string) =>
      setPathValues((prev) => ({ ...prev, [name]: value }));
    const setQuery = (name: string, value: string) =>
      setQueryValues((prev) => ({ ...prev, [name]: value }));

    if (!hasValidEndpoint(endpoint)) {
      return (
        <div
          ref={ref}
          className="w-full rounded-xl border border-dashed border-border bg-muted/20 p-8 flex flex-col items-center justify-center text-center"
        >
          {title && (
            <h3 className="text-sm font-medium text-foreground mb-2">{title}</h3>
          )}
          <div className="text-sm text-muted-foreground">
            Select an endpoint from the sidebar to start debugging.
          </div>
        </div>
      );
    }

    return (
      <div
        ref={ref}
        className="w-full rounded-xl border border-border bg-card p-6 shadow-sm"
      >
        {title && (
          <h3 className="text-sm font-medium text-foreground mb-4">{title}</h3>
        )}
        <div className="flex items-center gap-2 mb-6 p-2 rounded-lg bg-muted/50 border border-border/50">
             <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shadow-emerald-500/50" />
             <p className="text-xs font-mono text-muted-foreground truncate max-w-full">
                {baseUrl}
            </p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {pathParams.length > 0 && (
            <div className="space-y-3">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                Path Parameters
              </span>
              <div className="grid gap-3">
                {pathParams.map((p, i) => (
                    <ParamInput
                    key={p?.name ?? `path-${i}`}
                    param={p}
                    value={p?.name ? pathValues[p.name] ?? "" : ""}
                    onChange={(v) => {
                        if (p?.name) setPath(p.name, v);
                    }}
                    />
                ))}
              </div>
            </div>
          )}
          
          {queryParams.length > 0 && (
            <div className="space-y-3">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                Query Parameters
              </span>
              <div className="grid gap-3">
                {queryParams.map((p, i) => (
                    <ParamInput
                    key={p?.name ?? `query-${i}`}
                    param={p}
                    value={p?.name ? queryValues[p.name] ?? "" : ""}
                    onChange={(v) => {
                        if (p?.name) setQuery(p.name, v);
                    }}
                    />
                ))}
            </div>
            </div>
          )}
          
          {requestBody && (
            <div className="space-y-2 group">
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider group-focus-within:text-primary transition-colors">
                Request Body (JSON)
              </label>
              <textarea
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                className="w-full h-32 rounded-lg border border-input bg-background px-3 py-2 text-sm font-mono text-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-all resize-y shadow-sm"
                placeholder="{}"
              />
            </div>
          )}
          
          {validationError && (
            <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20 text-destructive text-sm font-medium">
              {validationError}
            </div>
          )}
          
          <div className="pt-2">
            <button
                type="submit"
                disabled={loading}
                className={cn(
                "w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-sm font-medium shadow-sm transition-all",
                "bg-primary text-primary-foreground hover:bg-primary/90 active:scale-95",
                "disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none",
                "focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                )}
            >
                {loading ? (
                    <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Sending Request…
                    </>
                ) : (
                    <>
                        <Send className="h-4 w-4" />
                        Send Request
                    </>
                )}
            </button>
          </div>
        </form>
        
        {lastResponse && (
          <div className="mt-8 pt-8 border-t border-border">
            <div className="flex items-center justify-between mb-3">
                 <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Response</p>
                 <span className={cn(
                     "px-2 py-0.5 rounded text-xs font-bold font-mono border",
                     lastResponse.ok 
                        ? "bg-emerald-500/10 text-emerald-600 border-emerald-200 dark:border-emerald-500/20 dark:text-emerald-400" 
                        : "bg-destructive/10 text-destructive border-destructive/20"
                 )}>
                     {lastResponse.status} {lastResponse.statusText}
                 </span>
            </div>
            
            <pre className="text-xs font-mono bg-muted/30 rounded-lg border border-border p-4 overflow-auto max-h-64 text-foreground custom-scrollbar">
              {lastResponse.json != null
                ? JSON.stringify(lastResponse.json, null, 2)
                : lastResponse.data || "(empty)"}
            </pre>
          </div>
        )}
      </div>
    );
  },
);
ApiForm.displayName = "ApiForm";
