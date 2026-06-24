import type { PortfolioWidgetId } from "../schema";
import { DEFAULT_MODULE_VERSIONING, FOUNDER_EDIT_PROVENANCE, SYSTEM_PROVENANCE } from "./seed-defaults";
import type { AcceleratorPortfolioModuleSeed } from "./types";

export const CONTENT_MODULE_SEEDS: Partial<Record<PortfolioWidgetId, AcceleratorPortfolioModuleSeed>> = {
  founder_identity: {
    identity: {
      name: "Founder Identity",
      purpose: "Anchors the profile with the founder's name, role, and public-facing positioning.",
      audiences: ["founder", "operator", "investor"],
    },
    founderAsk: {
      requirements: [
        { source: "draft", key: "founderName", required: true },
        { source: "draft", key: "founderRole", required: true },
        { source: "draft", key: "pitchSummary", required: true },
        { source: "draft", key: "founderImageUrl", required: false },
        { source: "draft", key: "founderLocation", required: false },
        { source: "draft", key: "startupLinkedin", required: false },
      ],
    },
    dependencies: [],
    freshness: {
      staleAfterDays: 90,
      strategy: "refresh_on_material_change",
      staleMessage: "Identity copy that still mirrors intake should be refreshed before sharing widely.",
      refreshPrompt: "Refresh this when the founder's role, positioning, or public links change.",
    },
    visibility: {
      placementTargets: ["founder_profile", "investor_view"],
      publicDirectoryMode: "hidden",
    },
    provenance: {
      trackedSources: FOUNDER_EDIT_PROVENANCE,
      note: "Operators can trust the card fastest when the identity fields no longer point only to intake-era copy.",
    },
    versioning: DEFAULT_MODULE_VERSIONING,
  },
  founder_snapshot: {
    identity: {
      name: "Founder Snapshot",
      purpose: "Explains the founder's story, strengths, and growth edges in operator-ready language.",
      audiences: ["founder", "operator", "investor"],
    },
    founderAsk: {
      requirements: [
        { source: "draft", key: "founderBio", required: true },
        { source: "draft", key: "strengths", required: true },
        { source: "draft", key: "growthAreas", required: false },
      ],
    },
    dependencies: [{ kind: "requires", widgetId: "founder_identity", reason: "The snapshot reads best once the identity card has already anchored the person." }],
    freshness: {
      staleAfterDays: 90,
      strategy: "scheduled_review",
      staleMessage: "A stale founder snapshot is usually the first reason a profile feels intake-shaped instead of current.",
      refreshPrompt: "Refresh this after major wins, sharper positioning, or a meaningful change in the founder story.",
    },
    visibility: {
      placementTargets: ["founder_profile", "investor_view", "program_internal_workspace"],
      publicDirectoryMode: "hidden",
    },
    provenance: {
      trackedSources: FOUNDER_EDIT_PROVENANCE,
      note: "This module is strongest when operators can compare founder-written copy against later operator refinement.",
    },
    versioning: DEFAULT_MODULE_VERSIONING,
  },
  venture_website: {
    identity: {
      name: "Website Embed",
      purpose: "Lets operators and investors inspect the company's live public site without leaving the profile.",
      audiences: ["founder", "operator", "investor"],
    },
    founderAsk: {
      requirements: [
        { source: "dataPacket", key: "startup.website", required: true },
        { source: "dataPacket", key: "startup.oneLiner", required: false },
      ],
    },
    dependencies: [{ kind: "pairs_with", widgetId: "venture_summary", reason: "The website embed is much easier to interpret next to the structured venture summary." }],
    freshness: {
      staleAfterDays: 120,
      strategy: "refresh_on_material_change",
      staleMessage: "A stale website link quietly erodes trust in the whole profile.",
      refreshPrompt: "Refresh this when the startup launches a new site or the public story changes materially.",
    },
    visibility: {
      placementTargets: ["founder_profile", "investor_view"],
      publicDirectoryMode: "hidden",
    },
    provenance: {
      trackedSources: SYSTEM_PROVENANCE,
      note: "The embed is packet-backed, so operators should treat the linked site as the source of truth for visual proof.",
    },
    versioning: DEFAULT_MODULE_VERSIONING,
  },
  intro_video: {
    identity: {
      name: "Intro Video",
      purpose: "Adds a founder-approved walkthrough or demo video that deepens the written story.",
      audiences: ["founder", "operator", "investor"],
    },
    founderAsk: {
      requirements: [
        { source: "dataPacket", key: "startup.demoUrl", required: true },
        { source: "dataPacket", key: "pitch.summary", required: false },
      ],
    },
    dependencies: [{ kind: "pairs_with", widgetId: "venture_summary", reason: "The video works best once the venture story is already framed in text." }],
    freshness: {
      staleAfterDays: 120,
      strategy: "refresh_on_material_change",
      staleMessage: "Old videos often drift from the current pitch faster than text fields do.",
      refreshPrompt: "Swap the video when the product story, demo flow, or pitch narrative changes.",
    },
    visibility: {
      placementTargets: ["founder_profile", "investor_view"],
      publicDirectoryMode: "hidden",
    },
    provenance: {
      trackedSources: SYSTEM_PROVENANCE,
      note: "Treat the video as founder-approved narrative evidence, not an operator-written summary.",
    },
    versioning: DEFAULT_MODULE_VERSIONING,
  },
  media_kit: {
    identity: {
      name: "Media Kit",
      purpose: "Projects approved headshots, bios, press blurbs, social cards, and recognition badges into a member-safe asset vault.",
      audiences: ["founder", "operator", "investor"],
    },
    founderAsk: {
      requirements: [
        { source: "dataPacket", key: "workflow.media.assets", required: true },
        { source: "dataPacket", key: "workflow.media.approvals", required: true },
      ],
    },
    dependencies: [{ kind: "pairs_with", widgetId: "tasks_list", reason: "Media approval tasks should link directly to the assets that need review." }],
    freshness: {
      staleAfterDays: 30,
      strategy: "refresh_on_material_change",
      staleMessage: "Media assets become risky as soon as approval or version history drifts.",
      refreshPrompt: "Refresh when new headshots, bios, badges, or press assets are approved.",
    },
    visibility: {
      placementTargets: ["founder_profile", "program_internal_workspace", "investor_view"],
      publicDirectoryMode: "hidden",
    },
    provenance: {
      trackedSources: SYSTEM_PROVENANCE,
      note: "The media kit is projection-owned; approval state and download actions must remain traceable to asset records.",
    },
    versioning: DEFAULT_MODULE_VERSIONING,
  },
};
