import type { BfnPortfolioViewModel } from "@/components/accelerator/shell/bfn-view-model";
import type { PortfolioRenderModel } from "@/lib/accelerator/portfolio/schema";
import { BFN_PORTFOLIO_V2_LAYOUT_PRESET } from "@/lib/accelerator/portfolio/widget-definitions";
import { buildFromLegacyViewModel } from "./phase-one-view-model";
import { buildFounderIdentityEntryFromViewModel } from "./founder-identity";
import { buildMetricStripEntryFromViewModel } from "./metric-strip";
import { buildProgramGoalsEntryFromViewModel } from "./program-goals";
import { buildVentureWebsiteEntryFromViewModel } from "./venture-website";
import { buildDocumentsEntryFromViewModel } from "./documents";
import { buildIntroVideoEntryFromViewModel } from "./intro-video";
import { buildLatestActivityEntryFromViewModel } from "./latest-activity";
import { buildContactEntryFromViewModel } from "./contact";
import type { BfnPortfolioWidgetRenderEntry } from "../types";

export function buildBfnModelFromLegacyViewModel(args: {
  viewModel: BfnPortfolioViewModel;
  latestChanges?: readonly string[] | null;
}) : PortfolioRenderModel<BfnPortfolioWidgetRenderEntry> {
  const phaseOneModel = buildFromLegacyViewModel(args);

  return {
    layoutId: BFN_PORTFOLIO_V2_LAYOUT_PRESET.id,
    widgets: [
      buildFounderIdentityEntryFromViewModel(args),
      buildMetricStripEntryFromViewModel(args),
      ...phaseOneModel.widgets,
      buildProgramGoalsEntryFromViewModel(args),
      buildVentureWebsiteEntryFromViewModel(args),
      buildDocumentsEntryFromViewModel(args),
      buildIntroVideoEntryFromViewModel(args),
      buildLatestActivityEntryFromViewModel(args),
      buildContactEntryFromViewModel(args),
    ].sort((left, right) => left.order - right.order || left.id.localeCompare(right.id)),
  };
}
