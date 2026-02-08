/**
 * @file get-openapi-spec.ts
 * @description Tambo tool: returns the currently uploaded OpenAPI spec from the shared store.
 * The store is set by ApiSpecUploader and Dashboard/spec pages; tool reads same module.
 */

import { getOpenApiSpecStore } from "@/lib/openapi-spec-store";

/**
 * Tambo tool: getOpenApiSpec
 * - No input. Reads from shared store.
 * - Returns { spec: OpenAPI object }. Never overwrites with null after first upload.
 */
export function getOpenApiSpec(): { spec: unknown } {
  const spec = getOpenApiSpecStore();
  return { spec };
}
