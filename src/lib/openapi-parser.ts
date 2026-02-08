/**
 * @file openapi-parser.ts
 * @description Parses OpenAPI 3.x JSON spec into a flat list of endpoints with path/query/body params.
 * Used by ApiSpecUploader and EndpointList for UI generation.
 */

import type {
  HttpMethod,
  OpenAPIParameter,
  OpenAPIRequestBody,
  ParsedEndpoint,
  ParsedSpec,
} from "./openapi-types";

const SUPPORTED_METHODS: HttpMethod[] = [
  "get",
  "post",
  "put",
  "patch",
  "delete",
  "head",
  "options",
];

/**
 * Normalizes OpenAPI parameter definition into our OpenAPIParameter shape.
 */
function normalizeParameter(raw: Record<string, unknown>): OpenAPIParameter {
  const schema = (raw.schema as Record<string, unknown> | undefined) ?? {};
  return {
    name: String(raw.name ?? ""),
    in: (raw.in as OpenAPIParameter["in"]) ?? "query",
    required: Boolean(raw.required),
    description: raw.description != null ? String(raw.description) : undefined,
    schema: {
      type: schema.type != null ? String(schema.type) : undefined,
      format: schema.format != null ? String(schema.format) : undefined,
      enum: Array.isArray(schema.enum) ? schema.enum : undefined,
      default: schema.default,
    },
  };
}

/**
 * Extracts request body from operation object.
 */
function extractRequestBody(operation: Record<string, unknown>): OpenAPIRequestBody | undefined {
  const body = operation.requestBody as Record<string, unknown> | undefined;
  if (!body || typeof body !== "object") return undefined;
  return {
    description: body.description != null ? String(body.description) : undefined,
    required: Boolean(body.required),
    content: body.content as OpenAPIRequestBody["content"],
  };
}

/**
 * Parses OpenAPI 3.x spec (JSON object) into ParsedSpec.
 * Handles paths, path items, and operation objects. Collects non-fatal errors.
 */
export function parseOpenAPISpec(spec: unknown): ParsedSpec {
  const errors: string[] = [];
  const endpoints: ParsedEndpoint[] = [];
  let baseUrl = "";

  if (!spec || typeof spec !== "object") {
    return {
      baseUrl: "",
      endpoints: [],
      errors: ["Invalid spec: expected a JSON object"],
    };
  }

  const obj = spec as Record<string, unknown>;

  // Optional: resolve $ref for shared schemas (we don't resolve refs; we only use inline params)
  if (obj.openapi && !String(obj.openapi).startsWith("3")) {
    errors.push("Only OpenAPI 3.x is fully supported");
  }

  // Base URL from first server
  const servers = obj.servers as Array<{ url?: string }> | undefined;
  if (Array.isArray(servers) && servers.length > 0 && servers[0]?.url) {
    baseUrl = String(servers[0].url).replace(/\/$/, "");
  }

  const paths = obj.paths as Record<string, unknown> | undefined;
  if (!paths || typeof paths !== "object") {
    return { baseUrl, endpoints, errors };
  }

  for (const [path, pathItem] of Object.entries(paths)) {
    if (!pathItem || typeof pathItem !== "object") continue;
    const pathObj = pathItem as Record<string, unknown>;
    const pathParams = (pathObj.parameters as unknown[] | undefined)?.map((p) =>
      normalizeParameter(p as Record<string, unknown>),
    ).filter((p) => p.in === "path") ?? [];

    for (const method of SUPPORTED_METHODS) {
      const operation = pathObj[method] as Record<string, unknown> | undefined;
      if (!operation || typeof operation !== "object") continue;

      const opParams = (operation.parameters as unknown[] | undefined)?.map((p) =>
        normalizeParameter(p as Record<string, unknown>),
      ) ?? [];
      const pathParamsForOp = [
        ...pathParams,
        ...opParams.filter((p) => p.in === "path"),
      ];
      const queryParams = opParams.filter((p) => p.in === "query");
      const requestBody = extractRequestBody(operation);
      const summary = operation.summary != null ? String(operation.summary) : undefined;

      const key = `${method.toUpperCase()} ${path}`;
      endpoints.push({
        key,
        method,
        path,
        pathParams: pathParamsForOp,
        queryParams,
        requestBody,
        summary,
      });
    }
  }

  return { baseUrl, endpoints, errors };
}
