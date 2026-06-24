"use client";

import { ArrowLeft } from "lucide-react";
import { DOCUMENT_SURFACE } from "../surface";

export function DocumentsWorkspaceMasthead({
  backLabel = null,
  onBack = null,
}: {
  backLabel?: string | null;
  onBack?: (() => void) | null;
}) {
  return (
    <div className="relative min-w-0">
      <div className="relative">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="mb-2 inline-flex items-center gap-1.5 rounded-[6px] px-1.5 py-1 text-[12px] font-medium transition hover:bg-[var(--bg-soft)]"
            style={{ color: DOCUMENT_SURFACE.ink3 }}
          >
            <ArrowLeft size={13} strokeWidth={1.8} />
            <span>{backLabel ?? "Back"}</span>
          </button>
        ) : null}
        <h1 className="text-[22px] font-medium tracking-[0]" style={{ color: DOCUMENT_SURFACE.ink }}>
          Document Workspace
        </h1>
      </div>
    </div>
  );
}
