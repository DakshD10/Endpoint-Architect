export type UiSchemaVersion = 1;

export interface UiSchemaComponentV1 {
  componentId: string;
  type: string;
  props: Record<string, unknown>;
}

export interface UiSchemaCanvasV1 {
  id: string;
  name: string;
  components: UiSchemaComponentV1[];
}

export interface UiSchemaV1 {
  version: UiSchemaVersion;
  activeCanvasId: string | null;
  canvases: UiSchemaCanvasV1[];
}

export function canvasStateToUiSchemaV1(params: {
  activeCanvasId: string | null;
  canvases: {
    id: string;
    name: string;
    components: { componentId: string; _componentType: string; [key: string]: unknown }[];
  }[];
}): UiSchemaV1 {
  return {
    version: 1,
    activeCanvasId: params.activeCanvasId,
    canvases: params.canvases.map((c) => ({
      id: c.id,
      name: c.name,
      components: (c.components ?? []).map((comp) => {
        const { componentId, _componentType, ...rest } = comp as {
          componentId: string;
          _componentType: string;
          [key: string]: unknown;
        };
        return {
          componentId,
          type: _componentType,
          props: { ...rest },
        };
      }),
    })),
  };
}

export function uiSchemaV1ToCanvasState(schema: UiSchemaV1): {
  activeCanvasId: string | null;
  canvases: {
    id: string;
    name: string;
    components: { componentId: string; _componentType: string; _inCanvas: true; canvasId: string; [key: string]: unknown }[];
  }[];
} {
  const canvases = (schema.canvases ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    components: (c.components ?? []).map((comp) => ({
      componentId: comp.componentId,
      _componentType: comp.type,
      _inCanvas: true as const,
      canvasId: c.id,
      ...(comp.props ?? {}),
    })),
  }));

  const activeCanvasId =
    schema.activeCanvasId && canvases.some((c) => c.id === schema.activeCanvasId)
      ? schema.activeCanvasId
      : canvases[0]?.id ?? null;

  return { canvases, activeCanvasId };
}

