import { getApiSpec } from "@/lib/supabase-api";
import { parseOpenAPISpec } from "@/lib/openapi-parser";
import { z } from "zod";

export const getSpecInsightsSchema = z.object({
  spec_id: z.number().int().positive(),
});

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null;
}

function countSchemas(rawSpec: unknown): number {
  if (!isRecord(rawSpec)) return 0;

  // OpenAPI 3.x: components.schemas
  const components = rawSpec.components;
  if (isRecord(components)) {
    const schemas = components.schemas;
    if (isRecord(schemas)) return Object.keys(schemas).length;
  }

  // Swagger/OpenAPI 2.0: definitions
  const definitions = rawSpec.definitions;
  if (isRecord(definitions)) return Object.keys(definitions).length;

  return 0;
}

export async function getSpecInsights(
  args: z.infer<typeof getSpecInsightsSchema>,
): Promise<
  | {
      ok: true;
      spec: {
        id: number;
        name: string;
        created_at: string | null;
        baseUrl: string | null;
      };
      metrics: {
        totalEndpoints: number;
        schemasCount: number;
      };
      methodBreakdown: {
        labels: string[];
        counts: number[];
        byMethod: Record<string, number>;
      };
      usage: {
        hasUsage: boolean;
        message: string;
        requestCount: number;
      };
      endpointsPreview: {
        method: string;
        path: string;
        summary: string | null;
        key: string;
      }[];
    }
  | { ok: false; spec_id: number; error: string }
> {
  const row = await getApiSpec(args.spec_id);

  if (!row) {
    return {
      ok: false,
      spec_id: args.spec_id,
      error: "Spec not found",
    };
  }

  const parsed = parseOpenAPISpec(row.spec);

  const methodCounts: Record<string, number> = {};
  for (const ep of parsed.endpoints ?? []) {
    const m = (ep.method ?? "").toUpperCase();
    if (!m) continue;
    methodCounts[m] = (methodCounts[m] ?? 0) + 1;
  }

  const sortedMethods = Object.keys(methodCounts).sort((a, b) =>
    a.localeCompare(b),
  );

  const endpointsPreview = (parsed.endpoints ?? []).slice(0, 50).map((ep) => ({
    method: ep.method,
    path: ep.path,
    summary: ep.summary ?? null,
    key: `${ep.method}-${ep.path}`,
  }));

  return {
    ok: true,
    spec: {
      id: row.id,
      name: row.name,
      created_at: row.created_at,
      baseUrl: parsed.baseUrl ?? null,
    },
    metrics: {
      totalEndpoints: (parsed.endpoints ?? []).length,
      schemasCount: countSchemas(row.spec),
    },
    methodBreakdown: {
      labels: sortedMethods,
      counts: sortedMethods.map((m) => methodCounts[m] ?? 0),
      byMethod: methodCounts,
    },
    usage: {
      hasUsage: false,
      message: "No usage data yet",
      requestCount: 0,
    },
    endpointsPreview,
  };
}
