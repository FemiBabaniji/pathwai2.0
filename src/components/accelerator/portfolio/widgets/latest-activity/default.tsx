"use client";

import type { ReactNode } from "react";
import { useAcceleratorPortalSkin } from "@/components/accelerator/shell/accelerator-portal-skin";
import type { LatestActivityRenderEntry } from "@/lib/accelerator/portfolio";
import { WidgetChrome } from "../../WidgetChrome";
import { WidgetFactCard } from "../shared";

export function LatestActivityDefault({
  widget,
  actions,
}: {
  widget: LatestActivityRenderEntry;
  actions?: ReactNode;
}) {
  const { theme } = useAcceleratorPortalSkin();

  return (
    <WidgetChrome
      eyebrow={widget.defaultState.eyebrow}
      title={widget.defaultState.title}
      summary={widget.defaultState.summary}
      surface="default"
      actions={actions}
    >
      {widget.defaultState.items.length > 0 ? (
        <div className="grid gap-3">
          {widget.defaultState.items.map((item, index) => (
            <WidgetFactCard
              key={`${item.summary}-${index}`}
              label={`Update ${index + 1}`}
              value={item.summary}
              valueLines={3}
              minHeight={96}
            />
          ))}
        </div>
      ) : (
        <WidgetFactCard
          label="Activity"
          value="No founder edits or activity updates have been published yet."
          valueLines={3}
          minHeight={96}
        />
      )}
    </WidgetChrome>
  );
}
