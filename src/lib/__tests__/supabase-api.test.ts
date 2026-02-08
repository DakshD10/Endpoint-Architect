/**
 * Tests for Supabase API CRUD. Mocks the Supabase client.
 */
import {
  getApiSpec,
  deleteApiSpec,
  insertApiSpec,
  listApiSpecs,
  updateApiSpec,
} from "@/lib/supabase-api";

const mockFrom = jest.fn();

jest.mock("@/lib/supabase", () => ({
  supabase: {
    from: (table: string) => {
      mockFrom(table);
      return {
        select: (cols: string) => ({
          order: () =>
            Promise.resolve({
              data: [{ id: 1, name: "Spec 1", created_at: "2024-01-01T00:00:00Z" }],
              error: null,
            }),
          eq: (_key: string, id: number) => ({
            single: () =>
              Promise.resolve({
                data: id === 999 ? null : { id, name: "Test", spec: { openapi: "3.0.0" }, created_at: "2024-01-01T00:00:00Z" },
                error: id === 999 ? { code: "PGRST116", message: "Not found" } : null,
              }),
          }),
        }),
        insert: (payload: { name: string; spec: unknown }) => ({
          select: () => ({
            single: () =>
              Promise.resolve({
                data: { id: 1, ...payload, created_at: "2024-01-01T00:00:00Z" },
                error: null,
              }),
          }),
        }),
        update: (payload: object) => ({
          eq: () => ({
            select: () => ({
              single: () =>
                Promise.resolve({
                  data: { id: 1, ...payload },
                  error: null,
                }),
            }),
          }),
        }),
        delete: () => ({
          eq: () => Promise.resolve({ error: null }),
        }),
      };
    }
  }
}));

describe("supabase-api", () => {
  beforeEach(() => {
    mockFrom.mockClear();
  });

  it("listApiSpecs calls from('api_specs') and returns array", async () => {
    const list = await listApiSpecs();
    expect(mockFrom).toHaveBeenCalledWith("api_specs");
    expect(Array.isArray(list)).toBe(true);
    expect(list[0]).toMatchObject({ id: 1, name: "Spec 1" });
  });

  it("getApiSpec returns row when found", async () => {
    const row = await getApiSpec(1);
    expect(mockFrom).toHaveBeenCalledWith("api_specs");
    expect(row).toMatchObject({ id: 1, name: "Test", spec: { openapi: "3.0.0" } });
  });

  it("getApiSpec returns null when not found", async () => {
    const row = await getApiSpec(999);
    expect(row).toBeNull();
  });

  it("insertApiSpec inserts and returns created row", async () => {
    const row = await insertApiSpec({ name: "My Spec", spec: { openapi: "3.0.0" } });
    expect(mockFrom).toHaveBeenCalledWith("api_specs");
    expect(row).toMatchObject({ name: "My Spec", spec: { openapi: "3.0.0" } });
    expect(row.id).toBeDefined();
  });

  it("updateApiSpec updates by id", async () => {
    const row = await updateApiSpec(1, { name: "Updated" });
    expect(mockFrom).toHaveBeenCalledWith("api_specs");
    expect(row).toMatchObject({ name: "Updated" });
  });

  it("deleteApiSpec deletes related ui_schemas then api_specs", async () => {
    await deleteApiSpec(123);
    expect(mockFrom).toHaveBeenCalledWith("ui_schemas");
    expect(mockFrom).toHaveBeenCalledWith("api_specs");
  });
});
