import type { ReactNode } from "react";
import type { VentureSummaryRenderEntry } from "@/lib/accelerator/portfolio";
import { WidgetChrome } from "../../WidgetChrome";

export function VentureSummaryDefault({
  widget,
  actions,
}: {
  widget: VentureSummaryRenderEntry;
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
          <div
            key={row.label}
            className="rounded-[16px] border border-[#E1E4EA] bg-white px-4 py-3.5"
          >
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8B9099]">
              {row.label}
            </div>
            <div
              className="mt-2 text-[15px] font-medium leading-[1.35] tracking-[-0.015em] text-[#111318]"
              style={{
                display: "-webkit-box",
                WebkitBoxOrient: "vertical",
                WebkitLineClamp: 2,
                overflow: "hidden",
              }}
            >
              {row.value}
            </div>
          </div>
        ))}
      </div>
    </WidgetChrome>
  );
}
