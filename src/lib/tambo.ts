/**
 * @file tambo.ts
 * @description Central configuration for Tambo: tools (API + context) and components (generative UI).
 * Intent → Tools → Components → Canvas. AI decides which tools and components to use.
 */

import { ActionResultCard, actionResultCardSchema } from "@/components/tambo/action-result-card";
import { ApiForm, apiFormSchema } from "@/components/tambo/api-form";
import { ApiResponseViewer, apiResponseViewerSchema } from "@/components/tambo/api-response-viewer";
import { ApiSpecUploader, apiSpecUploaderSchema } from "@/components/tambo/api-spec-uploader";
import { DataTable, dataTableSchema } from "@/components/tambo/data-table";
import { EndpointList, endpointListSchema } from "@/components/tambo/endpoint-list";
import { Graph, graphSchema } from "@/components/tambo/graph";
import { MetricCard, metricCardSchema } from "@/components/tambo/metric-card";
import { SelectForm, selectFormSchema } from "@/components/tambo/select-form";
import type { TamboComponent } from "@tambo-ai/react";
import { TamboTool } from "@tambo-ai/react";
import { z } from "zod";
import { createResource, createResourceSchema } from "@/lib/tools/create-resource";
import { deleteResource, deleteResourceSchema } from "@/lib/tools/delete-resource";
import { executeApiRequest, executeApiRequestSchema } from "@/lib/tools/execute-api-request";
import { getOpenApiSpec } from "@/lib/tools/get-openapi-spec";
import { getLastApiResponse } from "@/lib/tools/get-last-api-response";
import {
  getSpecInsights,
  getSpecInsightsSchema,
} from "@/lib/tools/get-spec-insights";
import {
  getSalesData,
  getProducts,
  getUserData,
  getKPIs,
} from "@/services/analytics-data";

/** Only include tools with a callable .tool to avoid runtime "reading 'call'" errors. */
function toStableTools(list: TamboTool[]): TamboTool[] {
  return list.filter((t) => typeof t?.tool === "function");
}

export const tools: TamboTool[] = toStableTools([
  {
    name: "getOpenApiSpec",
    description:
      "Get the currently uploaded OpenAPI spec (JSON). Call this FIRST when the user asks to create an API request form, list endpoints, or use any endpoint. Returns { spec }. If spec is null, tell the user to upload a spec on the Dashboard first.",
    tool: getOpenApiSpec,
    toolSchema: z.function().args(z.object({}).optional()),
  },
  {
    name: "getLastApiResponse",
    description:
      "Get the most recent API response (from executeApiRequest, createResource, deleteResource, or ApiForm). Returns { response, ok, status, hasData }. Use this to visualize data as a chart (Graph) or table (DataTable), or to show feedback. Call after running a request.",
    tool: getLastApiResponse,
    toolSchema: z.function().args(z.object({}).optional()),
  },
  {
    name: "executeApiRequest",
    description:
      "Execute a GET or POST (or PUT/PATCH/DELETE) request. Pass url (required), method (default get), body (optional JSON string). Stores the response globally so getLastApiResponse and charts/tables can use it. Use for JSONPlaceholder or any API.",
    tool: executeApiRequest,
    toolSchema: z.function().args(executeApiRequestSchema),
  },
  {
    name: "createResource",
    description:
      "POST to create a resource. Pass url and body (JSON string). Validates body is JSON, stores response. Use for e.g. creating a new post on JSONPlaceholder.",
    tool: createResource,
    toolSchema: z.function().args(createResourceSchema),
  },
  {
    name: "deleteResource",
    description:
      "DELETE a resource by URL. Pass url (e.g. https://jsonplaceholder.typicode.com/posts/1). Stores response. Use to delete an item by id.",
    tool: deleteResource,
    toolSchema: z.function().args(deleteResourceSchema),
  },
  {
    name: "getSalesData",
    description:
      "Get monthly sales revenue and units data. Can filter by region (North, South, East, West) or category (Electronics, Clothing, Home)",
    tool: getSalesData,
    toolSchema: z.function().args(
      z.object({ region: z.string().optional(), category: z.string().optional() }).default({}),
    ),
  },
  {
    name: "getProducts",
    description:
      "Get top products with sales and revenue information. Can filter by category (Electronics, Furniture, Appliances)",
    tool: getProducts,
    toolSchema: z.function().args(z.object({ category: z.string().optional() }).default({})),
  },
  {
    name: "getUserData",
    description:
      "Get monthly user growth and activity data. Can filter by segment (Free, Premium, Enterprise)",
    tool: getUserData,
    toolSchema: z.function().args(z.object({ segment: z.string().optional() }).default({})),
  },
  {
    name: "getKPIs",
    description:
      "Get key business performance indicators. Can filter by category (Financial, Growth, Quality, Retention, Marketing)",
    tool: getKPIs,
    toolSchema: z.function().args(z.object({ category: z.string().optional() }).default({})),
  },
  {
    name: "getSpecInsights",
    description:
      "Get analytics/insights for a previously saved OpenAPI spec by spec_id. Returns metrics (total endpoints, schema count), an HTTP method breakdown, and an endpoint preview list. Usage may be missing; if so, show 'No usage data yet' and do not crash. After calling this tool, render insights visually using MetricCard for metrics, Graph for method breakdown, and optionally DataTable for endpoint preview. Add the rendered components to the Canvas like an analytics panel.",
    tool: getSpecInsights,
    toolSchema: z.function().args(getSpecInsightsSchema),
  },
]);

