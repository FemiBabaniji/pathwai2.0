"use client";

import { ExternalLink, X } from "lucide-react";
import type { DocumentsExplorerItem } from "@/lib/accelerator/portfolio/render-model";
import { buildDocumentBlockRecordFromExplorerItem } from "@/lib/accelerator/documents/document-block-model";
import { buildDisplayName } from "../document-utils";
import { DOCUMENT_SURFACE } from "../surface";

function MetadataPill({ label }: { label: string }) {
  return (
    <span
      className="inline-flex items-center rounded-full border px-2.5 py-1 text-[11px]"
      style={{ borderColor: DOCUMENT_SURFACE.line, color: DOCUMENT_SURFACE.ink3 }}
    >
      {label}
    </span>
  );
}

function SelectionNarrative({
  caption,
  ingestionLabel,
  ingestionSummary,
}: {
  caption: string | null;
  ingestionLabel: string;
  ingestionSummary: string;
}) {
  return (
    <div className="grid gap-2">
      <div className="text-[13px] leading-[1.65]" style={{ color: caption ? DOCUMENT_SURFACE.ink2 : DOCUMENT_SURFACE.ink3 }}>
        {caption || "No inline note yet. Select another document or open this one to inspect the full file."}
      </div>
      <div className="text-[11.5px] leading-[1.55]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
        <span className="font-medium" style={{ color: DOCUMENT_SURFACE.ink2 }}>
          {ingestionLabel}:
        </span>{" "}
        {ingestionSummary}
      </div>
    </div>
  );
}

function SelectionActions({
  item,
  href,
  linkTarget,
  downloadLinks,
  onDelete,
  deleting,
}: {
  item: DocumentsExplorerItem;
  href: string | null;
  linkTarget: "_blank" | "_self";
  downloadLinks: boolean;
  onDelete?: (() => void) | null;
  deleting?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {href ? (
        <a
          href={href}
          target={linkTarget}
          rel={linkTarget === "_blank" ? "noreferrer" : undefined}
          className="inline-flex items-center gap-2 rounded-full border bg-white px-3 py-1.5 text-[12px] font-medium transition hover:border-[rgba(27,27,24,0.18)]"
          style={{ borderColor: DOCUMENT_SURFACE.line2, color: DOCUMENT_SURFACE.ink2 }}
        >
          <ExternalLink size={13} />
          {item.kind === "link" ? "Open link" : "Open"}
        </a>
      ) : null}
      {href && downloadLinks ? (
        <a
          href={href}
          download={buildDisplayName(item)}
          className="inline-flex items-center rounded-full border bg-white px-3 py-1.5 text-[12px] font-medium transition hover:border-[rgba(27,27,24,0.18)]"
          style={{ borderColor: DOCUMENT_SURFACE.line2, color: DOCUMENT_SURFACE.ink2 }}
        >
          Download
        </a>
      ) : null}
      {onDelete ? (
        <button
          type="button"
          onClick={onDelete}
          disabled={deleting}
          className="inline-flex items-center rounded-full border bg-white px-3 py-1.5 text-[12px] font-medium transition hover:border-[rgba(180,35,24,0.22)] hover:text-[#B42318] disabled:cursor-not-allowed disabled:opacity-60"
          style={{ borderColor: DOCUMENT_SURFACE.line2, color: DOCUMENT_SURFACE.ink2 }}
        >
          {deleting ? "Removing..." : "Remove"}
        </button>
      ) : null}
    </div>
  );
}

export function DocumentSelectionDetails({
  item,
  linkTarget,
  downloadLinks,
  onDismiss,
  onDelete = null,
  deleting = false,
}: {
  item: DocumentsExplorerItem;
  linkTarget: "_blank" | "_self";
  downloadLinks: boolean;
  onDismiss: () => void;
  onDelete?: (() => void) | null;
  deleting?: boolean;
}) {
  const block = buildDocumentBlockRecordFromExplorerItem(item);

  return (
    <div
      className="rounded-[22px] border bg-white px-5 py-5 shadow-[0_12px_36px_rgba(27,27,24,0.08)]"
      style={{ borderColor: DOCUMENT_SURFACE.line }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-medium tracking-[-0.015em]" style={{ color: DOCUMENT_SURFACE.ink }}>
            {block.title}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {block.chips.map((entry) => (
              <MetadataPill key={entry} label={entry} />
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-[#F6F5F2]"
          style={{ color: DOCUMENT_SURFACE.ink3 }}
          aria-label={`Close details for ${item.label}`}
        >
          <X size={14} />
        </button>
      </div>

      <div className="mt-4 grid gap-2 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <SelectionNarrative
          caption={block.caption}
          ingestionLabel={block.ingestion.label}
          ingestionSummary={block.ingestion.summary}
        />
        <SelectionActions
          item={item}
          href={block.href}
          linkTarget={linkTarget}
          downloadLinks={downloadLinks}
          onDelete={onDelete}
          deleting={deleting}
        />
      </div>
    </div>
  );
}
