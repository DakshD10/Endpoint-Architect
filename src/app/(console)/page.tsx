"use client";

/**
 * Dashboard: Upload or paste OpenAPI spec, save to Supabase, list saved specs.
 * Entry point for the API Console workflow.
 */
import { ApiSpecUploader } from "@/components/tambo/api-spec-uploader";
import { setOpenApiSpec } from "@/lib/openapi-spec-store";
import { deleteApiSpec, insertApiSpec, listApiSpecs } from "@/lib/supabase-api";
import type { ParsedSpec } from "@/lib/openapi-types";
import { ChevronRight, FileJson, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { motion } from "framer-motion";

export default function DashboardPage() {
  const router = useRouter();
  const [parsedSpec, setParsedSpec] = React.useState<ParsedSpec | null>(null);
  const [specName, setSpecName] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [specs, setSpecs] = React.useState<{ id: number; name: string; created_at: string | null }[]>([]);
  const [listLoading, setListLoading] = React.useState(true);
  const [listError, setListError] = React.useState<string | null>(null);
  const [deletingSpecId, setDeletingSpecId] = React.useState<number | null>(null);

  const loadSpecs = React.useCallback(async () => {
    setListLoading(true);
    setListError(null);
    try {
      const data = await listApiSpecs();
      setSpecs(data);
    } catch (e) {
      setListError(e instanceof Error ? e.message : "Failed to load specs");
    } finally {
      setListLoading(false);
    }
  }, []);

  const handleDeleteSpec = React.useCallback(
    async (specId: number, specNameToDelete: string) => {
      const ok = window.confirm(
        `Delete "${specNameToDelete}"? This cannot be undone.`,
      );
      if (!ok) return;

      setDeletingSpecId(specId);
      setListError(null);
      try {
        await deleteApiSpec(specId);
        await loadSpecs();
      } catch (e) {
        setListError(e instanceof Error ? e.message : "Failed to delete spec");
      } finally {
        setDeletingSpecId(null);
      }
    },
    [loadSpecs],
  );

  React.useEffect(() => {
    loadSpecs();
  }, [loadSpecs]);

  const [rawSpec, setRawSpec] = React.useState<unknown>(null);

  const handleParsed = React.useCallback((spec: ParsedSpec | null, raw: unknown) => {
    setParsedSpec(spec);
    setRawSpec(raw ?? null);
    setSaveError(null);
    if (raw != null && typeof raw === "object") setOpenApiSpec(raw);
    if (spec && !specName) {
      setSpecName(spec.endpoints.length ? `Spec (${spec.endpoints.length} endpoints)` : "OpenAPI Spec");
    }
  }, [specName]);

  const handleSave = React.useCallback(async () => {
    if (!parsedSpec || rawSpec == null) return;
    const name = specName.trim() || "OpenAPI Spec";
    setSaving(true);
    setSaveError(null);
    try {
      const row = await insertApiSpec({ name, spec: rawSpec });
      router.push(`/specs/${row.id}`);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Failed to save spec");
    } finally {
      setSaving(false);
    }
  }, [parsedSpec, rawSpec, specName, router]);

  return (
    <main className="min-h-screen bg-background">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(1200px_circle_at_18%_12%,hsl(var(--primary)/0.10),transparent_55%),radial-gradient(900px_circle_at_82%_18%,hsl(var(--accent)/0.30),transparent_52%)] dark:bg-[radial-gradient(1200px_circle_at_18%_12%,hsl(var(--primary)/0.14),transparent_55%),radial-gradient(900px_circle_at_82%_18%,hsl(var(--accent)/0.18),transparent_52%)]" />
      <div className="container mx-auto flex-1 px-4 py-8 md:py-12 max-w-5xl">
        {/* Premium header with gradient */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="mb-8 text-center"
        >
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="inline-flex items-center gap-2 px-3 py-1 mb-4 text-sm font-medium text-primary bg-primary/10 rounded-full"
          >
            <motion.div 
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              className="w-2 h-2 bg-primary rounded-full"
            />
            Endpoint Architect
          </motion.div>
          <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-br from-primary via-purple-600 to-indigo-600 bg-clip-text text-transparent mb-4">
            Your API Workspace
          </h1>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto leading-relaxed">
            Upload or paste an OpenAPI spec to visualize endpoints, run requests, and explore your API in a beautiful, interactive interface.
          </p>
        </motion.div>

        {/* Upload / paste section with premium cards */}
        <motion.section 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mb-12"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="relative group"
            >
              <div className="absolute -inset-0.5 bg-linear-to-r from-primary to-purple-600 rounded-2xl blur opacity-25 group-hover:opacity-40 transition duration-300"></div>
              <div className="relative bg-card/80 rounded-2xl shadow-lg p-6 backdrop-blur-sm ring-1 ring-black/5 dark:ring-white/10">
                <ApiSpecUploader title="New OpenAPI spec" onParsed={handleParsed} />
              </div>
            </motion.div>
            
            {parsedSpec && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.5 }}
                className="relative group"
              >
                <div className="absolute -inset-0.5 bg-linear-to-r from-emerald-500 to-teal-600 rounded-2xl blur opacity-25 group-hover:opacity-40 transition duration-300"></div>
                <div className="relative bg-card/80 rounded-2xl shadow-lg p-6 space-y-4 backdrop-blur-sm ring-1 ring-black/5 dark:ring-white/10">
                  <div className="flex items-center gap-3 mb-2">
                    <motion.div 
                      animate={{ scale: [1, 1.2, 1] }}
                      transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                      className="w-3 h-3 bg-emerald-500 rounded-full"
                    />
                    <h3 className="font-semibold text-lg">Spec Ready</h3>
                  </div>
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <div className="w-2 h-2 bg-primary/60 rounded-full"></div>
                      {parsedSpec.endpoints.length} endpoint{parsedSpec.endpoints.length !== 1 ? 's' : ''} parsed
                    </div>
                    {parsedSpec.baseUrl && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <div className="w-2 h-2 bg-primary/60 rounded-full"></div>
                        Base URL: <code className="bg-muted px-2 py-0.5 rounded text-xs font-mono">{parsedSpec.baseUrl}</code>
                      </div>
                    )}
                    <input
                      type="text"
                      value={specName}
                      onChange={(e) => setSpecName(e.target.value)}
                      placeholder="Give your spec a name..."
                      className="w-full h-11 rounded-xl border border-border/50 bg-muted/30 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/50 transition-all duration-200"
                    />
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleSave}
                      className="w-full h-11 rounded-xl bg-linear-to-r from-primary to-purple-600 text-white font-medium hover:from-primary/90 hover:to-purple-600/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                    >
                      {saving ? (
                        <div className="flex items-center justify-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Saving…
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-2">
                          <span>Save & Open Console</span>
                          <ChevronRight className="h-4 w-4" />
                        </div>
                      )}
                    </button>
                    {saveError && (
                      <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                        <p className="text-sm text-destructive" role="alert">
                          {saveError}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </motion.section>

        {/* Saved specs with premium styling */}
        <motion.section 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.7 }}
        >
          <div className="flex items-center gap-3 mb-6">
            <h2 className="text-2xl font-bold">Saved Specs</h2>
            {specs.length > 0 && (
              <motion.div 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.3, delay: 0.8 }}
                className="px-2 py-1 bg-primary/10 text-primary text-xs font-medium rounded-full"
              >
                {specs.length}
              </motion.div>
            )}
          </div>
          
          {listLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="flex items-center gap-3 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span className="text-sm">Loading your specs...</span>
              </div>
            </div>
          ) : listError ? (
            <div className="p-6 rounded-xl bg-destructive/10 border border-destructive/20">
              <p className="text-sm text-destructive">{listError}</p>
            </div>
          ) : specs.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 mx-auto mb-4 bg-muted/30 rounded-2xl flex items-center justify-center">
                <FileJson className="h-8 w-8 text-muted-foreground/50" />
              </div>
              <h3 className="text-lg font-medium mb-2">No specs yet</h3>
              <p className="text-muted-foreground text-sm max-w-md mx-auto">
                Upload and save your first OpenAPI spec above to get started with Endpoint Architect.
              </p>
            </div>
          ) : (
            <div className="grid gap-3">
              {specs.map((s) => (
                <Link
                  key={s.id}
                  href={`/specs/${s.id}`}
                  className="group block"
                >
                  <div className="relative overflow-hidden rounded-xl bg-card/70 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5 ring-1 ring-black/5 dark:ring-white/10">
                    <div className="absolute inset-0 bg-linear-to-r from-primary/5 via-purple-500/5 to-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <div className="relative p-4 flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-linear-to-r from-primary/10 to-purple-600/10 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                        <FileJson className="h-6 w-6 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-foreground truncate group-hover:text-primary transition-colors duration-200">
                          {s.name}
                        </h3>
                        {s.created_at && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Created {new Date(s.created_at).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        className={
                          "inline-flex items-center justify-center rounded-lg border border-destructive/30 " +
                          "bg-destructive/10 px-3 py-1.5 text-xs font-medium text-destructive " +
                          "hover:bg-destructive/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/30 " +
                          "disabled:opacity-60 disabled:cursor-not-allowed"
                        }
                        disabled={deletingSpecId === s.id}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleDeleteSpec(s.id, s.name);
                        }}
                        aria-label={`Delete ${s.name}`}
                      >
                        {deletingSpecId === s.id ? (
                          <span className="inline-flex items-center gap-2">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Deleting
                          </span>
                        ) : (
                          "Delete"
                        )}
                      </button>
                      <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all duration-200" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </motion.section>
      </div>
    </main>
  );
}
