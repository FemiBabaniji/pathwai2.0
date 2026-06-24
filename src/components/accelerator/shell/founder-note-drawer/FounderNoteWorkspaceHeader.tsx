"use client";

import { CircleHelp, Dot, X } from "lucide-react";
import { useMemo, useState } from "react";
import { formatSavedLabel } from "./founder-note-drawer-utils";

export function FounderNoteWorkspaceHeader({
  founderName,
  onBack,
  savedAt,
  saving,
}: {
  founderName: string;
  onBack: () => void;
  savedAt: string | null;
  saving: boolean;
}) {
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const savedLabel = useMemo(
    () => (saving ? "Saving..." : formatSavedLabel(savedAt)),
    [savedAt, saving],
  );

  return (
    <div className="sticky top-0 z-[5] border-b border-[rgba(27,27,24,0.08)] bg-[#FBFBFA]/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#8F8B81] transition hover:bg-white hover:text-[#1B1B18]"
            aria-label="Close founder note workspace"
          >
            <X size={16} />
          </button>
          <div className="flex min-w-0 items-center gap-2 text-[14px] text-[#8F8B81]">
            <span className="truncate">Directory</span>
            <span>/</span>
            <span className="truncate font-medium text-[#1B1B18]">{founderName}</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-1.5 text-[13px] text-[#6F7E68]">
            <Dot size={18} className="-mx-1 text-[#2F8A57]" />
            <span>{savedLabel}</span>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShortcutsOpen((current) => !current)}
              className="inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1.5 text-[13px] text-[#8F8B81] transition hover:bg-white hover:text-[#1B1B18]"
            >
              <CircleHelp size={14} />
              <span>Shortcuts</span>
            </button>

            {shortcutsOpen ? (
              <div className="absolute right-0 top-[calc(100%+10px)] w-[230px] rounded-[16px] border border-[rgba(27,27,24,0.08)] bg-white p-4 shadow-[0_12px_40px_rgba(27,27,24,0.12)]">
                <div className="grid gap-3">
                  <div className="flex items-center justify-between gap-4 text-[12px] text-[#5F5547]">
                    <span>Save short field</span>
                    <span className="rounded-[6px] border border-[rgba(27,27,24,0.08)] px-2 py-1 text-[11px] text-[#8F8B81]">Enter</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 text-[12px] text-[#5F5547]">
                    <span>Save note</span>
                    <span className="rounded-[6px] border border-[rgba(27,27,24,0.08)] px-2 py-1 text-[11px] text-[#8F8B81]">Cmd/Ctrl + Enter</span>
                  </div>
                  <div className="flex items-center justify-between gap-4 text-[12px] text-[#5F5547]">
                    <span>Cancel edit</span>
                    <span className="rounded-[6px] border border-[rgba(27,27,24,0.08)] px-2 py-1 text-[11px] text-[#8F8B81]">Esc</span>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
