import type { PortfolioWidgetId } from "../schema";
import { FOUNDER_VIEWERS, type LegacyPortfolioWidgetDefinition } from "./helpers";

export const READINESS_PORTFOLIO_WIDGET_DEFINITION_INPUT = {
  readiness_scorecard: {
    id: "readiness_scorecard",
    editWidgetId: null,
    domain: "meta",
    layoutSlot: "main_left",
    phase: 2,
    implementationStatus: "integrated",
    controllerStatus: "supported",
    viewers: FOUNDER_VIEWERS,
    intakeFields: [
      "profileCompleteness",
      "documentUploads",
      "speakerTopics",
      "eventRsvp",
      "mediaAssetApproval",
    ],
    canonicalPaths: [
      "meta.readiness.score",
      "meta.readiness.completeCount",
      "meta.readiness.totalCount",
      "meta.readiness.checks",
      "meta.readiness.computedForEvent",
    ],
    acceleratorPaths: [
      "readiness.score",
      "readiness.completeCount",
      "readiness.totalCount",
      "readiness.checks",
      "readiness.computedForEvent",
      "documents.resources",
      "documents.deck",
    ],
    publishedPaths: [
      "visible.readiness.scorecard",
      "system.recognitionWeekReadiness",
    ],
    draftKeys: [],
    controllerEditablePaths: [
      "visible.readiness.scorecard",
    ],
    emittedEvents: [
      "readiness_check_opened",
      "readiness_source_widget_opened",
    ],
    supportsEditing: true,
    supportsAiEnrichment: false,
    surfaces: {
      default: { title: "Readiness scorecard", purpose: "glance" },
      dropdown: { title: "Readiness scorecard overview", purpose: "expand" },
      drilldown: { title: "Readiness scorecard detail", purpose: "detail" },
    },
    notes: "Recognition Week readiness is computed from profile completeness, document uploads, speaker information, event RSVP, and media-asset approval. The widget renders the projection and never owns the source fields.",
  },
} as const satisfies Partial<Record<PortfolioWidgetId, LegacyPortfolioWidgetDefinition>>;
