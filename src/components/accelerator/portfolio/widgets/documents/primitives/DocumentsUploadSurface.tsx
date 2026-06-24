"use client";

import { Upload } from "lucide-react";
import { InlineDots } from "@/components/accelerator/loading";
import { DOCUMENT_SURFACE } from "../surface";

function uploadMessage(canLocalTestUploads: boolean) {
  return canLocalTestUploads
    ? "Drop a PDF here, or click to preview it locally"
    : "Drop files here, or add them from your computer";
}

function uploadHint(canLocalTestUploads: boolean) {
  return canLocalTestUploads
    ? "Local only. Refresh resets test uploads."
    : "PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, and CSV are supported.";
}

export function DocumentsUploadSurface({
  variant,
  canLocalTestUploads,
  saving,
  statusMessage,
  onClick = null,
}: {
  variant: "empty" | "overlay";
  canLocalTestUploads: boolean;
  saving: boolean;
  statusMessage: string | null;
  onClick?: (() => void) | null;
}) {
  const content = (
    <div className="grid justify-items-center gap-3 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full" style={{ background: DOCUMENT_SURFACE.surface, color: DOCUMENT_SURFACE.ink2 }}>
        {saving ? <InlineDots /> : <Upload size={18} />}
      </span>
      <div className="text-[13px] text-[#46443E]">
        {saving ? <InlineDots label="Uploading files" className="justify-center" /> : uploadMessage(canLocalTestUploads)}
      </div>
      <div className="text-[12px]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
        {statusMessage ?? uploadHint(canLocalTestUploads)}
      </div>
    </div>
  );

  if (variant === "overlay") {
    return (
      <div
        className="pointer-events-none absolute inset-0 z-[2] grid place-items-center rounded-[24px] border border-dashed bg-[rgba(251,251,250,0.96)] p-6 backdrop-blur-[2px]"
        style={{ borderColor: DOCUMENT_SURFACE.line3 }}
      >
        <div className="w-full max-w-[420px] rounded-[22px] border bg-white/92 px-6 py-8 shadow-[0_18px_48px_rgba(27,27,24,0.10)]" style={{ borderColor: DOCUMENT_SURFACE.line }}>
          {content}
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick ?? undefined}
      disabled={saving}
      className="w-full rounded-[24px] border border-dashed px-6 py-12 text-center transition hover:bg-[#F8F7F3] disabled:cursor-not-allowed disabled:opacity-60"
      style={{ borderColor: DOCUMENT_SURFACE.line2, background: "rgba(255,255,255,0.72)" }}
    >
      {content}
    </button>
  );
}
