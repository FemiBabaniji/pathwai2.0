import type { AcceleratorPortfolioModuleSeed } from "./types";

export const DEFAULT_MODULE_VERSIONING: AcceleratorPortfolioModuleSeed["versioning"] = {
  templateVersion: 1,
  upgradeStrategy: "auto_upgrade",
  breakingChangeStrategy: "re_prompt_on_next_visit",
};

export const FOUNDER_EDIT_PROVENANCE: AcceleratorPortfolioModuleSeed["provenance"]["trackedSources"] = [
  "founder_intake",
  "founder_portal_update",
  "operator_update",
];

export const AI_ENRICHED_PROVENANCE: AcceleratorPortfolioModuleSeed["provenance"]["trackedSources"] = [
  "founder_intake",
  "founder_portal_update",
  "operator_update",
  "ai_enrichment",
];

export const SYSTEM_PROVENANCE: AcceleratorPortfolioModuleSeed["provenance"]["trackedSources"] = [
  "founder_intake",
  "founder_portal_update",
  "operator_update",
  "controller_context",
];
