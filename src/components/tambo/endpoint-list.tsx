"use client";

import { cn } from "@/lib/utils";
import React from "react";
import { z } from "zod";

export const endpointListSchema = z.object({
  spec: z.object({
    baseUrl: z.string().optional(),
    endpoints: z.array(
      z.object({
        method: z.string(),
        path: z.string(),
        description: z.string().optional(),
        summary: z.string().optional(),
      })
    ),
    errors: z.array(z.string()).optional(),
  }),
  onSelectEndpoint: z.function().optional(), // Callback not serializable via tool args usually, but schema kept for props
  title: z.string().optional(),
  selectedKey: z.string().optional(),
});

type EndpointListEndpoint = z.infer<
  typeof endpointListSchema
>["spec"]["endpoints"][number];

export type EndpointListProps = z.infer<typeof endpointListSchema> & {
  onSelectEndpoint?: (endpoint: EndpointListEndpoint) => void;
};

export function EndpointList({
  spec,
  onSelectEndpoint,
  title,
  selectedKey,
}: EndpointListProps) {
  if (!spec || !spec.endpoints || spec.endpoints.length === 0) {
    return (
      <div className="p-4 text-center text-muted-foreground border rounded-md bg-muted/20">
        No endpoints found.
      </div>
    );
  }

  return (
    <div className="w-full space-y-4">
      {title && <h3 className="font-semibold text-lg">{title}</h3>}
      {spec.baseUrl && (
        <div className="text-sm text-muted-foreground break-all">
          Base URL: {spec.baseUrl}
        </div>
      )}
      <div className="space-y-2">
        {spec.endpoints.map((endpoint) => {
          const key = `${endpoint.method}-${endpoint.path}`;
          const isSelected = selectedKey === key;
          
          return (
            <div
              key={key}
              onClick={() => onSelectEndpoint?.(endpoint)}
              className={cn(
                "p-3 rounded-md border cursor-pointer hover:bg-muted/50 transition-colors",
                isSelected ? "border-primary bg-muted/50" : "bg-card",
                !onSelectEndpoint && "cursor-default hover:bg-card"
              )}
            >
              <div className="flex items-center gap-2 mb-1">
                <span
                  className={cn(
                    "uppercase text-xs font-bold px-1.5 py-0.5 rounded",
                    getMethodColor(endpoint.method)
                  )}
                >
                  {endpoint.method}
                </span>
                <code className="text-xs flex-1">{endpoint.path}</code>
              </div>
              {(endpoint.summary || endpoint.description) && (
                <div className="text-sm text-muted-foreground line-clamp-2">
                  {endpoint.summary || endpoint.description}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function getMethodColor(method: string) {
  switch (method.toLowerCase()) {
    case "get":
      return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
    case "post":
      return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
    case "put":
      return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200";
    case "delete":
      return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
    case "patch":
      return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
    default:
      return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200";
  }
}
