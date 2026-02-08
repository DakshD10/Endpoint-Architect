"use client";

/**
 * ActionResultCard – feedback after POST/DELETE. AI-safe: guards partial props.
 */
import { cn } from "@/lib/utils";
import { CheckCircle, XCircle } from "lucide-react";
import * as React from "react";
import { z } from "zod";

export const actionResultCardSchema = z.object({
  success: z.boolean().describe("Whether the action succeeded"),
  message: z.string().optional().describe("Short message to show"),
  data: z.unknown().optional().describe("Optional payload to display"),
});

export type ActionResultCardProps = z.infer<typeof actionResultCardSchema>;

export const ActionResultCard = React.forwardRef<HTMLDivElement, ActionResultCardProps>(
  ({ success, message, data }, ref) => {
    const Icon = success ? CheckCircle : XCircle;
    const msg = message ?? (success ? "Action completed." : "Action failed.");

    return (
      <div
        ref={ref}
        className={cn(
          "w-full rounded-lg border p-4",
          success
            ? "border-green-500/50 bg-green-500/10 text-green-700 dark:text-green-400"
            : "border-destructive/50 bg-destructive/10 text-destructive",
        )}
      >
        <div className="flex items-start gap-3">
          <Icon className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <p className="font-medium">{msg}</p>
            {data !== undefined && data !== null && (
              <pre className="mt-2 text-xs overflow-auto max-h-24 rounded bg-muted/30 dark:bg-muted/15 p-2">
                {typeof data === "string"
                  ? data
                  : JSON.stringify(data, null, 2)}
              </pre>
            )}
          </div>
        </div>
      </div>
    );
  },
);
ActionResultCard.displayName = "ActionResultCard";
