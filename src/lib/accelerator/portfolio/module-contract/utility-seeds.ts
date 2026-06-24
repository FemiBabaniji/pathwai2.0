import type { PortfolioWidgetId } from "../schema";
import { AI_ENRICHED_PROVENANCE, DEFAULT_MODULE_VERSIONING, FOUNDER_EDIT_PROVENANCE, SYSTEM_PROVENANCE } from "./seed-defaults";
import type { AcceleratorPortfolioModuleSeed } from "./types";

export const UTILITY_MODULE_SEEDS: Partial<Record<PortfolioWidgetId, AcceleratorPortfolioModuleSeed>> = {
  open_to: {
    identity: {
      name: "Open To",
      purpose: "Turns fuzzy networking intent into specific asks operators can act on.",
      audiences: ["founder", "operator", "investor"],
    },
    founderAsk: {
      requirements: [
        { source: "draft", key: "openToSelections", required: true },
        { source: "draft", key: "supportAreas", required: false },
        { source: "draft", key: "supportQuestions", required: false },
      ],
    },
    dependencies: [
      { kind: "requires", widgetId: "founder_snapshot", reason: "Good asks depend on the founder story already being clear." },
      { kind: "pairs_with", widgetId: "program_goals", reason: "Networking asks are easier to action when tied to explicit program goals." },
    ],
    freshness: {
      staleAfterDays: 90,
      strategy: "scheduled_review",
      staleMessage: "Networking intent that still reflects intake makes matching feel generic and outdated.",
      refreshPrompt: "Refresh this when the kinds of intros, mentors, or collaborators you want have changed.",
    },
    visibility: {
      placementTargets: ["founder_profile", "investor_view"],
      publicDirectoryMode: "hidden",
    },
    provenance: {
      trackedSources: AI_ENRICHED_PROVENANCE,
      note: "This is a high-trust operator surface only when each ask can be traced back to a founder statement or approved edit.",
    },
    versioning: DEFAULT_MODULE_VERSIONING,
  },
  latest_activity: {
    identity: {
      name: "Latest Activity",
      purpose: "Shows the most recent meaningful profile, proposal, and document movement without asking founders for new input.",
      audiences: ["founder", "operator"],
    },
    founderAsk: {
      requirements: [],
    },
    dependencies: [],
    freshness: {
      staleAfterDays: null,
      strategy: "activity_driven",
      staleMessage: "This module does not use a stale state because the feed is purely chronological system output.",
      refreshPrompt: "No founder refresh is required; freshness follows incoming activity automatically.",
    },
    visibility: {
      placementTargets: ["founder_profile", "program_internal_workspace"],
      publicDirectoryMode: "hidden",
    },
    provenance: {
      trackedSources: SYSTEM_PROVENANCE,
      note: "Latest activity is system-owned and should never be mistaken for founder-authored profile copy.",
    },
    versioning: DEFAULT_MODULE_VERSIONING,
  },
  contact: {
    identity: {
      name: "Contact",
      purpose: "Shows the safest current contact routes for introductions, scheduling, and follow-through.",
      audiences: ["founder", "operator", "investor"],
    },
    founderAsk: {
      requirements: [
        { source: "draft", key: "founderEmail", required: true },
        { source: "draft", key: "startupWebsite", required: false },
        { source: "draft", key: "scheduleUrl", required: false },
      ],
    },
    dependencies: [{ kind: "pairs_with", widgetId: "founder_identity", reason: "Contact information should sit beside a clear identity card so outreach feels grounded." }],
    freshness: {
      staleAfterDays: 90,
      strategy: "refresh_on_material_change",
      staleMessage: "Outdated contact details create immediate operator trust debt.",
      refreshPrompt: "Refresh this as soon as the founder wants outreach to go through a new channel.",
    },
    visibility: {
      placementTargets: ["founder_profile", "investor_view"],
      publicDirectoryMode: "hidden",
    },
    provenance: {
      trackedSources: FOUNDER_EDIT_PROVENANCE,
      note: "Contact should remain founder-approved even when operators normalize formatting or remove risky links.",
    },
    versioning: DEFAULT_MODULE_VERSIONING,
  },
  tasks_list: {
    identity: {
      name: "My Tasks",
      purpose: "Turns member obligations into due, prioritized actions that deep-link back to the relevant widget.",
      audiences: ["founder", "operator"],
    },
    founderAsk: {
      requirements: [
        { source: "dataPacket", key: "workflow.tasks.items", required: true },
        { source: "dataPacket", key: "workflow.tasks.widgetLinks", required: false },
      ],
    },
    dependencies: [{ kind: "pairs_with", widgetId: "readiness_scorecard", reason: "Readiness should explain the checks while tasks explain the next action." }],
    freshness: {
      staleAfterDays: 7,
      strategy: "activity_driven",
      staleMessage: "Stale task state causes members to chase work that may already be complete.",
      refreshPrompt: "Refresh when due dates, priority, completion state, or linked source widgets change.",
    },
    visibility: {
      placementTargets: ["founder_profile", "program_internal_workspace"],
      publicDirectoryMode: "hidden",
    },
    provenance: {
      trackedSources: SYSTEM_PROVENANCE,
      note: "Tasks can trigger actions, so every row must trace to a workflow or operator-created assignment.",
    },
    versioning: DEFAULT_MODULE_VERSIONING,
  },
  announcements_feed: {
    identity: {
      name: "Announcements Feed",
      purpose: "Shows official updates, deadlines, event notices, sponsor opportunities, and travel reminders for the current member.",
      audiences: ["founder", "operator"],
    },
    founderAsk: {
      requirements: [
        { source: "dataPacket", key: "workflow.announcements.items", required: true },
        { source: "ledger", key: "announcements.readReceipts", required: false },
      ],
    },
    dependencies: [],
    freshness: {
      staleAfterDays: 7,
      strategy: "activity_driven",
      staleMessage: "Announcements lose value quickly once expiry, targeting, or read state is wrong.",
      refreshPrompt: "Refresh when posts are pinned, expire, target a new audience, or receive read receipts.",
    },
    visibility: {
      placementTargets: ["founder_profile", "program_internal_workspace"],
      publicDirectoryMode: "hidden",
    },
    provenance: {
      trackedSources: SYSTEM_PROVENANCE,
      note: "Announcements are official system content with audience targeting and read receipts, not profile copy.",
    },
    versioning: DEFAULT_MODULE_VERSIONING,
  },
};
