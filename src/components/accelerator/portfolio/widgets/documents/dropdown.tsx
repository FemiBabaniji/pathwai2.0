"use client";

import type { ReactNode } from "react";
import type { DocumentsRenderEntry } from "@/lib/accelerator/portfolio/render-model";
import { WidgetChrome } from "../../WidgetChrome";
import { DocumentsGroupedOverview } from "./shared";

export function DocumentsDropdown({
  widget,
  actions,
}: {
  widget: DocumentsRenderEntry;
  actions?: ReactNode;
}) {
  return (
    <WidgetChrome
      eyebrow={widget.dropdownState.eyebrow}
      title={widget.dropdownState.title}
      summary={widget.dropdownState.prompt}
      surface="dropdown"
      actions={actions}
    >
      <DocumentsGroupedOverview explorer={widget.dropdownState.explorer} />
    </WidgetChrome>
  );
}
