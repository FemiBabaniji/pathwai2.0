import type { ReactNode } from "react";
import type { FounderSnapshotRenderEntry } from "@/lib/accelerator/portfolio";
import { WidgetChrome } from "../../WidgetChrome";
import { DetailSections } from "../shared";

export function FounderSnapshotDrilldown({
  widget,
  actions,
}: {
  widget: FounderSnapshotRenderEntry;
  actions?: ReactNode;
}) {
  return (
    <WidgetChrome
      eyebrow={widget.drilldownState.eyebrow}
      title={widget.drilldownState.title}
      summary={widget.drilldownState.summary}
      surface="drilldown"
      actions={actions}
    >
      <DetailSections
        sections={widget.drilldownState.sections}
        editingNotes={widget.drilldownState.editingNotes}
        provenanceNotes={widget.drilldownState.provenanceNotes}
        gapSignals={widget.drilldownState.quality.gapSignals}
      />
    </WidgetChrome>
  );
}
