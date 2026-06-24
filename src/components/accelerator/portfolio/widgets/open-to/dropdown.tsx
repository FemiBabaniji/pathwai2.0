import type { ReactNode } from "react";
import type { OpenToRenderEntry } from "@/lib/accelerator/portfolio";
import { WidgetChrome } from "../../WidgetChrome";

export function OpenToDropdown({
  widget,
  actions,
}: {
  widget: OpenToRenderEntry;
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
      <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {widget.dropdownState.detailRows.map((row) => (
          <div key={row.label} className="rounded-[16px] bg-white/84 px-3.5 py-2.5">
            <div className="text-[11px] font-black uppercase tracking-[0.12em] text-[#5f6772]">
              {row.label}
            </div>
            <div className="mt-1 text-[13px] leading-5 text-[#353c46]">
              {row.value}
            </div>
            {row.sourceLabel ? (
              <div className="mt-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6b7280]">
                {row.sourceLabel}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </WidgetChrome>
  );
}
