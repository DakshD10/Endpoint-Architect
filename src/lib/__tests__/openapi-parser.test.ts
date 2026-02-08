/**
 * Tests for OpenAPI parser and Zod schema validation.
 * Run with: npm test
 */
import { apiFormSchema } from "@/components/tambo/api-form";
import { apiResponseViewerSchema } from "@/components/tambo/api-response-viewer";
import { apiSpecUploaderSchema } from "@/components/tambo/api-spec-uploader";
import { endpointListSchema } from "@/components/tambo/endpoint-list";
import { parseOpenAPISpec } from "@/lib/openapi-parser";

describe("parseOpenAPISpec", () => {
  it("returns errors and no endpoints for null input", () => {
    const result = parseOpenAPISpec(null);
    expect(result.endpoints).toHaveLength(0);
    expect(result.errors.length).toBeGreaterThanOrEqual(1);
  });

  it("returns empty endpoints for empty object", () => {
    const result = parseOpenAPISpec({});
    expect(result.endpoints).toHaveLength(0);
  });

  it("parses minimal OpenAPI 3 spec with paths", () => {
    const result = parseOpenAPISpec({
      openapi: "3.0.0",
      servers: [{ url: "https://api.example.com" }],
      paths: {
        "/users": {
          get: { summary: "List users", responses: {} },
          post: { summary: "Create user", responses: {} },
        },
        "/users/{id}": {
          get: {
            summary: "Get user",
            parameters: [
              { name: "id", in: "path", required: true, schema: { type: "string" } },
            ],
            responses: {},
          },
        },
      },
    });
    expect(result.baseUrl).toBe("https://api.example.com");
    expect(result.endpoints.length).toBeGreaterThanOrEqual(3);
    const getUsers = result.endpoints.find((e) => e.method === "get" && e.path === "/users");
    expect(getUsers).toBeDefined();
    expect(getUsers!.pathParams).toHaveLength(0);
    expect(getUsers!.queryParams).toHaveLength(0);
    const getUserById = result.endpoints.find(
      (e) => e.method === "get" && e.path === "/users/{id}",
    );
    expect(getUserById).toBeDefined();
    expect(getUserById!.pathParams).toHaveLength(1);
    expect(getUserById!.pathParams[0].name).toBe("id");
  });
});

describe("Tambo component Zod schemas", () => {
  it("ApiSpecUploader accepts optional title", () => {
    const result = apiSpecUploaderSchema.safeParse({ title: "Upload Spec" });
    expect(result.success).toBe(true);
  });

  it("EndpointList accepts empty object or spec", () => {
    expect(endpointListSchema.safeParse({}).success).toBe(true);
    expect(
      endpointListSchema.safeParse({
        spec: { baseUrl: "https://api.example.com", endpoints: [], errors: [] },
      }).success,
    ).toBe(true);
  });

  it("ApiForm rejects empty object and accepts valid endpoint", () => {
    expect(apiFormSchema.safeParse({}).success).toBe(false);
    const ok = apiFormSchema.safeParse({
      endpoint: {
        key: "GET /users",
        method: "get",
        path: "/users",
        pathParams: [],
        queryParams: [],
      },
      baseUrl: "https://api.example.com",
    });
    expect(ok.success).toBe(true);
  });

  it("ApiResponseViewer accepts empty or response object", () => {
    expect(apiResponseViewerSchema.safeParse({}).success).toBe(true);
    expect(
      apiResponseViewerSchema.safeParse({
        response: { ok: true, status: 200, statusText: "OK", data: "{}", headers: {} },
      }).success,
    ).toBe(true);
  });
});
