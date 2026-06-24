"use client";

import { Fragment, useState, type ReactNode } from "react";
import type { DocumentCanvasEntry, DocumentCanvasGroupEntry } from "@/lib/accelerator/documents/document-group-blocks";
import type { DocumentsExplorerItem } from "@/lib/accelerator/portfolio/render-model";
import { DocumentTile } from "./primitives/DocumentTile";
import { DocumentGroupTile } from "./primitives/DocumentGroupTile";

export function DocumentsWorkspaceCanvas({
  entries,
  onOpenItem,
  onOpenGroup,
  onDropOnItem,
  onDropOnGroup,
  onDelete,
  deletingFileRef,
  linkTarget,
  downloadLinks,
  selectedItemId = null,
  selectedGroupId = null,
  renderSelectedItem = null,
  renderSelectedGroup = null,
}: {
  entries: readonly DocumentCanvasEntry[];
  onOpenItem: (item: DocumentsExplorerItem) => void;
  onOpenGroup: (entry: DocumentCanvasGroupEntry) => void;
  onDropOnItem: (draggedItemId: string, targetItemId: string) => void;
  onDropOnGroup: (draggedItemId: string, groupId: string) => void;
  onDelete: ((item: DocumentsExplorerItem) => void) | null;
  deletingFileRef: string | null;
  linkTarget: "_blank" | "_self";
  downloadLinks: boolean;
  selectedItemId?: string | null;
  selectedGroupId?: string | null;
  renderSelectedItem?: ((item: DocumentsExplorerItem) => ReactNode) | null;
  renderSelectedGroup?: ((entry: DocumentCanvasGroupEntry) => ReactNode) | null;
}) {
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{ kind: "item" | "group"; id: string } | null>(null);

  function clearDragState() {
    setDraggedItemId(null);
    setDropTarget(null);
  }

  return (
    <div
      className="mx-auto grid w-full justify-center gap-x-5 gap-y-8"
      style={{ maxWidth: 720, gridTemplateColumns: "repeat(auto-fit, 216px)" }}
    >
      {entries.map((entry) => (
        <Fragment key={entry.id}>
          {entry.kind === "item" ? (
            <div
              draggable
              data-document-canvas-item-id={entry.item.id}
              onDragStart={(event) => {
                setDraggedItemId(entry.item.id);
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", entry.item.id);
              }}
              onDragEnd={clearDragState}
              onDragOver={(event) => {
                if (!draggedItemId || draggedItemId === entry.item.id) return;
                event.preventDefault();
                setDropTarget({ kind: "item", id: entry.item.id });
              }}
              onDragLeave={() => {
                setDropTarget((current) => current?.kind === "item" && current.id === entry.item.id ? null : current);
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (draggedItemId && draggedItemId !== entry.item.id) {
                  onDropOnItem(draggedItemId, entry.item.id);
                }
                clearDragState();
              }}
              className={dropTarget?.kind === "item" && dropTarget.id === entry.item.id ? "rounded-[24px] bg-[#F6F5F2] p-2" : undefined}
            >
              <DocumentTile
                item={entry.item}
                layout="workspace"
                onOpen={onOpenItem}
                selected={selectedItemId === entry.item.id}
                preventNavigationOnOpen
                linkTarget={linkTarget}
                downloadLinks={downloadLinks}
                onDelete={onDelete && entry.item.href ? () => onDelete(entry.item) : null}
                deleting={deletingFileRef === entry.item.href}
              />
            </div>
          ) : (
            <div
              data-document-group-id={entry.id}
              onDragOver={(event) => {
                if (!draggedItemId) return;
                event.preventDefault();
                setDropTarget({ kind: "group", id: entry.id });
              }}
              onDragLeave={() => {
                setDropTarget((current) => current?.kind === "group" && current.id === entry.id ? null : current);
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (draggedItemId) {
                  onDropOnGroup(draggedItemId, entry.id);
                }
                clearDragState();
              }}
              className={dropTarget?.kind === "group" && dropTarget.id === entry.id ? "rounded-[24px] bg-[#F6F5F2] p-2" : undefined}
            >
              <DocumentGroupTile
                entry={entry}
                selected={selectedGroupId === entry.id}
                onOpen={() => onOpenGroup(entry)}
              />
            </div>
          )}

          {entry.kind === "item" && selectedItemId === entry.item.id && renderSelectedItem ? (
            <div className="col-span-full">
              {renderSelectedItem(entry.item)}
            </div>
          ) : null}
          {entry.kind === "group" && selectedGroupId === entry.id && renderSelectedGroup ? (
            <div className="col-span-full">
              {renderSelectedGroup(entry)}
            </div>
          ) : null}
        </Fragment>
      ))}
    </div>
  );
}
