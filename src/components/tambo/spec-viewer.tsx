"use client";

import * as React from "react";
import Link from "next/link";
import { parseOpenAPISpec } from "@/lib/openapi-parser";
import { setOpenApiSpec } from "@/lib/openapi-spec-store";
import { EndpointList } from "./endpoint-list";
import { ApiForm } from "./api-form";
import { ApiResponseViewer } from "./api-response-viewer";
import type { ParsedSpec } from "@/lib/openapi-types";
import type { ApiResponseViewerProps } from "./api-response-viewer";

const CURRENT_SPEC_ID_STORAGE_KEY = "tambo-current-spec-id";

export default function SpecViewer({
  rawSpec,
  parsed,
  specId,
}: {
  rawSpec: unknown;
  parsed: ParsedSpec;
  specId?: number;
}) {
  const [selected, setSelected] = React.useState(parsed.endpoints?.[0] ?? null);
  const [lastResponse, setLastResponse] = React.useState<ApiResponseViewerProps["response"]>(null);

  // Ensure module-level openapi store is set on the client so Tambo tools can read it.
  React.useEffect(() => {
    if (rawSpec && typeof rawSpec === "object") setOpenApiSpec(rawSpec);
  }, [rawSpec]);

  React.useEffect(() => {
    if (specId == null || Number.isNaN(specId)) return;
    try {
      localStorage.setItem(CURRENT_SPEC_ID_STORAGE_KEY, String(specId));
    } catch {
      // localStorage unavailable
    }
  }, [specId]);

  // Keep local parsed in sync if rawSpec changes (defensive)
  React.useEffect(() => {
    // If parsed is empty, attempt re-parse on client to show errors
    if ((!parsed || !parsed.endpoints) && rawSpec) {
      try {
        const p = parseOpenAPISpec(rawSpec);
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-ignore setSelected based on new endpoints
        if (p.endpoints && p.endpoints.length > 0) setSelected(p.endpoints[0]);
      } catch {
        // keep silent — UI will show "No endpoints found"
      }
    }
  }, [rawSpec, parsed]);

  return (
    <div>
      {specId != null && (
        <div className="mb-4 flex items-center justify-end">
          <Link
            href={`/chat?mode=build&spec_id=${specId}`}
            className="inline-flex items-center rounded-md border border-border bg-card px-3 py-2 text-sm font-medium hover:bg-muted/50 transition-colors"
          >
            View Spec Insights
          </Link>
        </div>
      )}

      <div className="flex flex-1 min-h-0 gap-4">
      <aside className="w-full md:w-[min(380px,36%)] md:min-w-[300px] md:max-w-[400px] flex-col shrink-0 min-h-0 overflow-hidden rounded-2xl border border-border/60 bg-card/70 backdrop-blur-sm shadow-sm">
        <div className="p-4 overflow-auto">
          <EndpointList
            spec={parsed}
            onSelectEndpoint={(e: unknown) => setSelected(e as typeof selected)}
            title="Endpoints"
            selectedKey={selected ? `${selected.method}-${selected.path}` : undefined}
          />
        </div>
      </aside>

      <main className="flex-1 min-h-0 overflow-auto p-4">
        <div className="grid grid-cols-1 gap-4">
          <ApiForm endpoint={selected ?? undefined} baseUrl={parsed.baseUrl} onResponse={(r) => setLastResponse(r)} title="Request" />
          <div>
            <ApiResponseViewer response={lastResponse ?? { ok: false, status: 0, statusText: "", data: "" }} title="Last response" />
          </div>
        </div>
      </main>
      </div>
    </div>
  );
}
