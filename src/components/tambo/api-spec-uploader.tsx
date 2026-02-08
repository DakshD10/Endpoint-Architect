"use client";

/**
 * ApiSpecUploader – upload or paste OpenAPI spec JSON, emit parsed result for preview.
 * Writes to shared openapi-spec-store on successful parse so getOpenApiSpec tool can read it.
 */
import { parseOpenAPISpec } from "@/lib/openapi-parser";
import { setOpenApiSpec } from "@/lib/openapi-spec-store";
import { cn } from "@/lib/utils";
import * as React from "react";
import { z } from "zod";

export const apiSpecUploaderSchema = z.object({
  title: z.string().optional().describe("Optional title for the uploader section"),
  onParsed: z
    .function()
    .args(z.any(), z.any())
    .returns(z.void())
    .optional()
    .describe("Callback (parsedSpec, rawSpec) when spec is parsed; used by parent for state"),
});

export type ApiSpecUploaderProps = z.infer<typeof apiSpecUploaderSchema>;

function isOpenApiLike(obj: unknown): obj is Record<string, unknown> {
  if (!obj || typeof obj !== "object") return false;
  const o = obj as Record<string, unknown>;
  const v = o.openapi ?? o.swagger;
  return typeof v === "string" && (v.startsWith("3") || v.startsWith("2"));
}

export const ApiSpecUploader = React.forwardRef<HTMLDivElement, ApiSpecUploaderProps>(
  ({ title = "OpenAPI Spec", onParsed }, ref) => {
    const [rawInput, setRawInput] = React.useState("");
    const [error, setError] = React.useState<string | null>(null);
    const [isDragging, setIsDragging] = React.useState(false);

    const handleParse = React.useCallback(
      (text: string) => {
        setError(null);
        if (!text.trim()) {
          onParsed?.(null as never, null);
          return;
        }
        try {
          const raw = JSON.parse(text) as unknown;
          if (!isOpenApiLike(raw)) {
            setError("Invalid OpenAPI spec: expected openapi 3.x or swagger 2.0");
            onParsed?.(null as never, null);
            return;
          }
          const result = parseOpenAPISpec(raw);
          setOpenApiSpec(raw);
          onParsed?.(result, raw);
          if (result.errors.length > 0) {
            setError(result.errors.join("; "));
          }
        } catch (e) {
          const msg = e instanceof Error ? e.message : "Invalid JSON";
          setError(msg);
          onParsed?.(null as never, null);
        }
      },
      [onParsed],
    );

    const handlePaste = React.useCallback(
      (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const v = e.target.value;
        setRawInput(v);
        handleParse(v);
      },
      [handleParse],
    );

    const handleFile = React.useCallback(
      (file: File) => {
        const reader = new FileReader();
        reader.onload = () => {
          const text = String(reader.result ?? "");
          setRawInput(text);
          handleParse(text);
        };
        reader.onerror = () => setError("Failed to read file");
        reader.readAsText(file);
      },
      [handleParse],
    );

    const onDrop = React.useCallback(
      (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file?.type === "application/json" || file?.name.endsWith(".json")) {
          handleFile(file);
        } else {
          setError("Please drop a JSON file");
        }
      },
      [handleFile],
    );
    const onDragOver = React.useCallback((e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(true);
    }, []);
    const onDragLeave = React.useCallback(() => setIsDragging(false), []);

    return (
      <div
        ref={ref}
        className={cn(
          "w-full rounded-lg border border-border bg-card p-4 space-y-3",
        )}
      >
        {title && (
          <h3 className="text-sm font-medium text-foreground">{title}</h3>
        )}
        <div
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          className={cn(
            "border-2 border-dashed rounded-md p-4 transition-colors",
            isDragging ? "border-primary bg-primary/5" : "border-border",
          )}
        >
          <p className="text-xs text-muted-foreground mb-2">
            Drop a JSON file here or paste OpenAPI spec below
          </p>
          <textarea
            value={rawInput}
            onChange={handlePaste}
            placeholder='{"openapi":"3.0.0","paths":{...}}'
            className="w-full h-32 rounded border border-border bg-background px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        {error && (
          <p className="text-xs text-destructive" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  },
);
ApiSpecUploader.displayName = "ApiSpecUploader";
