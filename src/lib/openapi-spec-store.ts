/**
 * @file openapi-spec-store.ts
 * @description Shared in-memory store for the currently uploaded OpenAPI spec.
 * Used by: (1) UI when user uploads/pastes, (2) getOpenApiSpec Tambo tool.
 * Module-level so both UI and tool (same client bundle) read the same instance.
 * We only ever SET a valid spec (never null), so after first upload the tool never returns null.
 */

let currentSpec: unknown = null;

/**
 * Set the current OpenAPI spec. Only call with a valid parsed OpenAPI object.
 * Do NOT call with null when user clears the form — we keep the last valid spec
 * so the Tambo tool never returns null after an upload.
 */
export function setOpenApiSpec(spec: unknown): void {
  if (spec != null && typeof spec === "object") {
    currentSpec = spec;
  }
}

/**
 * Get the current OpenAPI spec. Used by the getOpenApiSpec Tambo tool.
 * Returns null only if no valid spec has been set yet.
 */
export function getOpenApiSpecStore(): unknown {
  return currentSpec;
}
