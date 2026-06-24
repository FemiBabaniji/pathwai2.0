"use client";

import { MoreHorizontal, Trash2 } from "lucide-react";
import type { DocumentsExplorerItem } from "@/lib/accelerator/portfolio/render-model";
import { buildDisplayName, readCompactMeta } from "../document-utils";
import { previewWrapperClass, type ExplorerLayout, DOCUMENT_SURFACE } from "../surface";
import { DocumentPreview } from "./DocumentPreview";

export function DocumentTile({
  item,
  layout,
  onOpen,
  selected = false,
  preventNavigationOnOpen = false,
  linkTarget = "_blank",
  downloadLinks = false,
  onDelete = null,
  deleting = false,
}: {
  item: DocumentsExplorerItem;
  layout: ExplorerLayout;
  onOpen: (item: DocumentsExplorerItem) => void;
  selected?: boolean;
  preventNavigationOnOpen?: boolean;
  linkTarget?: "_blank" | "_self";
  downloadLinks?: boolean;
  onDelete?: (() => void) | null;
  deleting?: boolean;
}) {
  const compactMeta = readCompactMeta(item);
  const workspaceMeta = item.description?.trim() || "";
  const workspaceFooter = item.contentOrigin === "upload"
    ? "Uploaded"
    : compactMeta !== "Supporting document"
      ? compactMeta
      : item.portalGroup
        ? item.portalGroup.replaceAll("_", " ")
        : "Document";

  if (layout === "workspace") {
    const workspaceBody = (
      <div className="grid gap-3 p-1 text-left">
        <div className="grid content-center">
          <DocumentPreview item={item} variant="workspaceCard" />
        </div>

        <div className="grid gap-1 px-1 pb-1">
          <div
            className="line-clamp-2 min-w-0 text-[13px] font-semibold leading-[1.3] tracking-[-0.016em]"
            style={{ color: DOCUMENT_SURFACE.ink }}
          >
            {item.label}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate text-[11.5px]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
                {workspaceFooter}
              </div>
              {workspaceMeta ? (
                <div className="truncate text-[10.5px]" style={{ color: DOCUMENT_SURFACE.ink4 }}>
                  {workspaceMeta}
                </div>
              ) : null}
            </div>
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#8B887D]" aria-hidden="true">
              <MoreHorizontal size={13} />
            </span>
          </div>
        </div>
      </div>
    );

    const className = `group/tile relative ${previewWrapperClass(item, layout)}`.trim();
    if (!item.href) {
      return (
        <div className={className}>
          {workspaceBody}
          {selected ? (
            <span className="pointer-events-none absolute inset-x-0 top-0 aspect-square rounded-[24px] ring-1 ring-[#1B1B18]/10 ring-offset-3 ring-offset-[#FBFBFA]" />
          ) : null}
        </div>
      );
    }

    return (
      <div className={className}>
        <a
          download={downloadLinks ? buildDisplayName(item) : undefined}
          href={item.href}
          target={linkTarget}
          rel={linkTarget === "_blank" ? "noreferrer" : undefined}
          className="block"
          onClick={(event) => {
            event.stopPropagation();
            if (preventNavigationOnOpen) {
              event.preventDefault();
            }
            onOpen(item);
          }}
        >
          {workspaceBody}
        </a>
        {selected ? (
          <span className="pointer-events-none absolute inset-x-0 top-0 aspect-square rounded-[24px] ring-1 ring-[#1B1B18]/10 ring-offset-3 ring-offset-[#FBFBFA]" />
        ) : null}
        {onDelete ? (
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onDelete();
            }}
            disabled={deleting}
            className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full border bg-white/96 text-[#46443E] opacity-0 shadow-[0_8px_20px_rgba(27,27,24,0.08)] transition hover:border-[rgba(27,27,24,0.18)] hover:text-[#B42318] group-focus-within/tile:opacity-100 group-hover/tile:opacity-100 disabled:cursor-not-allowed disabled:opacity-55"
            style={{ borderColor: DOCUMENT_SURFACE.line2, backdropFilter: "blur(6px)" }}
            aria-label={deleting ? `Removing ${item.label}` : `Delete ${item.label}`}
          >
            <Trash2 size={14} />
          </button>
        ) : null}
      </div>
    );
  }

  const body = (
    <div className="text-left">
      <div className="relative mb-3 transition duration-150 group-hover/tile:-translate-y-0.5 group-hover/tile:[filter:drop-shadow(0_8px_24px_rgba(27,27,24,0.10))]">
        <DocumentPreview item={item} />
        {selected ? (
          <span className="pointer-events-none absolute inset-0 rounded-[18px] ring-1 ring-[#1B1B18]/12 ring-offset-4 ring-offset-[#FBFBFA]" />
        ) : null}
      </div>
      <div className="grid gap-1 px-1">
        <div className="line-clamp-2 text-[13px] font-medium tracking-[-0.01em]" style={{ color: DOCUMENT_SURFACE.ink }}>
          {item.label}
        </div>
        {compactMeta !== "Supporting document" ? (
          <div className="inline-flex items-center gap-2 text-[10.5px]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
            <span className="inline-flex h-1 w-1 rounded-full" style={{ background: item.previewKind === "deck" ? DOCUMENT_SURFACE.magic : DOCUMENT_SURFACE.ok }} />
            <span>{compactMeta}</span>
          </div>
        ) : null}
      </div>
    </div>
  );

  const className = `group/tile relative ${previewWrapperClass(item, layout)}`.trim();
  if (!item.href) {
    return <div className={className}>{body}</div>;
  }

  return (
    <div className={className}>
      <a
        download={downloadLinks ? buildDisplayName(item) : undefined}
        href={item.href}
        target={linkTarget}
        rel={linkTarget === "_blank" ? "noreferrer" : undefined}
        className="block"
        onClick={(event) => {
          event.stopPropagation();
          if (preventNavigationOnOpen) {
            event.preventDefault();
          }
          onOpen(item);
        }}
      >
        {body}
      </a>
      {onDelete ? (
        <button
          type="button"
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onDelete();
          }}
          disabled={deleting}
          className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full border bg-white/96 text-[#46443E] opacity-0 shadow-[0_8px_20px_rgba(27,27,24,0.08)] transition hover:border-[rgba(27,27,24,0.18)] hover:text-[#B42318] group-focus-within/tile:opacity-100 group-hover/tile:opacity-100 disabled:cursor-not-allowed disabled:opacity-55"
          style={{ borderColor: DOCUMENT_SURFACE.line2, backdropFilter: "blur(6px)" }}
          aria-label={deleting ? `Removing ${item.label}` : `Delete ${item.label}`}
        >
          <Trash2 size={14} />
        </button>
      ) : null}
    </div>
  );
}
