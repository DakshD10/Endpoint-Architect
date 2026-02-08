"use client";

import { CanvasComponent, useCanvasStore } from "@/lib/canvas-storage";
import { components } from "@/lib/tambo";
import { cn } from "@/lib/utils";
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { TamboComponent } from "@tambo-ai/react";
import {
  CheckIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
  XIcon,
} from "lucide-react";
import * as React from "react";

// Define a generic component props interface that includes our canvas-specific props
type CanvasComponentProps = CanvasComponent;

/** Catches render errors from AI-generated components so one bad component doesn't crash the canvas. */
class CanvasComponentErrorBoundary extends React.Component<
  { children: React.ReactNode; componentId?: string },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error("[Canvas] Component render error:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
          Component failed to render. You can remove it from the canvas.
        </div>
      );
    }
    return this.props.children;
  }
}

export const ComponentsCanvas: React.FC<
  React.HTMLAttributes<HTMLDivElement>
> = ({ className, ...props }) => {
  const {
    canvases,
    activeCanvasId,
    createCanvas,
    updateCanvas,
    removeCanvas,
    setActiveCanvas,
    clearCanvas,
    removeComponent,
    addComponent,
    moveComponent,
  } = useCanvasStore();

  const [editingCanvasId, setEditingCanvasId] = React.useState<string | null>(
    null,
  );
  const [pendingDeleteCanvasId, setPendingDeleteCanvasId] = React.useState<
    string | null
  >(null);
  const [editingName, setEditingName] = React.useState("");

  const sensors = useSensors(useSensor(PointerSensor));

  // Set default canvas if none exists
  React.useEffect(() => {
    // Check if localStorage already has canvases before creating a new one
    const existingStore = localStorage.getItem("tambo-canvas-storage");
    const hasExistingCanvases =
      existingStore && JSON.parse(existingStore)?.state?.canvases?.length > 0;

    // Only create a default canvas if we don't have any in storage
    if (!hasExistingCanvases && canvases.length === 0) {
      createCanvas("New Canvas 1");
    } else if (!activeCanvasId && canvases.length > 0) {
      setActiveCanvas(canvases[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run once on first mount

  const handleDrop = React.useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      if (!activeCanvasId) return;

      const data = e.dataTransfer.getData("application/json");
      if (!data) return;

      try {
        const parsed = JSON.parse(data);
        if (!parsed.component || !parsed.props) return;

        const componentProps = parsed.props as CanvasComponentProps;
        const isMovingExisting =
          componentProps._inCanvas &&
          componentProps.componentId &&
          componentProps.canvasId;
        const sourceCanvasId = componentProps.canvasId;
        const componentId =
          componentProps.componentId ||
          `id-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

        // Skip if reordering within the same canvas (handled by dnd-kit)
        if (isMovingExisting && sourceCanvasId === activeCanvasId) {
          return;
        }

        // Move component between different canvases
        if (
          isMovingExisting &&
          sourceCanvasId &&
          sourceCanvasId !== activeCanvasId
        ) {
          moveComponent(sourceCanvasId, activeCanvasId, componentId);
          return;
        }

        // Add new component to canvas
        addComponent(activeCanvasId, {
          ...componentProps,
          componentId,
          _inCanvas: true,
          _componentType: parsed.component,
        });
      } catch (err) {
        console.error("Invalid drop data", err);
      }
    },
    [activeCanvasId, addComponent, moveComponent],
  );

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect =
      e.dataTransfer.effectAllowed === "move" ? "move" : "copy";
  };

  const handleCreateCanvas = React.useCallback(() => {
    createCanvas();
  }, [createCanvas]);

  const startRenameCanvas = React.useCallback(
    (id: string) => {
      const canvas = canvases.find((c) => c.id === id);
      if (!canvas) return;
      setEditingCanvasId(id);
      setEditingName(canvas.name);
      setPendingDeleteCanvasId(null);
    },
    [canvases],
  );

  const saveRenameCanvas = React.useCallback(() => {
    if (!editingCanvasId) return;
    const name = editingName.trim();
    if (name) {
      updateCanvas(editingCanvasId, name);
    }
    setEditingCanvasId(null);
  }, [editingCanvasId, editingName, updateCanvas]);

  const handleDeleteCanvas = React.useCallback(
    (id: string, confirmed = false) => {
      if (confirmed) {
        // Confirmed deletion, actually delete the canvas
        removeCanvas(id);
        setPendingDeleteCanvasId(null);
      } else {
        // Show confirmation UI
        setPendingDeleteCanvasId(id);
        // Auto-cancel after 10 seconds if no action taken
        setTimeout(() => {
          setPendingDeleteCanvasId((current) =>
            current === id ? null : current,
          );
        }, 10000);
      }
    },
    [removeCanvas],
  );

  // Find component definition from registry
  const renderComponent = (componentProps: CanvasComponentProps) => {
    const componentType = componentProps._componentType;
    const componentDef = components.find(
      (comp: TamboComponent) => comp.name === componentType,
    );

    if (!componentDef) {
      return (
        <div key={componentProps.componentId}>
          Unknown component type: {componentType}
        </div>
      );
    }
    const Component = componentDef.component;

    // Stronger validity check: accept functions (components) or React special objects
    // (forwardRef/memo) which expose a $$typeof symbol or a render function.
    const isRenderableComponent = (c: unknown) => {
      if (typeof c === "function") return true;
      if (typeof c === "object" && c !== null) {
        try {
          const obj = c as { $$typeof?: unknown; render?: unknown };
          if (obj.$$typeof) return true; // forwardRef/memo/etc
          if (typeof obj.render === "function") return true; // class-like objects
        } catch {
          // ignore
        }
      }
      return false;
    };

    if (!isRenderableComponent(Component)) {
      // Defensive: log details and show fallback UI instead of crashing.
      console.warn(
        `[ComponentsCanvas] Invalid component for type=\"${String(componentType)}\".`,
        componentDef,
      );
      return (
        <div key={componentProps.componentId} className="text-sm text-muted-foreground">
          Invalid component: {String(componentType)}
        </div>
      );
    }
    // Filter out our custom props that shouldn't be passed to the component
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { _componentType, componentId, canvasId, _inCanvas, ...cleanProps } =
      componentProps;

    return (
      <CanvasComponentErrorBoundary componentId={componentProps.componentId}>
        <Component {...cleanProps} />
      </CanvasComponentErrorBoundary>
    );
  };

  const SortableItem: React.FC<{ componentProps: CanvasComponentProps }> = ({
    componentProps,
  }) => {
    const { attributes, listeners, setNodeRef, transform, transition } =
      useSortable({ id: componentProps.componentId });

    const style = {
      transform: CSS.Transform.toString(transform),
      transition,
    };

    // Extract the necessary props for the delete button
    const { canvasId, componentId, _componentType } = componentProps;

    return (
      <div className="relative group">
        {/* Delete button outside the sortable area */}
        <div className="absolute -top-2 -right-2 z-50">
          <button
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (canvasId && componentId) {
                removeComponent(canvasId, componentId);
              }
            }}
            className={
              "bg-background/80 backdrop-blur-md rounded-full p-1 " +
              "opacity-0 group-hover:opacity-100 transition-opacity " +
              "shadow-sm ring-1 ring-border/60 hover:bg-background"
            }
            title="Remove"
          >
            <XIcon className="h-3 w-3" />
          </button>
        </div>

        {/* Sortable content - make it draggable to other canvases */}
        <div
          ref={setNodeRef}
          style={style}
          {...attributes}
          {...listeners}
          draggable={true}
          onDragStart={(e) => {
            // Set drag data for moving between canvases
            const dragData = {
              component: _componentType,
              props: {
                ...componentProps,
                _inCanvas: true,
                componentId,
                canvasId,
              },
            };
            e.dataTransfer.setData(
              "application/json",
              JSON.stringify(dragData),
            );
            e.dataTransfer.effectAllowed = "move";
          }}
          className={
            "cursor-grab active:cursor-grabbing " +
            "rounded-2xl bg-card/70 backdrop-blur-sm " +
            "shadow-sm shadow-black/4 dark:shadow-black/30 " +
            "ring-1 ring-border/60 " +
            "hover:shadow-md hover:ring-border/80 transition-[box-shadow,transform] duration-200"
          }
        >
          <div className="p-4">
            {renderComponent(componentProps)}
          </div>
        </div>
      </div>
    );
  };

  const handleDragEnd = React.useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (!over || !activeCanvasId) return;

      if (active.id !== over.id) {
        const overIndex = useCanvasStore
          .getState()
          .getComponents(activeCanvasId)
          .findIndex((c) => c.componentId === over.id);
        if (overIndex === -1) return;
        useCanvasStore
          .getState()
          .reorderComponent(activeCanvasId, active.id as string, overIndex);
      }
    },
    [activeCanvasId],
  );

  const activeCanvas = canvases.find((c) => c.id === activeCanvasId);

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      className={cn(
        "w-full h-full flex flex-col relative",
        "bg-[radial-gradient(900px_circle_at_30%_10%,hsl(var(--primary)/0.08),transparent_58%),radial-gradient(700px_circle_at_80%_40%,hsl(var(--accent)/0.55),transparent_55%)]",
        className,
      )}
      {...props}
    >
      <div
        className={cn(
          "flex items-center overflow-x-auto p-2 pr-10 gap-1",
          "bg-background/45 backdrop-blur-xl",
          "shadow-[inset_0_-1px_0_0_hsl(var(--border)/0.45)]",
          "[&::-webkit-scrollbar]:w-1.5",
          "[&::-webkit-scrollbar-thumb]:bg-muted-foreground/20",
          "[&::-webkit-scrollbar-thumb]:rounded-full",
          "[&::-webkit-scrollbar:horizontal]:h-1",
        )}
      >
        {canvases.map((c) => (
          <div
            key={c.id}
            data-canvas-id={c.id}
            onClick={() => {
              setActiveCanvas(c.id);
              setPendingDeleteCanvasId(null);
            }}
            className={cn(
              "px-3 py-1.5 text-sm cursor-pointer select-none whitespace-nowrap flex items-center gap-1 rounded-full",
              "ring-1 ring-transparent",
              activeCanvasId === c.id
                ? "ring-primary/25 bg-primary/10 text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/40 hover:ring-border/60",
            )}
          >
            {editingCanvasId === c.id ? (
              <>
                <input
                  autoFocus
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  className="bg-transparent border-b border-border/50 focus:outline-none text-sm w-28"
                />
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    saveRenameCanvas();
                  }}
                  className="ml-1 p-0.5 hover:text-foreground"
                  title="Save"
                >
                  <CheckIcon className="h-3 w-3" />
                </button>
              </>
            ) : (
              <>
                <span>{c.name}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    startRenameCanvas(c.id);
                  }}
                  className="ml-1 p-0.5 hover:text-foreground"
                  title="Rename"
                >
                  <PencilIcon className="h-3 w-3" />
                </button>
                {canvases.length > 1 &&
                  (pendingDeleteCanvasId === c.id ? (
                    <div className="ml-1 flex items-center gap-1 px-2 py-0.5 bg-destructive/10 rounded text-xs text-destructive ring-1 ring-destructive/20">
                      <span>Delete?</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteCanvas(c.id, true);
                        }}
                        className="p-0.5 hover:text-red-900 dark:hover:text-red-100"
                        title="Confirm delete"
                      >
                        <CheckIcon className="h-3 w-3" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setPendingDeleteCanvasId(null);
                        }}
                        className="p-0.5 hover:text-red-900 dark:hover:text-red-100"
                        title="Cancel delete"
                      >
                        <XIcon className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteCanvas(c.id);
                      }}
                      className="ml-1 p-0.5 hover:text-foreground"
                      title="Delete canvas"
                    >
                      <TrashIcon className="h-3 w-3" />
                    </button>
                  ))}
              </>
            )}
          </div>
        ))}
      </div>

      <div className="absolute top-2 right-2">
        <button
          onClick={handleCreateCanvas}
          className="p-1.5 hover:text-foreground bg-background/70 backdrop-blur-sm rounded-full shadow-sm ring-1 ring-border/60 hover:bg-background/90 transition-colors"
          title="New canvas"
        >
          <PlusIcon className="h-4 w-4" />
        </button>
      </div>

      <div className="absolute bottom-4 right-4 z-50">
        {activeCanvasId && (
          <button
            onClick={() => activeCanvasId && clearCanvas(activeCanvasId)}
            className="px-3 py-1.5 bg-background/80 backdrop-blur-md rounded-full text-sm text-muted-foreground hover:text-foreground hover:bg-muted/60 flex items-center gap-1.5 shadow-sm ring-1 ring-border/60 transition-colors"
            title="Clear canvas"
          >
            <XIcon className="h-4 w-4" />
            <span>Clear</span>
          </button>
        )}
      </div>

      <div className="flex-1 overflow-auto p-6 min-h-0">
        {!activeCanvas || activeCanvas.components.length === 0 ? (
          <div className="h-full min-h-50 flex items-center justify-center rounded-2xl bg-background/35 backdrop-blur-sm ring-1 ring-border/60">
            <div className="max-w-sm text-center">
              <div className="mx-auto mb-3 h-10 w-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shadow-sm">
                <PlusIcon className="h-5 w-5" />
              </div>
              <div className="text-sm font-medium text-foreground">Drop components onto your canvas</div>
              <div className="mt-1 text-xs text-muted-foreground">Drag charts, tables, and cards from chat to build a workspace.</div>
            </div>
          </div>
        ) : (
          <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
            <SortableContext
              items={activeCanvas.components.map((c) => c.componentId)}
              strategy={verticalListSortingStrategy}
            >
              <div className="grid gap-4">
                {activeCanvas.components.map((c) => (
                  <SortableItem key={c.componentId} componentProps={c} />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>
    </div>
  );
};

export default ComponentsCanvas;
