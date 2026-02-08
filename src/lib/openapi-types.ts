/**
 * @file openapi-types.ts
 * @description Type definitions for OpenAPI 3.x spec and parsed endpoint list.
 * Used by the API Console for spec upload, parsing, and form generation.
 */

/** HTTP methods we support for API calls */
export type HttpMethod =
  | "get"
  | "post"
  | "put"
  | "patch"
  | "delete"
  | "head"
  | "options";

/** Single path parameter or query parameter definition */
export interface OpenAPIParameter {
  name: string;
  in: "path" | "query" | "header" | "cookie";
  required?: boolean;
  description?: string;
  schema?: {
    type?: string;
    format?: string;
    enum?: unknown[];
    default?: unknown;
  };
}

/** Request body schema (simplified for form generation) */
export interface OpenAPIRequestBody {
  description?: string;
  required?: boolean;
  content?: {
    "application/json"?: { schema?: Record<string, unknown> };
    "application/x-www-form-urlencoded"?: { schema?: Record<string, unknown> };
  };
}

/** Parsed endpoint: one HTTP method + path with parameters */
export interface ParsedEndpoint {
  /** Unique key e.g. "GET /users/{id}" */
  key: string;
  method: HttpMethod;
  path: string;
  /** Path parameters (e.g. {id}) */
  pathParams: OpenAPIParameter[];
  /** Query parameters */
  queryParams: OpenAPIParameter[];
  /** Request body if present */
  requestBody?: OpenAPIRequestBody;
  /** Optional summary from spec */
  summary?: string;
}

/** Result of parsing an OpenAPI spec */
export interface ParsedSpec {
  /** Base URL from spec (servers[0].url or empty) */
  baseUrl: string;
  /** All parsed endpoints */
  endpoints: ParsedEndpoint[];
  /** Parse errors (non-fatal, e.g. unsupported operations skipped) */
  errors: string[];
}
