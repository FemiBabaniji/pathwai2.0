import type { AcceleratorDataPack, AcceleratorPresentation } from "@/lib/accelerator/packet/types";
import type { ResolvedAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/schema";
import type { AcceleratorDocumentsFilterSystem } from "@/lib/accelerator/productization/document-filter-types";
import type { BfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";
import type { PortfolioLabeledValue } from "@/lib/accelerator/portfolio/schema";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance-types";
import { getPortfolioWidgetDefinition } from "@/lib/accelerator/portfolio/widget-definitions";
import { buildPortfolioDropdownPrompt } from "@/lib/accelerator/portfolio/quality-signals";
import { buildPortfolioDomainState } from "@/lib/accelerator/portfolio/reducer";
import { getPortfolioLayoutOrder } from "@/lib/accelerator/portfolio/widget-layout";
import { buildAcceleratorPortalHref } from "@/lib/accelerator/preview";
import { resolveAcceleratorFounderImageUrl } from "@/lib/accelerator/founder-image";
import { resolveAcceleratorDocumentsFilterSystemFromConfig } from "@/lib/accelerator/productization/document-filter-system";
import { compact, compactCopy, sourceLabel, initialsFromName, normalizeBfnSocialKind, buildFounderRoleLine, buildMetricRowsFromState, clampPercent, buildGoalRowsFromState, buildContactItemsFromState } from "../helpers";
import { buildDocumentsFromPacket, buildWebsiteAssetFromPacket, findIntroVideoResource, isVideoUrl, normalizeVideoProviderLabel, toEmbedVideoUrl } from "../asset-query";
import { buildDocumentsExplorerModelFromItems } from "../document-query";
import { buildLatestActivityItems } from "../latest-activity-query";
import { buildContactQuality, buildDocumentsQuality, buildFounderIdentityQuality, buildIntroVideoQuality, buildLatestActivityQuality, buildMetricStripQuality, buildProgramGoalsQuality, buildVentureWebsiteQuality } from "../quality/bfn";
import type { ContactRenderEntry, DocumentsExplorerFilterId, DocumentsRenderEntry, FounderIdentityRenderEntry, IntroVideoRenderEntry, LatestActivityRenderEntry, MetricStripRenderEntry, ProgramGoalsRenderEntry, VentureWebsiteRenderEntry } from "../types";

export function buildMetricStripEntry(args: {
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  portfolioState?: PortfolioStoredState | null;
}) : MetricStripRenderEntry {
  const definition = getPortfolioWidgetDefinition("metric_strip");
  const state = buildPortfolioDomainState({
    dataPack: args.dataPack,
    presentation: args.presentation,
    storedState: args.portfolioState,
  });
  const metrics = buildMetricRowsFromState({
    stage: state.venture.stage.value,
    revenueStatus: state.venture.revenueStatus.value,
    cohort: state.program.cohort.value,
    readinessLabel: state.meta.readiness.label,
  });
  const detailRows: PortfolioLabeledValue[] = compact([
    state.venture.stage.value
      ? { label: "Stage", value: state.venture.stage.value, sourceLabel: sourceLabel(state.venture.stage) }
      : null,
    state.venture.revenueStatus.value
      ? { label: "Revenue", value: state.venture.revenueStatus.value, sourceLabel: sourceLabel(state.venture.revenueStatus) }
      : null,
    state.program.cohort.value
      ? { label: "Program", value: state.program.cohort.value, sourceLabel: sourceLabel(state.program.cohort) }
      : null,
    {
      label: "Profile status",
      value: state.meta.readiness.label,
      sourceLabel: "Controller context",
    },
  ]);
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
      detailRows,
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
      editingNotes: [
        "Metric strip edits route through the shared portfolio draft mapper before portal state is rebuilt.",
        `Editable paths: ${definition.controllerEditablePaths.join(", ")}`,
      ],
      provenanceNotes: [
        `venture.stage -> ${sourceLabel(state.venture.stage)}`,
        `venture.revenueStatus -> ${sourceLabel(state.venture.revenueStatus)}`,
        `program.cohort -> ${sourceLabel(state.program.cohort)}`,
        "meta.readiness -> Controller context",
      ],
      quality,
    },
  };
}
