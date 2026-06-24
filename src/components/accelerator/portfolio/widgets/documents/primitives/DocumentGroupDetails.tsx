"use client";

import { ExternalLink, FolderOpen } from "lucide-react";
import type { DocumentCanvasGroupEntry } from "@/lib/accelerator/documents/document-group-blocks";
import { DOCUMENT_SURFACE } from "../surface";

function GroupDetailThumb({ entry }: { entry: DocumentCanvasGroupEntry["items"][number] }) {
  if (entry.thumbnailUrl) {
    return (
      <div className="h-14 w-14 overflow-hidden rounded-[16px] border" style={{ borderColor: DOCUMENT_SURFACE.line2 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={entry.thumbnailUrl} alt={entry.label} className="h-full w-full object-cover" />
      </div>
    );
  }

  return (
    <div
      className="grid h-14 w-14 place-items-center rounded-[16px] border"
      style={{ borderColor: DOCUMENT_SURFACE.line2, background: DOCUMENT_SURFACE.surfaceAlt, color: DOCUMENT_SURFACE.ink3 }}
    >
      <FolderOpen size={18} />
    </div>
  );
}

export function DocumentGroupDetails({
  entry,
  linkTarget,
  onDissolve,
}: {
  entry: DocumentCanvasGroupEntry;
  linkTarget: "_blank" | "_self";
  onDissolve: () => void;
}) {
  return (
    <div
      className="grid gap-4 rounded-[24px] border bg-white px-5 py-5 shadow-[0_12px_36px_rgba(27,27,24,0.08)]"
      style={{ borderColor: DOCUMENT_SURFACE.line }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid gap-1">
          <div className="text-[15px] font-medium tracking-[-0.015em]" style={{ color: DOCUMENT_SURFACE.ink }}>
            {entry.label}
          </div>
          <div className="text-[12px] leading-[1.6]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
            Drag another document onto this block to add it here.
          </div>
        </div>
        <button
          type="button"
          onClick={onDissolve}
          className="rounded-full border bg-white px-3 py-1.5 text-[12px] font-medium transition hover:border-[rgba(27,27,24,0.18)]"
          style={{ borderColor: DOCUMENT_SURFACE.line2, color: DOCUMENT_SURFACE.ink2 }}
        >
          Dissolve group
        </button>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {entry.items.map((item) => (
          <div
            key={item.id}
            className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 rounded-[18px] border px-3 py-3"
            style={{ borderColor: DOCUMENT_SURFACE.line, background: DOCUMENT_SURFACE.surface }}
          >
            <GroupDetailThumb entry={item} />
            <div className="min-w-0">
              <div className="line-clamp-2 text-[13px] font-medium" style={{ color: DOCUMENT_SURFACE.ink }}>
                {item.label}
              </div>
              <div className="mt-1 text-[11.5px]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
                {item.description?.trim() || item.typeLabel}
              </div>
            </div>
            {item.href ? (
              <a
                href={item.href}
                target={linkTarget}
                rel={linkTarget === "_blank" ? "noreferrer" : undefined}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border bg-white transition hover:border-[rgba(27,27,24,0.18)]"
                style={{ borderColor: DOCUMENT_SURFACE.line2, color: DOCUMENT_SURFACE.ink2 }}
              >
                <ExternalLink size={14} />
              </a>
            ) : (
              <span />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
