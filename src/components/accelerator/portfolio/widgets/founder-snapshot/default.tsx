import type { ReactNode } from "react";
import type { FounderSnapshotRenderEntry } from "@/lib/accelerator/portfolio";
import { WidgetChrome } from "../../WidgetChrome";
import { WidgetFactCard } from "../shared";

export function FounderSnapshotDefault({
  widget,
  actions,
}: {
  widget: FounderSnapshotRenderEntry;
  actions?: ReactNode;
}) {
  return (
    <WidgetChrome
      eyebrow={widget.defaultState.eyebrow}
      title={widget.defaultState.title}
      summary={widget.defaultState.summary}
      surface="default"
      actions={actions}
    >
      <div className="grid gap-3">
        {widget.defaultState.previewRows.map((row) => (
          <WidgetFactCard
            key={row.label}
            label={row.label}
            value={row.value}
            valueLines={3}
            minHeight={82}
          />
        ))}
      </div>
    </WidgetChrome>
  );
}
