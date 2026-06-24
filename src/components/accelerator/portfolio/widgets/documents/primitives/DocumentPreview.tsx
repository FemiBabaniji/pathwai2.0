"use client";

import { FileText, FolderOpen } from "lucide-react";
import type { DocumentsExplorerItem } from "@/lib/accelerator/portfolio/render-model";
import { isDocumentLikeHref } from "../document-utils";
import { DOCUMENT_SURFACE } from "../surface";

function WorkspaceCardFallback({ item }: { item: DocumentsExplorerItem }) {
  if (item.previewKind === "link") {
    return (
      <div
        className="grid h-full w-full place-items-center"
        style={{ background: "linear-gradient(180deg, #F7F5EF 0%, #EEE9DE 100%)", color: DOCUMENT_SURFACE.ink2 }}
      >
        <div className="grid place-items-center gap-3">
          <div className="grid h-14 w-14 place-items-center rounded-[18px] bg-white/80 shadow-[0_6px_18px_rgba(27,27,24,0.08)]">
            {isDocumentLikeHref(item.href) ? <FileText size={24} /> : <FolderOpen size={24} />}
          </div>
          <div className="text-[10.5px] font-medium uppercase tracking-[0.12em]">{item.typeLabel}</div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{ background: item.previewKind === "deck" ? "linear-gradient(180deg, #FFF6EE 0%, #F3E9DD 100%)" : "linear-gradient(180deg, #F8F7F3 0%, #EEEBE2 100%)" }}
    >
      <div className="absolute inset-x-[10%] top-[10%] bottom-[10%] rounded-[10px] bg-white shadow-[0_12px_32px_rgba(27,27,24,0.10)]" />
      <div className="absolute left-[16%] right-[16%] top-[22%] h-[6px] rounded-full" style={{ background: DOCUMENT_SURFACE.ink4, opacity: 0.65 }} />
      <div className="absolute left-[16%] right-[14%] top-[31%] h-[4px] rounded-full" style={{ background: DOCUMENT_SURFACE.ink4, opacity: 0.35 }} />
      <div className="absolute left-[16%] right-[26%] top-[38%] h-[4px] rounded-full" style={{ background: DOCUMENT_SURFACE.ink4, opacity: 0.35 }} />
      {item.previewKind === "deck" ? (
        <div className="absolute inset-x-[16%] bottom-[16%] rounded-[16px] bg-[#1B1B18] px-3 py-3 text-white shadow-[0_12px_24px_rgba(27,27,24,0.18)]">
          <div className="text-[9px] font-semibold uppercase tracking-[0.12em] text-white/68">{item.typeLabel}</div>
          <div className="mt-1 line-clamp-2 text-[12px] font-medium leading-[1.35]">{item.label}</div>
        </div>
      ) : null}
    </div>
  );
}

