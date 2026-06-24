import type { FounderSnapshotRenderEntry, OpenToRenderEntry, VentureSummaryRenderEntry } from "./phase-one";
import type { FounderIdentityRenderEntry, MetricStripRenderEntry } from "./identity";
import type { ContactRenderEntry, ProgramGoalsRenderEntry } from "./program";
import type { DocumentsRenderEntry, IntroVideoRenderEntry, VentureWebsiteRenderEntry } from "./assets";
import type { LatestActivityRenderEntry } from "./activity";

export type BfnPortfolioWidgetRenderEntry =
  | FounderIdentityRenderEntry
  | MetricStripRenderEntry
  | FounderSnapshotRenderEntry
  | VentureSummaryRenderEntry
  | ProgramGoalsRenderEntry
  | OpenToRenderEntry
  | LatestActivityRenderEntry
  | ContactRenderEntry
  | VentureWebsiteRenderEntry
  | DocumentsRenderEntry
  | IntroVideoRenderEntry;
