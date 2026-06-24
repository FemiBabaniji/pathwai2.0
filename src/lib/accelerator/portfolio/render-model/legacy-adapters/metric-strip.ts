import type { BfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";
import type { PortfolioLabeledValue } from "@/lib/accelerator/portfolio/schema";
import { getPortfolioWidgetDefinition } from "@/lib/accelerator/portfolio/widget-definitions";
import { buildPortfolioDropdownPrompt } from "@/lib/accelerator/portfolio/quality-signals";
import { getPortfolioLayoutOrder } from "@/lib/accelerator/portfolio/widget-layout";
import { resolveAcceleratorDocumentsFilterSystemFromConfig } from "@/lib/accelerator/productization/document-filter-system";
import { compact, compactCopy, clampPercent } from "../helpers";
import { buildMetricStripQuality } from "../quality/bfn";
import type { MetricStripRenderEntry } from "../types";

export function buildMetricStripEntryFromViewModel(args: {
  viewModel: BfnPortfolioViewModel;
}) : MetricStripRenderEntry {
  const definition = getPortfolioWidgetDefinition("metric_strip");
  const metrics = args.viewModel.metrics;
  const quality = buildMetricStripQuality({
    metrics,
  });

  return {
    id: "metric_strip",
    slot: "metrics",
    order: getPortfolioLayoutOrder("metric_strip"),
    defaultState: {
      eyebrow: definition.surfaces.default.title,
      title: "Portfolio metrics",
      metrics,
      completenessLabel: quality.completenessLabel,
      quality,
    },
    dropdownState: {
      eyebrow: definition.surfaces.dropdown.title,
      title: "Portfolio metrics overview",
      detailRows: metrics.map((metric) => ({
        label: metric.label,
        value: metric.value,
        sourceLabel: "Founder intake",
      })),
      prompt: buildPortfolioDropdownPrompt({
        quality,
        fallbackPrompt: "Stage, revenue, cohort, and readiness stay aligned across the live shell and packet runtime.",
      }),
      quality,
    },
    drilldownState: {
      eyebrow: definition.surfaces.drilldown.title,
      title: "Portfolio metrics detail",
      summary: metrics.map((metric) => `${metric.label}: ${metric.value}`).join(" / ") || "No portfolio metrics published yet.",
      sections: [
        {
          label: "Metrics",
          values: metrics.length > 0 ? metrics.map((metric) => `${metric.label}: ${metric.value}`) : ["No portfolio metrics published yet."],
        },
      ],
      editingNotes: ["This legacy builder is kept only as a fallback for tests and transitional call sites."],
      provenanceNotes: ["Metric strip fields currently default to founder-intake provenance in the legacy builder."],
      quality,
    },
  };
}
