import type { AcceleratorDataPack, AcceleratorPresentation } from "@/lib/accelerator/packet/types";
import type { ResolvedAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/schema";
import type { PortfolioRenderModel } from "@/lib/accelerator/portfolio/schema";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance-types";
import { BFN_PORTFOLIO_V2_LAYOUT_PRESET } from "@/lib/accelerator/portfolio/widget-definitions";
import { buildFounderSnapshotEntry, buildOpenToEntry, buildVentureSummaryEntry } from "../widget-entry-builders/phase-one";
import { buildFounderIdentityEntry } from "../widget-entry-builders/founder-identity";
import { buildMetricStripEntry } from "../widget-entry-builders/metric-strip";
import { buildProgramGoalsEntry } from "../widget-entry-builders/program-goals";
import { buildVentureWebsiteEntry } from "../widget-entry-builders/venture-website";
import { buildDocumentsEntry } from "../widget-entry-builders/documents";
import { buildIntroVideoEntry } from "../widget-entry-builders/intro-video";
import { buildLatestActivityEntry } from "../widget-entry-builders/latest-activity";
import { buildContactEntry } from "../widget-entry-builders/contact";
import type { BfnPortfolioWidgetRenderEntry, PhaseOnePortfolioWidgetRenderEntry } from "../types";

export function buildFromAcceleratorState(args: {
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  portfolioState?: PortfolioStoredState | null;
}) : PortfolioRenderModel<PhaseOnePortfolioWidgetRenderEntry> {
  return {
    layoutId: BFN_PORTFOLIO_V2_LAYOUT_PRESET.id,
    widgets: [
      buildFounderSnapshotEntry(args),
      buildVentureSummaryEntry(args),
      buildOpenToEntry(args),
    ].sort((left, right) => left.order - right.order),
  };
}

export function buildBfnModelFromAcceleratorState(args: {
  dataPack: AcceleratorDataPack;
  presentation: AcceleratorPresentation;
  portfolioState?: PortfolioStoredState | null;
  latestChanges?: readonly string[] | null;
  productConfig?: Pick<
    ResolvedAcceleratorTenantProductConfig,
    | "documentsFilterCapabilityPresetKey"
    | "documentsFilterSystem"
    | "presetKey"
    | "widgetSetKey"
    | "workspaceStructureKey"
  > | null;
}) : PortfolioRenderModel<BfnPortfolioWidgetRenderEntry> {
  const phaseOneModel = buildFromAcceleratorState(args);

  return {
    layoutId: BFN_PORTFOLIO_V2_LAYOUT_PRESET.id,
    widgets: [
      buildFounderIdentityEntry(args),
      buildMetricStripEntry(args),
      ...phaseOneModel.widgets,
      buildProgramGoalsEntry(args),
      buildVentureWebsiteEntry(args),
      buildDocumentsEntry({
        dataPack: args.dataPack,
        presentation: args.presentation,
        portfolioState: args.portfolioState,
        productConfig: args.productConfig ?? null,
      }),
      buildIntroVideoEntry(args),
      buildLatestActivityEntry(args),
      buildContactEntry(args),
    ].sort((left, right) => left.order - right.order || left.id.localeCompare(right.id)),
  };
}
