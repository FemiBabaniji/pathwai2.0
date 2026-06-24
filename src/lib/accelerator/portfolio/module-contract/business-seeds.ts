import type { PortfolioWidgetId } from "../schema";
import { AI_ENRICHED_PROVENANCE, DEFAULT_MODULE_VERSIONING, SYSTEM_PROVENANCE } from "./seed-defaults";
import type { AcceleratorPortfolioModuleSeed } from "./types";

export const BUSINESS_MODULE_SEEDS: Partial<Record<PortfolioWidgetId, AcceleratorPortfolioModuleSeed>> = {
  metric_strip: {
    identity: {
      name: "Portfolio Metrics",
      purpose: "Summarizes stage, revenue posture, and readiness so operators can triage quickly.",
      audiences: ["founder", "operator", "investor"],
    },
    founderAsk: {
      requirements: [
        { source: "dataPacket", key: "startup.stage", required: true },
        { source: "dataPacket", key: "traction.revenueStatus", required: true },
      ],
    },
    dependencies: [{ kind: "pairs_with", widgetId: "venture_summary", reason: "Metrics need the venture story nearby so they are not read out of context." }],
    freshness: {
      staleAfterDays: 60,
      strategy: "refresh_on_material_change",
      staleMessage: "Metrics should move quickly when traction changes, so stale values mislead operators fast.",
      refreshPrompt: "Update the stage or revenue status as soon as a meaningful company milestone lands.",
    },
    visibility: {
      placementTargets: ["founder_profile", "investor_view"],
      publicDirectoryMode: "hidden",
    },
    provenance: {
      trackedSources: SYSTEM_PROVENANCE,
      note: "Readiness is partly system-derived, so operators should trace the underlying stage and traction fields before overriding it.",
    },
    versioning: DEFAULT_MODULE_VERSIONING,
  },
  venture_summary: {
    identity: {
      name: "Venture Summary",
      purpose: "Packages the company story, sector, and business model into an investor-readable overview.",
      audiences: ["founder", "operator", "investor"],
    },
    founderAsk: {
      requirements: [
        { source: "draft", key: "startupName", required: true },
        { source: "draft", key: "startupOneLiner", required: true },
        { source: "draft", key: "startupIndustries", required: true },
        { source: "draft", key: "startupBusinessModel", required: false },
      ],
    },
    dependencies: [{ kind: "requires", widgetId: "founder_identity", reason: "The venture story should ride on top of a clear founder identity card." }],
    freshness: {
      staleAfterDays: 90,
      strategy: "scheduled_review",
      staleMessage: "Venture summaries go stale as soon as the positioning outgrows the original intake story.",
      refreshPrompt: "Refresh this after narrative changes, new traction, or a sharper market definition.",
    },
    visibility: {
      placementTargets: ["founder_profile", "investor_view", "program_internal_workspace"],
      publicDirectoryMode: "hidden",
    },
    provenance: {
      trackedSources: AI_ENRICHED_PROVENANCE,
      note: "This module can accept AI-supported draft improvements, but operator review should remain the last mile before publication.",
    },
    versioning: DEFAULT_MODULE_VERSIONING,
  },
  program_goals: {
    identity: {
      name: "Program Goals",
      purpose: "Shows what the founder wants from the program so operators can align support and accountability.",
      audiences: ["founder", "operator"],
    },
    founderAsk: {
      requirements: [
        { source: "draft", key: "programGoals", required: true },
        { source: "draft", key: "programMilestones", required: false },
      ],
    },
    dependencies: [{ kind: "pairs_with", widgetId: "open_to", reason: "Goals become more actionable when paired with explicit asks for support and introductions." }],
    freshness: {
      staleAfterDays: 90,
      strategy: "scheduled_review",
      staleMessage: "Goals that no longer match the founder's quarter create avoidable operator churn.",
      refreshPrompt: "Refresh this at the start of a new quarter or after a major strategic shift.",
    },
    visibility: {
      placementTargets: ["founder_profile", "program_internal_workspace"],
      publicDirectoryMode: "hidden",
    },
    provenance: {
      trackedSources: SYSTEM_PROVENANCE,
      note: "Program goals are mostly founder-authored, but operators should feel free to normalize them for clarity.",
    },
    versioning: DEFAULT_MODULE_VERSIONING,
  },
  documents: {
    identity: {
      name: "Documents",
      purpose: "Collects decks and public resources so operators can share the right assets without hunting.",
      audiences: ["founder", "operator", "investor"],
    },
    founderAsk: {
      requirements: [
        { source: "dataPacket", key: "documents.deck", required: true },
        { source: "dataPacket", key: "documents.resources", required: false },
      ],
    },
    dependencies: [{ kind: "pairs_with", widgetId: "venture_summary", reason: "Documents are more trustworthy when the structured venture story already matches them." }],
    freshness: {
      staleAfterDays: 120,
      strategy: "refresh_on_material_change",
      staleMessage: "Old decks silently create narrative drift across the whole operator workflow.",
      refreshPrompt: "Replace decks and supporting docs whenever the company story, traction, or target customer changes.",
    },
    visibility: {
      placementTargets: ["founder_profile", "investor_view", "program_internal_workspace"],
      publicDirectoryMode: "hidden",
    },
    provenance: {
      trackedSources: SYSTEM_PROVENANCE,
      note: "Document processing writes system context alongside founder uploads, so provenance needs to stay visible for operator trust.",
    },
    versioning: DEFAULT_MODULE_VERSIONING,
  },
  readiness_scorecard: {
    identity: {
      name: "Readiness Scorecard",
      purpose: "Aggregates profile, document, speaker, event, and media checks into one member preparation score.",
      audiences: ["founder", "operator"],
    },
    founderAsk: {
      requirements: [
        { source: "dataPacket", key: "workflow.readiness.checks", required: true },
        { source: "dataPacket", key: "workflow.recognitionWeek", required: false },
      ],
    },
    dependencies: [
      { kind: "pairs_with", widgetId: "tasks_list", reason: "Readiness explains status while tasks capture the next actions." },
      { kind: "pairs_with", widgetId: "media_kit", reason: "Media approval is one of the readiness sub-checks." },
    ],
    freshness: {
      staleAfterDays: 7,
      strategy: "activity_driven",
      staleMessage: "A stale readiness score gives members the wrong sense of preparation.",
      refreshPrompt: "Recompute whenever profile, documents, speaker info, RSVP, or media approvals change.",
    },
    visibility: {
      placementTargets: ["founder_profile", "program_internal_workspace"],
      publicDirectoryMode: "hidden",
    },
    provenance: {
      trackedSources: SYSTEM_PROVENANCE,
      note: "Readiness is computed from sub-checks and should never become a manually owned source field.",
    },
    versioning: DEFAULT_MODULE_VERSIONING,
  },
};
