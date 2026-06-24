"use client";

import type { ReactNode } from "react";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  workspaceDragGridClassNames,
  workspaceDragGridSortableStyle,
  type WorkspacePreviewViewport,
} from "./AcceleratorWorkspaceBuilderTokens";

export type AcceleratorWorkspaceDragGridCellModel = {
  contractSummary: string;
  id: string;
  languageHash?: string;
  order: number;
  sizePreset: string;
  spans: Record<WorkspacePreviewViewport, number>;
};

export function AcceleratorWorkspaceDragGrid({
  children,
  gridSystem = "accelerator.portal.grid_v1",
  itemIds,
  onDragStart,
  onReorder,
  viewport = "desktop",
}: {
  children: ReactNode;
  gridSystem?: string;
  itemIds: readonly string[];
  onDragStart?: (itemId: string) => void;
  onReorder?: (sourceItemId: string, targetItemId: string) => void;
  viewport?: WorkspacePreviewViewport;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragStart(event: DragStartEvent) {
    onDragStart?.(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    const sourceId = String(event.active.id);
    const targetId = event.over ? String(event.over.id) : null;
    if (targetId && targetId !== sourceId) onReorder?.(sourceId, targetId);
  }

  return (
    <DndContext
      id={gridSystem}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
      onDragStart={handleDragStart}
      sensors={sensors}
    >
      <SortableContext items={[...itemIds]} strategy={rectSortingStrategy}>
        <div
          className={`${workspaceDragGridClassNames.gridBase} ${gridClassName(viewport)}`}
          data-grid-system={gridSystem}
        >
          {children}
        </div>
      </SortableContext>
    </DndContext>
  );
}

export function AcceleratorWorkspaceDragGridCell({
  cell,
  children,
  disabled = false,
  selected = false,
  viewport = "desktop",
}: {
  cell: AcceleratorWorkspaceDragGridCellModel;
  children: ReactNode;
  disabled?: boolean;
  selected?: boolean;
  viewport?: WorkspacePreviewViewport;
}) {
  const sortable = useSortable({ disabled, id: cell.id });
  const className = [
    workspaceDragGridClassNames.cellBase,
    disabled ? "" : workspaceDragGridClassNames.cellInteractive,
    selected ? workspaceDragGridClassNames.cellSelected : "",
    sortable.isDragging ? workspaceDragGridClassNames.cellDragging : "",
    spanClassName(cell.spans[viewport]),
  ].filter(Boolean).join(" ");

  return (
    <div
      className={className}
      data-contract-language={cell.contractSummary}
      data-grid-order={cell.order}
      data-grid-size={cell.sizePreset}
      data-language-hash={cell.languageHash}
      ref={sortable.setNodeRef}
      style={workspaceDragGridSortableStyle(
        CSS.Transform.toString(sortable.transform),
        sortable.transition,
        sortable.isDragging,
      )}
      {...sortable.attributes}
      {...sortable.listeners}
    >
      {children}
    </div>
  );
}

function gridClassName(viewport: WorkspacePreviewViewport) {
  if (viewport === "mobile") return workspaceDragGridClassNames.gridMobile;
  if (viewport === "tablet") return workspaceDragGridClassNames.gridTablet;
  return workspaceDragGridClassNames.gridDesktop;
}

function spanClassName(span: number) {
  if (span >= 12) return workspaceDragGridClassNames.span12;
  if (span >= 6) return workspaceDragGridClassNames.span6;
  if (span >= 4) return workspaceDragGridClassNames.span4;
  if (span >= 3) return workspaceDragGridClassNames.span3;
  if (span >= 2) return workspaceDragGridClassNames.span2;
  return workspaceDragGridClassNames.span1;
}
