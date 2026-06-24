import type { PortfolioWidgetId } from "../schema";
import { FOUNDER_VIEWERS, type LegacyPortfolioWidgetDefinition } from "./helpers";

export const MEDIA_PORTFOLIO_WIDGET_DEFINITION_INPUT = {
  venture_website: {
    id: "venture_website",
    editWidgetId: null,
    domain: "venture",
    layoutSlot: "main_left",
    phase: 2,
    implementationStatus: "integrated",
    controllerStatus: "supported",
    viewers: FOUNDER_VIEWERS,
    intakeFields: [
      "companyWebsite",
      "website",
      "companyBioElevatorPitch",
      "industryAffiliation",
    ],
    canonicalPaths: [
      "venture.startupName",
      "venture.oneLiner",
      "venture.industries",
      "contact.website",
    ],
    acceleratorPaths: [
      "startup.website",
      "startup.name",
      "startup.oneLiner",
      "startup.overview",
      "startup.industries",
    ],
    publishedPaths: [
      "visible.venture.website",
    ],
    draftKeys: [],
    controllerEditablePaths: [],
    emittedEvents: [
      "venture_website_opened",
    ],
    supportsEditing: true,
    supportsAiEnrichment: false,
    surfaces: {
      default: { title: "Venture website", purpose: "glance" },
      dropdown: { title: "Venture website overview", purpose: "expand" },
      drilldown: { title: "Venture website detail", purpose: "detail" },
    },
    notes: "Optional website widget sourced from the accelerator data pack, now editable in the composer while staying packet-backed and render-model driven.",
  },
  documents: {
    id: "documents",
    editWidgetId: null,
    domain: "venture",
    layoutSlot: "main_right",
    phase: 2,
    implementationStatus: "integrated",
    controllerStatus: "supported",
    viewers: FOUNDER_VIEWERS,
    intakeFields: [
      "pitchDeckUrl",
      "companyDeckUrl",
      "website",
    ],
    canonicalPaths: [
      "venture.startupName",
      "venture.oneLiner",
    ],
    acceleratorPaths: [
      "documents.deck",
      "documents.resources",
      "pitch.deckSummary",
    ],
    publishedPaths: [
      "visible.documents",
    ],
    draftKeys: [],
    controllerEditablePaths: [],
    emittedEvents: [
      "document_opened",
    ],
    supportsEditing: true,
    supportsAiEnrichment: false,
    surfaces: {
      default: { title: "Documents", purpose: "glance" },
      dropdown: { title: "Documents overview", purpose: "expand" },
      drilldown: { title: "Documents detail", purpose: "detail" },
    },
    notes: "Optional venture-assets widget that exposes pitch decks and other public-facing files without bypassing the portfolio render model, and now supports packet-backed editing in the composer.",
  },
  intro_video: {
    id: "intro_video",
    editWidgetId: null,
    domain: "venture",
    layoutSlot: "main_right",
    phase: 2,
    implementationStatus: "integrated",
    controllerStatus: "supported",
    viewers: FOUNDER_VIEWERS,
    intakeFields: [
      "demoUrl",
      "website",
      "companyBioElevatorPitch",
    ],
    canonicalPaths: [
      "venture.startupName",
      "venture.oneLiner",
    ],
    acceleratorPaths: [
      "startup.demoUrl",
      "documents.resources",
      "pitch.summary",
    ],
    publishedPaths: [
      "visible.venture.demo",
    ],
    draftKeys: [],
    controllerEditablePaths: [],
    emittedEvents: [
      "video_opened",
    ],
    supportsEditing: true,
    supportsAiEnrichment: false,
    surfaces: {
      default: { title: "Intro video", purpose: "glance" },
      dropdown: { title: "Intro video overview", purpose: "expand" },
      drilldown: { title: "Intro video detail", purpose: "detail" },
    },
    notes: "Optional video widget backed by startup demo links or document resources while still flowing through the shared controller-aware surface renderer and editable composer path.",
  },
} as const satisfies Partial<Record<PortfolioWidgetId, LegacyPortfolioWidgetDefinition>>;
