/**
 * @file api-executor.ts
 * @description Executes HTTP requests from user-defined URL and options.
 * Used by ApiForm to send requests and display results in ApiResponseViewer.
 */

export interface ExecuteRequestOptions {
  /** Full URL (base + path with path params substituted) */
  url: string;
  method: string;
  /** Query string params (optional) */
  query?: Record<string, string>;
  /** Request headers (optional) */
  headers?: Record<string, string>;
  /** Request body (string for JSON or FormData for multipart) */
  body?: string | FormData;
}

export interface ExecuteRequestResult {
  ok: boolean;
  status: number;
  statusText: string;
  /** Response body as text */
  data: string;
  /** Parsed JSON if content-type is application/json */
  json?: unknown;
  /** Response headers as record */
  headers: Record<string, string>;
}

/**
 * Executes an API request via fetch. Does not throw; returns result with ok/status/data.
 * Caller should validate URL to avoid SSRF (e.g. allow only https or relative URLs).
 */
export async function executeRequest(
  options: ExecuteRequestOptions,
): Promise<ExecuteRequestResult> {
  const { url, method, query, headers = {}, body } = options;

  let finalUrl = url;
  if (query && Object.keys(query).length > 0) {
    const search = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v !== "" && v != null) search.set(k, v);
    }
    const qs = search.toString();
    if (qs) finalUrl += (url.includes("?") ? "&" : "?") + qs;
  }

  const init: RequestInit = {
    method: method.toUpperCase(),
    headers: { ...headers },
  };
  if (body !== undefined) {
    if (typeof body === "string") {
      (init.headers as Record<string, string>)["Content-Type"] =
        (init.headers as Record<string, string>)["Content-Type"] ?? "application/json";
      init.body = body;
    } else if (body instanceof FormData) {
      // Let browser set Content-Type with boundary for FormData
      init.body = body;
    }
  }

  try {
    const res = await fetch(finalUrl, init);
    const text = await res.text();
    let json: unknown;
    try {
      const ct = res.headers.get("content-type") ?? "";
      if (ct.includes("application/json") && text) json = JSON.parse(text);
    } catch {
      // leave json undefined
    }
    const headersRecord: Record<string, string> = {};
    res.headers.forEach((value, key) => {
      headersRecord[key] = value;
    });
    return {
      ok: res.ok,
      status: res.status,
      statusText: res.statusText,
      data: text,
      json,
      headers: headersRecord,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      status: 0,
      statusText: message,
      data: "",
      headers: {},
    };
  }
}

/**
 * Builds full URL from baseUrl and path, substituting path params.
 * Path params object keys should match {paramName} in path.
 */
export function buildUrl(
  baseUrl: string,
  path: string,
  pathParams: Record<string, string>,
): string {
  let built = path;
  for (const [key, value] of Object.entries(pathParams)) {
    built = built.replace(new RegExp(`\\{${key}\\}`, "g"), encodeURIComponent(value));
  }
  if (baseUrl) {
    const base = baseUrl.replace(/\/$/, "");
    built = built.startsWith("/") ? `${base}${built}` : `${base}/${built}`;
  }
  return built;
}