/** Only include components with a valid .component (function or forwardRef/memo object). */
function toStableComponents(list: TamboComponent[]): TamboComponent[] {
  return list.filter(
    (c) =>
      c != null &&
      c.component != null &&
      (typeof c.component === "function" ||
        (typeof c.component === "object" && (c.component as object) !== null)),
  );
}

export const components: TamboComponent[] = toStableComponents([
  {
    name: "Graph",
    description:
      "Chart component (bar, line, or pie). Use to visualize API response data or any dataset. Pass data: { type: 'bar'|'line'|'pie', labels: string[], datasets: [{ label, data: number[], color? }] }, title. After rendering, suggest adding to canvas for the dashboard. Use getLastApiResponse to get data from the last API call, then transform to labels/datasets.",
    component: Graph,
    propsSchema: graphSchema,
  },
  {
    name: "SelectForm",
    description:
      "Use for single- or multi-choice questions. Pass groups: [{ label, options: string[] }], mode: 'single'|'multi', optional title.",
    component: SelectForm,
    propsSchema: selectFormSchema,
  },
  {
    name: "ApiSpecUploader",
    description:
      "Use when the user wants to upload or paste an OpenAPI spec. Renders drop zone and text area for JSON.",
    component: ApiSpecUploader,
    propsSchema: apiSpecUploaderSchema,
  },
  {
    name: "EndpointList",
    description:
      "Displays endpoints from a parsed OpenAPI spec. Pass spec: { baseUrl, endpoints, errors } and optionally onSelectEndpoint, title, selectedKey.",
    component: EndpointList,
    propsSchema: endpointListSchema,
  },
  {
    name: "ApiForm",
    description:
      "Dynamic request form for one endpoint. Call getOpenApiSpec first, then pass endpoint (method, path, pathParams, queryParams, requestBody), baseUrl, optional title. Renders path/query/body inputs and Send button; stores response globally.",
    component: ApiForm,
    propsSchema: apiFormSchema,
  },
  {
    name: "ApiResponseViewer",
    description:
      "Shows API response (status, body). Pass response: { ok, status, statusText, data, json?, headers? }, optional title, maxHeight.",
    component: ApiResponseViewer,
    propsSchema: apiResponseViewerSchema,
  },
  {
    name: "DataTable",
    description:
      "Table with explicit columns and rows. Pass columns: [{ key, label? }] and rows: array of arrays of primitives (each row = values in column order). Convert API array-of-objects into columns (from keys) and rows (object values per row in same order). Use for last API response arrays.",
    component: DataTable,
    propsSchema: dataTableSchema,
  },
  {
    name: "MetricCard",
    description:
      "Single metric (count or summary). Pass title, value (string or number), optional subtitle, optional trend (e.g. '+12%'). Use for KPIs or single values from API.",
    component: MetricCard,
    propsSchema: metricCardSchema,
  },
  {
    name: "ActionResultCard",
    description:
      "Feedback after POST/DELETE. Pass success: boolean, message?: string, data?: any. Use after createResource or deleteResource to confirm the action.",
    component: ActionResultCard,
    propsSchema: actionResultCardSchema,
  },
]);

// Runtime sanity check: warn if any originally-registered components were invalid and filtered out.
if (process.env.NODE_ENV !== "production") {
  const registeredNames = [
    "Graph",
    "SelectForm",
    "ApiSpecUploader",
    "EndpointList",
    "ApiForm",
    "ApiResponseViewer",
    "DataTable",
    "MetricCard",
    "ActionResultCard",
  ];
  registeredNames.forEach((name) => {
    const found = components.find((c) => c.name === name);
    if (!found) {
      console.warn(`[tambo] Component \"${name}\" is missing or invalid in the components registry.`);
    }
  });
}
