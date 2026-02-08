/**
 * @file supabase-api.ts
 * @description Supabase CRUD for api_specs and ui_schemas. Uses client from src/lib/supabase.ts.
 */

import { supabase } from "@/lib/supabase";

/** Row shape for api_specs table */
export interface ApiSpecRow {
  id: number;
  name: string;
  spec: unknown;
  created_at: string | null;
}

/** Row shape for ui_schemas table */
export interface UiSchemaRow {
  id: number;
  spec_id: number | null;
  context_key: string | null;
  schema: unknown;
  created_at: string | null;
  updated_at?: string | null;
}

/**
 * Fetch all api specs (id, name, created_at). Spec body not included for list view.
 */
export async function listApiSpecs(): Promise<
  { id: number; name: string; created_at: string | null }[]
> {
  const { data, error } = await supabase
    .from("api_specs")
    .select("id, name, created_at")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as { id: number; name: string; created_at: string | null }[];
}

/**
 * Fetch a single api spec by id.
 */
export async function getApiSpec(id: number): Promise<ApiSpecRow | null> {
  const { data, error } = await supabase
    .from("api_specs")
    .select("*")
    .eq("id", id)
    .single();
  if (error) {
    if (error.code === "PGRST116") return null;
    throw new Error(error.message);
  }
  return data as ApiSpecRow;
}

/**
 * Insert a new api spec. Returns the created row with id.
 */
export async function insertApiSpec(params: {
  name: string;
  spec: unknown;
}): Promise<ApiSpecRow> {
  const { data, error } = await supabase
    .from("api_specs")
    .insert({ name: params.name, spec: params.spec })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as ApiSpecRow;
}

/**
 * Update an existing api spec by id.
 */
export async function updateApiSpec(
  id: number,
  params: { name?: string; spec?: unknown },
): Promise<ApiSpecRow> {
  const { data, error } = await supabase
    .from("api_specs")
    .update(params)
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as ApiSpecRow;
}

/**
 * Delete an api spec by id. ui_schemas with this spec_id may need to be handled (FK).
 */
export async function deleteApiSpec(id: number): Promise<void> {
  const { error: uiSchemasError } = await supabase
    .from("ui_schemas")
    .delete()
    .eq("spec_id", id);
  if (uiSchemasError) throw new Error(uiSchemasError.message);

  const { error: specError } = await supabase.from("api_specs").delete().eq("id", id);
  if (specError) throw new Error(specError.message);
}

/**
 * List ui_schemas, optionally by spec_id.
 */
export async function listUiSchemas(specId?: number): Promise<UiSchemaRow[]> {
  let q = supabase.from("ui_schemas").select("*").order("created_at", { ascending: false });
  if (specId != null) q = q.eq("spec_id", specId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []) as UiSchemaRow[];
}

/**
 * Get one ui_schema by id.
 */
export async function getUiSchema(id: number): Promise<UiSchemaRow | null> {
  const { data, error } = await supabase
    .from("ui_schemas")
    .select("*")
    .eq("id", id)
    .single();
  if (error) {
    if (error.code === "PGRST116") return null;
    throw new Error(error.message);
  }
  return data as UiSchemaRow;
}

/**
 * Insert a ui_schema (optional spec_id, schema jsonb).
 */
export async function insertUiSchema(params: {
  spec_id?: number | null;
  schema: unknown;
}): Promise<UiSchemaRow> {
  const { data, error } = await supabase
    .from("ui_schemas")
    .insert({ spec_id: params.spec_id ?? null, schema: params.schema })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as UiSchemaRow;
}

/**
 * Update a ui_schema by id.
 */
export async function updateUiSchema(
  id: number,
  params: { spec_id?: number | null; schema?: unknown },
): Promise<UiSchemaRow> {
  const { data, error } = await supabase
    .from("ui_schemas")
    .update(params)
    .eq("id", id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as UiSchemaRow;
}

export async function insertOrUpdateUiSchema(params: {
  spec_id: number;
  context_key: string;
  schema: unknown;
}): Promise<UiSchemaRow> {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("ui_schemas")
    .upsert(
      {
        spec_id: params.spec_id,
        context_key: params.context_key,
        schema: params.schema,
        updated_at: now,
      },
      { onConflict: "spec_id,context_key" },
    )
    .select()
    .single();
  if (error) throw new Error(error.message);
  return data as UiSchemaRow;
}

export async function getUiSchemaBySpecAndContext(params: {
  spec_id: number;
  context_key: string;
}): Promise<UiSchemaRow | null> {
  const { data, error } = await supabase
    .from("ui_schemas")
    .select("*")
    .eq("spec_id", params.spec_id)
    .eq("context_key", params.context_key)
    .single();

  if (error) {
    if (error.code === "PGRST116") return null;
    throw new Error(error.message);
  }

  return data as UiSchemaRow;
}
