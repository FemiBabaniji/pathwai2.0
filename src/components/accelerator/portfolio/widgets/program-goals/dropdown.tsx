import type { ReactNode } from "react";
import type { ProgramGoalsRenderEntry } from "@/lib/accelerator/portfolio";
import { WidgetChrome } from "../../WidgetChrome";
import { DetailRows } from "../shared";

export function ProgramGoalsDropdown({
  widget,
  actions,
}: {
  widget: ProgramGoalsRenderEntry;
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
      <DetailRows rows={widget.dropdownState.detailRows} />
    </WidgetChrome>
  );
}
