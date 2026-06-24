"use client";

import { MoreHorizontal } from "lucide-react";
import {
  AcceleratorWorkspaceMenuAction,
  AcceleratorWorkspaceMenuSurface,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";

export function CampaignLibraryRowMenu({
  menuOpen,
  onEdit,
  onMenuToggle,
  onToggleActive,
  presetIsActive,
  templateUpdating,
}: {
  menuOpen: boolean;
  onEdit: () => void;
  onMenuToggle: () => void;
  onToggleActive: (enabled: boolean) => void;
  presetIsActive: boolean;
  templateUpdating: boolean;
}) {
  return (
    <div className="relative flex items-center justify-end gap-2">
      <button
        type="button"
        aria-label="Campaign row menu"
        onClick={(event) => {
          event.stopPropagation();
          onMenuToggle();
        }}
        className="grid h-[28px] w-[28px] place-items-center rounded-[8px]"
        style={{ color: "var(--color-bfn-ink-3)" }}
      >
        <MoreHorizontal size={14} strokeWidth={1.8} />
      </button>
      {menuOpen ? (
        <AcceleratorWorkspaceMenuSurface>
          <AcceleratorWorkspaceMenuAction
            onClick={() => {
              onEdit();
              onMenuToggle();
            }}
          >
            Edit
          </AcceleratorWorkspaceMenuAction>
          <AcceleratorWorkspaceMenuAction
            disabled={templateUpdating}
            onClick={() => {
              onToggleActive(!presetIsActive);
              onMenuToggle();
            }}
          >
            {templateUpdating ? "Saving..." : presetIsActive ? "Set inactive" : "Set active"}
          </AcceleratorWorkspaceMenuAction>
        </AcceleratorWorkspaceMenuSurface>
      ) : null}
    </div>
  );
}
