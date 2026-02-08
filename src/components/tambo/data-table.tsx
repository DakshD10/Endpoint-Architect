"use client";

/**
 * DataTable – Tambo-safe schema (no z.record). Rows = array of arrays of primitives.
 * Renders defensively: handles missing columns/rows and legacy object rows from canvas.
 */
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import React from "react";
import { z } from "zod";

/** Primitive cell value; no record types for Tambo compatibility. */
const cellSchema = z.union([
  z.string(),
  z.number(),
  z.boolean(),
  z.null(),
]);

export const dataTableSchema = z.object({
  columns: z
    .array(
      z.object({
        key: z.string(),
        label: z.string().optional(),
      })
    )
    .optional()
    .default([])
    .describe("Column definitions; key is id, label is header text"),
  rows: z
    .array(z.array(cellSchema))
    .optional()
    .default([])
    .describe("Row data: each row is an array of primitive values in column order"),
  title: z.string().optional().describe("Optional title for the table"),
  className: z.string().optional().describe("Optional class name"),
});

export type DataTableProps = z.infer<typeof dataTableSchema>;

function formatCell(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function DataTable({
  columns = [],
  rows = [],
  title,
  className,
}: DataTableProps) {
  const safeColumns = Array.isArray(columns) ? columns : [];
  const safeRows = Array.isArray(rows) ? rows : [];

  if (safeRows.length === 0 && safeColumns.length === 0) {
    return (
      <div className={cn("text-center p-4 border rounded-md text-muted-foreground", className)}>
        No data available
      </div>
    );
  }

  const headers =
    safeColumns.length > 0
      ? safeColumns.map((c) => (c?.label ?? c?.key ?? ""))
      : safeRows[0] && Array.isArray(safeRows[0])
        ? (safeRows[0] as unknown[]).map((_, i) => `Col ${i + 1}`)
        : [];

  return (
    <div className={cn("w-full space-y-2", className)}>
      {title && <h3 className="font-semibold text-lg">{title}</h3>}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {headers.map((label, i) => (
                <TableHead key={i}>{label}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {(safeColumns.length > 0 ? safeRows : safeRows.slice(1)).map((row, rowIndex) => {
              const cells = Array.isArray(row) ? (row as unknown[]) : [];
              const rowObj = row != null && typeof row === "object" && !Array.isArray(row) ? (row as Record<string, unknown>) : null;
              return (
                <TableRow key={rowIndex}>
                  {safeColumns.length > 0
                    ? safeColumns.map((col, colIdx) => {
                        const val = rowObj ? rowObj[col?.key] : cells[colIdx];
                        return (
                          <TableCell key={`${rowIndex}-${col?.key ?? colIdx}`}>
                            {formatCell(val)}
                          </TableCell>
                        );
                      })
                    : cells.map((cell, colIdx) => (
                        <TableCell key={`${rowIndex}-${colIdx}`}>
                          {formatCell(cell)}
                        </TableCell>
                      ))}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
