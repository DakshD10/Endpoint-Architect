"use client";

/**
 * MetricCard – single metric (count, summary). AI-safe: guards partial props.
 */
import * as React from "react";
import { z } from "zod";

export const metricCardSchema = z.object({
  title: z.string().optional().describe("Metric label"),
  value: z.union([z.string(), z.number()]).optional().describe("Main value to show"),
  subtitle: z.string().optional().describe("Optional subtitle or unit"),
  trend: z.string().optional().describe("Optional trend e.g. '+12%'"),
});

export type MetricCardProps = z.infer<typeof metricCardSchema>;

export const MetricCard = React.forwardRef<HTMLDivElement, MetricCardProps>(
  ({ title, value, subtitle, trend }, ref) => {
    const displayValue =
      value === undefined || value === null ? "—" : String(value);

    return (
      <div
        ref={ref}
        className="w-full rounded-lg border border-border bg-card p-4"
      >
        {title != null && title !== "" && (
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            {title}
          </p>
        )}
        <p className="text-2xl font-semibold text-foreground mt-1">
          {displayValue}
        </p>
        {(subtitle != null && subtitle !== "") && (
          <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
        )}
        {trend != null && trend !== "" && (
          <p className="text-xs text-primary mt-1">{trend}</p>
        )}
      </div>
    );
  },
);
MetricCard.displayName = "MetricCard";
