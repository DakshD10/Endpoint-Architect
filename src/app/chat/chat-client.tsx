"use client";
import { AppNav } from "@/components/ui/app-nav";
import { useMcpServers } from "@/components/tambo/mcp-config-modal";
import { MessageThreadFull } from "@/components/tambo/message-thread-full";
import ComponentsCanvas from "@/components/ui/components-canvas";
import { InteractableCanvasDetails } from "@/components/ui/interactable-canvas-details";
import { InteractableTabs } from "@/components/ui/interactable-tabs";
import { useCanvasStore } from "@/lib/canvas-storage";
import {
  getUiSchemaBySpecAndContext,
  insertOrUpdateUiSchema,
} from "@/lib/supabase-api";
import { components, tools } from "@/lib/tambo";
import {
  canvasStateToUiSchemaV1,
  uiSchemaV1ToCanvasState,
  UiSchemaV1,
} from "@/lib/ui-schema";
import { TamboProvider } from "@tambo-ai/react";
import { TamboMcpProvider } from "@tambo-ai/react/mcp";
import { useSearchParams } from "next/navigation";
import * as React from "react";

const STORAGE_KEY = "tambo-demo-context-key";
const CURRENT_SPEC_ID_STORAGE_KEY = "tambo-current-spec-id";

export default function ChatClient() {
  const mcpServers = useMcpServers();
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode") ?? "chat";
  const isBuildMode = mode === "build";
  const specIdParam = searchParams.get("spec_id");

  const [mounted, setMounted] = React.useState(false);
  const [contextKey, setContextKey] = React.useState<string | null>(null);
  const [specId, setSpecId] = React.useState<number | null>(null);

  const [canvasSaving, setCanvasSaving] = React.useState(false);
  const [canvasSaveError, setCanvasSaveError] = React.useState<string | null>(null);

  const [mobilePane, setMobilePane] = React.useState<"chat" | "canvas">(
    isBuildMode ? "canvas" : "chat",
  );

  React.useEffect(() => {
    setMobilePane(isBuildMode ? "canvas" : "chat");
  }, [isBuildMode]);

  const [sidebarWidth, setSidebarWidth] = React.useState(420);
  const [isResizing, setIsResizing] = React.useState(false);
  const dragStartXRef = React.useRef(0);
  const dragStartWidthRef = React.useRef(420);

  React.useEffect(() => {
    setMounted(true);
    let key = localStorage.getItem(STORAGE_KEY);
    if (!key) {
      key = crypto.randomUUID();
      localStorage.setItem(STORAGE_KEY, key);
    }
    setContextKey(key);
  }, []);

  React.useEffect(() => {
    if (!mounted) return;

    const fromParam = specIdParam ? Number(specIdParam) : NaN;
    if (Number.isFinite(fromParam)) {
      setSpecId(fromParam);
      try {
        localStorage.setItem(CURRENT_SPEC_ID_STORAGE_KEY, String(fromParam));
      } catch {
        // localStorage unavailable
      }
      return;
    }

    try {
      const storedSpecId = localStorage.getItem(CURRENT_SPEC_ID_STORAGE_KEY);
      const n = storedSpecId ? Number(storedSpecId) : NaN;
      setSpecId(Number.isFinite(n) ? n : null);
    } catch {
      setSpecId(null);
    }
  }, [mounted, specIdParam]);

  React.useEffect(() => {
    if (!mounted) return;
    if (!isBuildMode) return;
    if (!contextKey) return;
    if (specId == null) return;

    let cancelled = false;

    (async () => {
      try {
        const row = await getUiSchemaBySpecAndContext({
          spec_id: specId,
          context_key: contextKey,
        });

        if (cancelled || !row?.schema) return;

        const schema = row.schema as UiSchemaV1;
        if (!schema || typeof schema !== "object" || schema.version !== 1) return;

        const next = uiSchemaV1ToCanvasState(schema);
        useCanvasStore.setState({
          canvases: next.canvases,
          activeCanvasId: next.activeCanvasId,
        });
      } catch {
        // Ignore failures to preserve backward compatibility
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [mounted, isBuildMode, contextKey, specId]);

  const handleSaveCanvas = React.useCallback(async () => {
    if (!contextKey) return;
    if (specId == null) return;

    setCanvasSaving(true);
    setCanvasSaveError(null);
    try {
      const s = useCanvasStore.getState();
      const schema = canvasStateToUiSchemaV1({
        activeCanvasId: s.activeCanvasId,
        canvases: s.canvases,
      });

      await insertOrUpdateUiSchema({
        spec_id: specId,
        context_key: contextKey,
        schema,
      });
    } catch (e) {
      setCanvasSaveError(e instanceof Error ? e.message : "Failed to save canvas");
    } finally {
      setCanvasSaving(false);
    }
  }, [contextKey, specId]);

  React.useEffect(() => {
    if (!isResizing) return;

    const handleMove = (e: PointerEvent) => {
      const dx = e.clientX - dragStartXRef.current;
      const next = dragStartWidthRef.current + dx;
      setSidebarWidth(Math.max(280, Math.min(720, next)));
    };

    const handleUp = () => {
      setIsResizing(false);
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleUp);

    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleUp);
    };
  }, [isResizing]);

  if (!mounted || !contextKey) {
    return (
      <div className="h-screen flex flex-col overflow-hidden bg-background">
        <AppNav />
        <div className="flex-1 min-h-0 flex items-center justify-center">
          <div className="text-center">
            <div className="w-8 h-8 mx-auto mb-3 bg-linear-to-r from-primary to-purple-600 rounded-full animate-pulse"></div>
            <div className="text-muted-foreground text-sm font-medium">
              Loading your workspace...
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-background">
      <AppNav />
      <TamboProvider
        apiKey={process.env.NEXT_PUBLIC_TAMBO_API_KEY!}
        tamboUrl={process.env.NEXT_PUBLIC_TAMBO_URL!}
        components={components}
        tools={tools}
        mcpServers={mcpServers}
        contextKey={contextKey}
      >
        <TamboMcpProvider>
          <div
            className={
              "relative flex h-full min-h-0 overflow-hidden" +
              (isResizing ? " select-none" : "")
            }
          >
            <div className="absolute inset-0 bg-[radial-gradient(1200px_circle_at_18%_12%,hsl(var(--primary)/0.10),transparent_55%),radial-gradient(900px_circle_at_80%_18%,hsl(var(--accent)/0.28),transparent_52%)] dark:bg-[radial-gradient(1200px_circle_at_18%_12%,hsl(var(--primary)/0.14),transparent_55%),radial-gradient(900px_circle_at_80%_18%,hsl(var(--accent)/0.18),transparent_52%)]"></div>

            <div
              className={
                "relative flex h-full min-h-0 w-full overflow-hidden " +
                (isBuildMode ? "md:flex-row-reverse" : "md:flex-row")
              }
            >
              <aside
                className={
                  "relative flex w-full md:min-w-[280px] md:max-w-[720px] flex-col shrink-0 min-h-0 overflow-hidden " +
                  (mobilePane === "chat" ? "flex" : "hidden") +
                  " md:flex"
                }
                style={{ width: sidebarWidth }}
              >
                <div className="absolute inset-0 bg-card/65 backdrop-blur-xl" />
                <div className="relative flex flex-col h-full">
                  <div className="p-3 md:p-4 bg-background/35 backdrop-blur-sm">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-2 h-2 bg-primary rounded-full animate-pulse" />
                        <h2 className="font-semibold text-foreground">Assistant</h2>
                      </div>
                      <div className="md:hidden">
                        <div className="inline-flex items-center rounded-full bg-muted/50 p-1 ring-1 ring-border/60">
                          <button
                            type="button"
                            aria-pressed={mobilePane === "chat"}
                            onClick={() => setMobilePane("chat")}
                            className={
                              "px-3 py-1.5 text-xs font-medium rounded-full transition " +
                              (mobilePane === "chat"
                                ? "bg-background shadow-sm text-foreground"
                                : "text-muted-foreground")
                            }
                          >
                            Chat
                          </button>
                          <button
                            type="button"
                            aria-pressed={mobilePane === "canvas"}
                            onClick={() => setMobilePane("canvas")}
                            className={
                              "px-3 py-1.5 text-xs font-medium rounded-full transition " +
                              (mobilePane === "canvas"
                                ? "bg-background shadow-sm text-foreground"
                                : "text-muted-foreground")
                            }
                          >
                            Canvas
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex-1 min-h-0">
                    <MessageThreadFull />
                  </div>
                </div>
                <div className="pointer-events-none absolute inset-0 rounded-none ring-1 ring-black/5 dark:ring-white/10" />
                <div className="pointer-events-none absolute -right-8 top-0 h-full w-16 bg-linear-to-r from-transparent via-background/0 to-background/35 dark:to-background/20" />
              </aside>

              <div className="relative hidden md:flex w-3 shrink-0 items-stretch">
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="h-[72px] w-[6px] rounded-full bg-border/60" />
                </div>
                <div
                  role="separator"
                  aria-label="Resize chat panel"
                  aria-orientation="vertical"
                  className={
                    "relative z-10 w-full cursor-col-resize transition-colors" +
                    (isResizing ? " bg-primary/10" : " hover:bg-primary/10")
                  }
                  onPointerDown={(e) => {
                    setIsResizing(true);
                    dragStartXRef.current = e.clientX;
                    dragStartWidthRef.current = sidebarWidth;
                    (e.currentTarget as HTMLDivElement).setPointerCapture(
                      e.pointerId,
                    );
                  }}
                />
              </div>

              <main
                className={
                  "relative flex flex-1 min-h-0 flex-col overflow-hidden " +
                  (mobilePane === "canvas" ? "flex" : "hidden") +
                  " md:flex"
                }
              >
                <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-background/10 to-muted/20" />
                <div className="relative flex flex-col h-full">
                  <div className="p-3 md:p-4 bg-background/25 backdrop-blur-sm">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                        <h2 className="font-semibold text-foreground">Canvas</h2>
                      </div>

                      {isBuildMode && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={handleSaveCanvas}
                            disabled={canvasSaving || specId == null}
                            className={
                              "inline-flex items-center rounded-full px-3 py-1.5 text-xs font-medium transition " +
                              "bg-background/70 ring-1 ring-border/60 hover:bg-background/90 " +
                              "disabled:opacity-50 disabled:cursor-not-allowed"
                            }
                            title={
                              specId == null
                                ? "Open a saved spec to enable saving"
                                : "Save canvas"
                            }
                          >
                            {canvasSaving ? "Saving…" : "Save Canvas"}
                          </button>
                        </div>
                      )}

                      <div className="md:hidden">
                        <div className="inline-flex items-center rounded-full bg-muted/50 p-1 ring-1 ring-border/60">
                          <button
                            type="button"
                            aria-pressed={mobilePane === "chat"}
                            onClick={() => setMobilePane("chat")}
                            className={
                              "px-3 py-1.5 text-xs font-medium rounded-full transition " +
                              (mobilePane === "chat"
                                ? "bg-background shadow-sm text-foreground"
                                : "text-muted-foreground")
                            }
                          >
                            Chat
                          </button>
                          <button
                            type="button"
                            aria-pressed={mobilePane === "canvas"}
                            onClick={() => setMobilePane("canvas")}
                            className={
                              "px-3 py-1.5 text-xs font-medium rounded-full transition " +
                              (mobilePane === "canvas"
                                ? "bg-background shadow-sm text-foreground"
                                : "text-muted-foreground")
                            }
                          >
                            Canvas
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 min-h-0 flex flex-col">
                    {isBuildMode && canvasSaveError && (
                      <div className="px-3 md:px-4 pt-3">
                        <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                          {canvasSaveError}
                        </div>
                      </div>
                    )}
                    <div className="p-3 md:p-4">
                      <InteractableTabs interactableId="Tabs" />
                    </div>
                    <div className="px-3 md:px-4 pb-3 md:pb-4">
                      <InteractableCanvasDetails interactableId="CanvasDetails" />
                    </div>
                    <div className="flex-1 min-h-0 px-3 md:px-4 pb-3 md:pb-4">
                      <ComponentsCanvas className="h-full" />
                    </div>
                  </div>
                </div>
                <div className="pointer-events-none absolute inset-0 ring-1 ring-black/5 dark:ring-white/10" />
              </main>
            </div>
          </div>
        </TamboMcpProvider>
      </TamboProvider>
    </div>
  );
}
