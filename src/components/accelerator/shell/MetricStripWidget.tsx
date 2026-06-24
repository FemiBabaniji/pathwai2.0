"use client";

import {
  REVENUE_STATUS_OPTIONS,
  STARTUP_STAGE_OPTIONS,
} from "@/lib/accelerator/intake/mapping";
import type { BfnMetricItem } from "./bfn-view-model";
import { useFounderPortalEditing } from "./FounderPortalEditingContext";
import {
  InlineEditableSelect,
} from "./FounderWidgetEditorPrimitives";

export function MetricStripWidget({
  metrics,
  headingFont,
}: {
  metrics: BfnMetricItem[];
  headingFont?: string;
}) {
  const founderEditing = useFounderPortalEditing();
  const profile = founderEditing.profile;
  const stageValue = profile?.startupStage
    || metrics.find((item) => item.label.toLowerCase() === "stage")?.value
    || "";
  const revenueValue = profile?.revenueStatus
    || metrics.find((item) => item.label.toLowerCase() === "revenue")?.value
    || "";
  const resolvedMetrics = [...metrics];

  if (founderEditing.canEdit && !resolvedMetrics.some((item) => item.label.toLowerCase() === "revenue")) {
    resolvedMetrics.unshift({ label: "Revenue", value: revenueValue });
  }

  if (founderEditing.canEdit && !resolvedMetrics.some((item) => item.label.toLowerCase() === "stage")) {
    resolvedMetrics.push({ label: "Stage", value: stageValue });
  }

  if (resolvedMetrics.length === 0 && !founderEditing.canEdit) return null;
  const gridClass = resolvedMetrics.length >= 4
    ? "sm:grid-cols-4"
    : resolvedMetrics.length === 3
      ? "sm:grid-cols-3"
      : resolvedMetrics.length === 2
        ? "sm:grid-cols-2"
        : "sm:grid-cols-1";

  return (
    <section className="overflow-hidden rounded-[28px] bg-[#f4f4f4]">
      <div className={`grid grid-cols-2 divide-x divide-y divide-[#dddfd8] sm:divide-y-0 ${gridClass}`}>
        {resolvedMetrics.map((item) => {
          const normalizedLabel = item.label.toLowerCase();

          return (
            <div key={item.label} className="min-h-[74px] px-4 py-3.5 sm:min-h-[80px] sm:px-5">
              <div className="text-[11px] font-black uppercase tracking-[0.18em] text-[#646b74]">
                {item.label}
              </div>
              <div
                className="mt-1 text-[18px] font-semibold leading-tight tracking-[-0.04em] text-[#171b22] sm:text-[20px]"
                style={{ fontFamily: headingFont }}
              >
                {normalizedLabel === "stage" ? (
                  <InlineEditableSelect
                    canEdit={founderEditing.canEdit}
                    options={STARTUP_STAGE_OPTIONS}
                    placeholder="Select stage"
                    saving={founderEditing.savingWidgetId === "metric_strip"}
                    value={stageValue}
                    onSave={async (nextValue) => {
                      await founderEditing.saveWidget({
                        widgetId: "metric_strip",
                        updates: {
                          startupStage: nextValue,
                        },
                        successMessage: "Stage updated.",
                      });
                    }}
                  />
                ) : normalizedLabel === "revenue" ? (
                  <InlineEditableSelect
                    canEdit={founderEditing.canEdit}
                    options={REVENUE_STATUS_OPTIONS}
                    placeholder="Select revenue status"
                    saving={founderEditing.savingWidgetId === "metric_strip"}
                    value={revenueValue}
                    onSave={async (nextValue) => {
                      await founderEditing.saveWidget({
                        widgetId: "metric_strip",
                        updates: {
                          revenueStatus: nextValue,
                        },
                        successMessage: "Revenue status updated.",
                      });
                    }}
                  />
                ) : (
                  item.value || "Not set"
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
