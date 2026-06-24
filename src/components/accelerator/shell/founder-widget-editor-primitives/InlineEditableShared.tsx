"use client";

import { useEffect, type ReactNode } from "react";
import { InlineDots } from "@/components/accelerator/loading";

export function useUnsavedNavigationGuard(enabled: boolean) {
  useEffect(() => {
    if (!enabled || typeof window === "undefined") {
      return undefined;
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    const handleDocumentClick = (event: MouseEvent) => {
      const target = event.target instanceof HTMLElement ? event.target : null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) {
        return;
      }

      if (anchor.target === "_blank" || anchor.hasAttribute("download")) {
        return;
      }

      const shouldLeave = window.confirm("You have unsaved changes. Leave without saving?");
      if (!shouldLeave) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("click", handleDocumentClick, true);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("click", handleDocumentClick, true);
    };
  }, [enabled]);
}

function InlineEditorActionButton({
  children,
  className = "",
  onClick,
  tone = "default",
  type = "button",
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  tone?: "default" | "primary" | "ink";
  type?: "button" | "submit";
}) {
  const toneClassName = tone === "primary"
    ? "rounded-full bg-[#173f8a] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#12306b]"
    : tone === "ink"
      ? "rounded-full bg-[#1B1B18] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#11110f]"
      : "rounded-full border border-[#d6c8b7] px-3 py-1.5 text-[11px] font-semibold text-[#5f5547] transition hover:border-[#6b4d3a] hover:text-[#6b4d3a]";

  return (
    <button
      type={type}
      className={`${toneClassName} ${className}`.trim()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function InlineEditableActions({
  dirty,
  editing,
  onCancel,
  onSave,
  saving,
  className = "",
  cancelButtonClassName = "",
  dirtyLabel = "Unsaved changes",
  idleLabel = "Press Esc to cancel",
  saveButtonClassName = "",
  saveTone = "primary",
}: {
  dirty: boolean;
  editing: boolean;
  onCancel: () => void;
  onSave: () => void;
  saving: boolean;
  className?: string;
  cancelButtonClassName?: string;
  dirtyLabel?: string;
  idleLabel?: string;
  saveButtonClassName?: string;
  saveTone?: "primary" | "ink";
}) {
  if (!editing) {
    return null;
  }

  return (
    <div className={`mt-2 flex flex-wrap items-center gap-2 ${className}`}>
      <InlineEditorActionButton tone={saveTone} className={saveButtonClassName} onClick={onSave}>
        {saving ? <InlineDots label="Saving" /> : "Save"}
      </InlineEditorActionButton>
      <InlineEditorActionButton className={cancelButtonClassName} onClick={onCancel}>
        Cancel
      </InlineEditorActionButton>
      <span className="text-[11px] text-[#5e6571]">
        {dirty ? dirtyLabel : idleLabel}
      </span>
    </div>
  );
}
