"use client";

import type { ReactNode } from "react";
import type { DocumentsRenderEntry } from "@/lib/accelerator/portfolio/render-model";
import type { PortalControllerContext } from "@/lib/controller/types";
import { DocumentsInlineSummaryCard } from "./shared";

export function DocumentsDefault({
  widget,
  actions,
  className,
  controllerContext,
  onOpen = null,
  actionLabel = "Open documents",
  emptyMessage = "No documents shared yet.",
  ariaLabel = "Open documents",
}: {
  widget: DocumentsRenderEntry;
  actions?: ReactNode;
  className?: string;
  controllerContext?: PortalControllerContext | null;
  onOpen?: (() => void) | null;
  actionLabel?: string | null;
  emptyMessage?: string;
  ariaLabel?: string;
}) {
  void controllerContext;

  return (
    <DocumentsInlineSummaryCard
      items={widget.defaultState.items}
      actions={actions}
      className={className}
      actionLabel={actionLabel}
      emptyMessage={emptyMessage}
      onClick={onOpen}
      ariaLabel={ariaLabel}
    />
  );
}
