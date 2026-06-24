"use client";

import type { ReactNode } from "react";
import { Activity } from "lucide-react";
import { AcceleratorWorkspaceTableIconButton } from "@/components/dashboard/accelerator/ui/AcceleratorWorkspaceTableToolbar";

export function ResultsWorkspaceHeader({
  operatorSurfaceLabel,
  operatorSurfaceTitle,
  railCollapsed,
  requestUpdateControl,
  onRailToggle,
}: {
  operatorSurfaceLabel: string;
  operatorSurfaceTitle: string;
  railCollapsed: boolean;
  requestUpdateControl: ReactNode;
  onRailToggle: () => void;
}) {
  return (
    <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(27,27,24,0.06)] bg-[#FBFBFA]/95 px-6 py-3 backdrop-blur">
      <div className="flex min-w-0 items-center gap-[9px] text-[13px] text-[#87857C]">
        <span className="truncate text-[#46443E]">{operatorSurfaceLabel}</span>
        <span className="text-[#B6B3A8]">/</span>
        <span className="truncate font-medium text-[#1B1B18]">{operatorSurfaceTitle}</span>
      </div>

      <div className="flex flex-wrap items-center gap-[7px]">
        {requestUpdateControl}
        <AcceleratorWorkspaceTableIconButton
          active={!railCollapsed}
          onClick={onRailToggle}
          title={railCollapsed ? "Show activity rail" : "Hide activity rail"}
        >
          <Activity className="h-3.5 w-3.5" strokeWidth={1.8} />
        </AcceleratorWorkspaceTableIconButton>
      </div>
    </div>
  );
}