export function DocumentPreview({
  item,
  variant = "default",
}: {
  item: DocumentsExplorerItem;
  variant?: "default" | "workspaceCard";
}) {
  if (variant === "workspaceCard") {
    return (
      <div
        className="w-full overflow-hidden rounded-[22px]"
        style={{ aspectRatio: "1 / 1" }}
      >
        {item.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.thumbnailUrl} alt={item.label} className="h-full w-full object-cover" />
        ) : (
          <WorkspaceCardFallback item={item} />
        )}
      </div>
    );
  }

  if (item.thumbnailUrl) {
    return (
      <div
        className="w-full overflow-hidden rounded-[18px] border bg-white shadow-[0_1px_2px_rgba(27,27,24,0.04),0_8px_20px_rgba(27,27,24,0.06)]"
        style={{ aspectRatio: item.previewKind === "deck" ? "16 / 10" : "4 / 5", borderColor: DOCUMENT_SURFACE.line2 }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.thumbnailUrl} alt={item.label} className="h-full w-full bg-white object-contain" />
      </div>
    );
  }

  if (item.previewKind === "deck") {
    return (
      <div
        className="relative w-full overflow-hidden rounded-[18px] border shadow-[0_1px_2px_rgba(27,27,24,0.04),0_12px_32px_rgba(27,27,24,0.08)]"
        style={{
          aspectRatio: "16 / 10",
          background: "linear-gradient(180deg, #FFFEFC 0%, #F2F0EA 100%)",
          borderColor: DOCUMENT_SURFACE.line2,
        }}
      >
        <div className="absolute inset-x-0 top-0 h-[30%]" style={{ background: "linear-gradient(135deg, #1B1B18 0%, #5C5A52 100%)" }} />
        <div className="relative flex h-full flex-col justify-between p-4">
          <div className="max-w-[78%] rounded-[12px] border px-3 py-2.5 shadow-[0_10px_22px_rgba(27,27,24,0.10)]" style={{ background: "rgba(255,255,255,0.94)", borderColor: "rgba(255,255,255,0.56)" }}>
            <div className="text-[9px] font-semibold uppercase tracking-[0.12em]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
              {item.typeLabel}
            </div>
            <div className="mt-1 line-clamp-2 text-[13px] font-medium leading-[1.3] tracking-[-0.01em]" style={{ color: DOCUMENT_SURFACE.ink }}>
              {item.label}
            </div>
          </div>

          <div className="rounded-[12px] bg-white/78 px-3 py-3 backdrop-blur-[2px]">
            <div className="mb-2 h-[7px] w-[58%] rounded-full" style={{ background: "rgba(27,27,24,0.14)" }} />
            <div className="grid gap-1.5">
              <div className="h-[5px] w-full rounded-full" style={{ background: "rgba(27,27,24,0.08)" }} />
              <div className="h-[5px] w-[82%] rounded-full" style={{ background: "rgba(27,27,24,0.08)" }} />
              <div className="h-[5px] w-[94%] rounded-full" style={{ background: "rgba(27,27,24,0.08)" }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (item.previewKind === "link") {
    return (
      <div
        className="grid w-full place-items-center rounded-[18px] shadow-[0_1px_2px_rgba(27,27,24,0.03)]"
        style={{
          aspectRatio: "4 / 3",
          background: DOCUMENT_SURFACE.surfaceAlt,
          border: `0.5px solid ${DOCUMENT_SURFACE.line}`,
          color: DOCUMENT_SURFACE.ink3,
        }}
      >
        <div className="grid place-items-center gap-3">
          <div
            className="grid h-14 w-14 place-items-center rounded-[16px]"
            style={{ background: DOCUMENT_SURFACE.surface, border: `0.5px solid ${DOCUMENT_SURFACE.line2}`, boxShadow: "0 1px 2px rgba(27,27,24,0.04)" }}
          >
            {isDocumentLikeHref(item.href) ? <FileText size={24} /> : <FolderOpen size={24} />}
          </div>
          <div className="text-[10.5px] font-medium uppercase tracking-[0.12em]">{item.typeLabel}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid w-full place-items-center" style={{ aspectRatio: "4 / 5" }}>
      <div
        className="flex h-[88%] w-[80%] flex-col gap-[5%] bg-white px-[14%] py-[14%] shadow-[0_1px_2px_rgba(27,27,24,0.04),0_6px_18px_rgba(27,27,24,0.06)]"
        style={{ border: `0.5px solid ${DOCUMENT_SURFACE.line2}`, borderRadius: 1 }}
      >
        <div className="mb-[5%] h-[7%] w-[60%] rounded-[1px]" style={{ background: DOCUMENT_SURFACE.ink4, opacity: 0.6 }} />
        <div className="h-[4%] w-full rounded-[1px]" style={{ background: DOCUMENT_SURFACE.ink4, opacity: 0.35 }} />
        <div className="h-[4%] w-[50%] rounded-[1px]" style={{ background: DOCUMENT_SURFACE.ink4, opacity: 0.35 }} />
        <div className="h-[4%] w-[80%] rounded-[1px]" style={{ background: DOCUMENT_SURFACE.ink4, opacity: 0.35 }} />
        <div className="h-[4%] w-full rounded-[1px]" style={{ background: DOCUMENT_SURFACE.ink4, opacity: 0.35 }} />
        <div className="h-[4%] w-[50%] rounded-[1px]" style={{ background: DOCUMENT_SURFACE.ink4, opacity: 0.35 }} />
      </div>
    </div>
  );
}
