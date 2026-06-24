"use client";

import type { ReactNode } from "react";
import { useAcceleratorPortalSkin } from "@/components/accelerator/shell/accelerator-portal-skin";
import type { MetricStripRenderEntry } from "@/lib/accelerator/portfolio";
import { WidgetChrome } from "../../WidgetChrome";
import { CompletenessFooter } from "../shared";

export function MetricStripDefault({
  widget,
  actions,
}: {
  widget: MetricStripRenderEntry;
  actions?: ReactNode;
}) {
  const metrics = widget.defaultState.metrics;
  const { theme } = useAcceleratorPortalSkin();
  const gridClass = metrics.length >= 4
    ? "grid-cols-2 lg:grid-cols-4"
    : metrics.length === 3
      ? "grid-cols-2 lg:grid-cols-3"
      : metrics.length === 2
        ? "grid-cols-2"
        : "grid-cols-1";

  return (
    <WidgetChrome
      eyebrow={widget.defaultState.eyebrow}
      title={widget.defaultState.title}
      surface="default"
      actions={actions}
      footer={<CompletenessFooter quality={widget.defaultState.quality} />}
    >
      <div
        className={`grid gap-2 md:gap-0 ${gridClass} md:border-t md:border-l`}
        style={{
          borderColor: theme.border.subtle,
        }}
      >
        {metrics.map((item) => (
          <div
            key={item.label}
            className="min-h-[72px] rounded-[14px] p-3.5 md:min-h-[84px] md:rounded-none md:border-b md:border-r md:border-l-0 md:border-t-0"
            style={{
              border: `1px solid ${theme.border.subtle}`,
              background: theme.palette.surface,
            }}
          >
            <div className="text-[11px] font-medium uppercase tracking-[0.16em]" style={{ color: theme.palette.textSoft }}>
              {item.label}
            </div>
            <div
              className="mt-2 text-[17px] font-semibold leading-tight tracking-[-0.03em] md:text-[22px]"
              style={{ color: theme.palette.text }}
            >
              {item.value || "Not set"}
            </div>
          </div>
        ))}
      </div>
    </WidgetChrome>
  );
}
