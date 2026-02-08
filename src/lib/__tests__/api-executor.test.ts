/**
 * Tests for API executor (buildUrl, executeRequest not tested with real fetch).
 */
import { buildUrl, executeRequest } from "@/lib/api-executor";

describe("buildUrl", () => {
  it("substitutes path params and appends to baseUrl", () => {
    expect(
      buildUrl("https://api.example.com", "/users/{id}", { id: "123" }),
    ).toBe("https://api.example.com/users/123");
  });

  it("encodes path param values", () => {
    expect(
      buildUrl("https://api.example.com", "/users/{id}", { id: "a/b" }),
    ).toBe("https://api.example.com/users/a%2Fb");
  });

  it("handles empty baseUrl", () => {
    expect(buildUrl("", "/users/{id}", { id: "1" })).toBe("/users/1");
  });

  it("strips trailing slash from baseUrl", () => {
    expect(buildUrl("https://api.example.com/", "/users", {})).toBe(
      "https://api.example.com/users",
    );
  });
});

describe("executeRequest", () => {
  it("returns result with ok/status/data on fetch failure", async () => {
    const result = await executeRequest({
      url: "https://invalid-domain-that-will-fail.example/",
      method: "get",
    });
    expect(result).toMatchObject({
      ok: false,
      status: 0,
      data: expect.any(String),
    });
  });
});
