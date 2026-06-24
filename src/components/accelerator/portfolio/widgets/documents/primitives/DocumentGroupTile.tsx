"use client";

import { MoreHorizontal } from "lucide-react";
import type { DocumentCanvasGroupEntry } from "@/lib/accelerator/documents/document-group-blocks";
import { DOCUMENT_SURFACE, WORKSPACE_DOCUMENT_TILE_WIDTH } from "../surface";
import { DocumentGroupPreview } from "./DocumentGroupPreview";

export function DocumentGroupTile({
  entry,
  selected = false,
  onOpen,
}: {
  entry: DocumentCanvasGroupEntry;
  selected?: boolean;
  onOpen: () => void;
}) {
  return (
    <div className={`group/block relative ${WORKSPACE_DOCUMENT_TILE_WIDTH}`.trim()}>
      <button
        type="button"
        onClick={onOpen}
        className="grid w-full gap-3 p-1 text-left"
      >
        <div className="grid content-center">
          <DocumentGroupPreview items={entry.items} />
        </div>

        <div className="grid gap-1 px-1 pb-1">
          <div
            className="line-clamp-2 min-w-0 text-[13px] font-semibold leading-[1.3] tracking-[-0.016em]"
            style={{ color: DOCUMENT_SURFACE.ink }}
          >
            {entry.label}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate text-[11.5px]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
                {entry.count} items
              </div>
            </div>
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#8B887D]" aria-hidden="true">
              <MoreHorizontal size={13} />
            </span>
          </div>
        </div>
      </button>
      {selected ? (
        <span className="pointer-events-none absolute inset-x-0 top-0 aspect-square rounded-[24px] ring-1 ring-[#1B1B18]/10 ring-offset-3 ring-offset-[#FBFBFA]" />
      ) : null}
    </div>
  );
}
