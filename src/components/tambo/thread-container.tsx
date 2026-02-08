import { cn } from "@/lib/utils";
import {
  useCanvasDetection,
  usePositioning,
  useMergeRefs,
} from "@/lib/thread-hooks";
import * as React from "react";
import { useRef } from "react";

/**
 * Props for the ThreadContainer component
 */
export interface ThreadContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * Whether to disable automatic sidebar spacing.
   * When true, the component will not add margins for the sidebar.
   * Useful when the sidebar is positioned externally (e.g., in a flex container).
   * @default false
   */
  disableSidebarSpacing?: boolean;
}

/**
 * A responsive container component for message threads that handles
 * positioning relative to canvas space and sidebar.
 *
 * It automatically detects canvas presence and adjusts layout accordingly.
 */
export const ThreadContainer = React.forwardRef<
  HTMLDivElement,
  ThreadContainerProps
>(({ className, children, disableSidebarSpacing = false, ...props }, ref) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { hasCanvasSpace, canvasIsOnLeft } = useCanvasDetection(containerRef);
  const { isLeftPanel, historyPosition } = usePositioning(
    className,
    canvasIsOnLeft,
    hasCanvasSpace,
  );
  const mergedRef = useMergeRefs<HTMLDivElement | null>(ref, containerRef);

  // When disableSidebarSpacing, avoid any hasCanvasSpace-dependent classes so server and client render the same (hydration-safe).
  const layoutClasses = disableSidebarSpacing
    ? "flex-1"
    : cn(
        historyPosition === "right"
          ? "mr-[var(--sidebar-width,16rem)]"
          : "ml-[var(--sidebar-width,16rem)]",
        hasCanvasSpace ? "max-w-3xl" : "w-[calc(100%-var(--sidebar-width,16rem))]",
        hasCanvasSpace && (canvasIsOnLeft ? "border-l" : "border-r"),
        hasCanvasSpace && "border-border",
        !isLeftPanel && "ml-auto",
      );

  return (
    <div
      ref={mergedRef}
      className={cn(
        "flex flex-col overflow-hidden bg-background h-full",
        layoutClasses,
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
});
ThreadContainer.displayName = "ThreadContainer";

/**
 * Hook that provides positioning context for thread containers
 *
 * @returns {Object} Object containing:
 *   - containerRef: Reference to container element
 *   - hasCanvasSpace: Whether canvas space is available
 *   - canvasIsOnLeft: Whether canvas is positioned on the left
 *   - isLeftPanel: Whether the container is positioned as a left panel
 *   - historyPosition: Position of history sidebar ("left" or "right")
 */
export function useThreadContainerContext() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { hasCanvasSpace, canvasIsOnLeft } = useCanvasDetection(containerRef);
  const { isLeftPanel, historyPosition } = usePositioning(
    "",
    canvasIsOnLeft,
    hasCanvasSpace,
  );

  return {
    containerRef,
    hasCanvasSpace,
    canvasIsOnLeft,
    isLeftPanel,
    historyPosition,
  };
}
