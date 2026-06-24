import type {
  NetworkingFeatureFlag,
  TenantRolloutState,
} from "@/lib/accelerator/rollout-experiments";
import type { PortfolioWidgetId } from "@/lib/accelerator/portfolio/schema";
import {
  buildCheckpointRecord,
  type ConnectionEventLike,
} from "./connection-checkpoints";
import {
  SYSTEM_JOURNEYS,
  type JourneyAuditResult,
  type SystemConnectionHandoffKey,
} from "./journey-schema";

export type FounderWidgetGapLike = {
  widgetId: PortfolioWidgetId;
  reason: string;
  suggestedAction: string;
};

export type FounderAnalyticsProfileLike = {
  strongNetworkingProfile: boolean;
  lowSignal: boolean;
  stale: boolean;
} | null;

export type FounderJourneyAuditInput = {
  canEdit: boolean;
  editReason: string | null;
  founderClaimed: boolean;
  activeProposalStatus: string | null;
  hasContextSubmission: boolean;
  events: readonly ConnectionEventLike[];
  currentMatchCount: number | null;
  capabilityGeneratedAt: string | null;
  indexGeneratedAt: string | null;
  latestMeaningfulUpdateAt: string | null;
  rolloutState: TenantRolloutState;
  featureFlags: Partial<Record<NetworkingFeatureFlag, boolean>>;
  primaryGap: FounderWidgetGapLike | null;
  analyticsProfile: FounderAnalyticsProfileLike;
  hasProductConfig: boolean;
};

export type OperatorJourneyAuditInput = {
  reviewTaskCount: number;
  recordsNeedingAttention: number;
  blockedDeliveryCount: number;
  pendingFounderResponseCount: number;
  staleProfileCount: number;
  lowSignalProfileCount: number;
  analyticsSummaryGeneratedAt: string | null;
  rolloutState: TenantRolloutState | null;
  founderRecommendationPanelEnabled: boolean;
  hasProductConfig: boolean;
};

export const PORTAL_BOOTSTRAP_EVENT_TYPES = [
  "accelerator_founder_intake_received",
  "accelerator_founder_airtable_ingested",
  "accelerator_intake_received",
  "founder_networking_portal_bootstrapped",
] as const;
export const PORTAL_READY_EVENT_TYPES = [
  "founder_networking_portal_ready_notification_requested",
  "founder_networking_portal_ready_notification_sent",
] as const;
export const PORTAL_OPEN_EVENT_TYPES = ["portal_viewed"] as const;
export const CONTEXT_SUBMISSION_EVENT_TYPES = [
  "founder_questionnaire_submitted",
  "founder_context_submitted",
] as const;
export const PROPOSAL_CREATED_EVENT_TYPES = ["founder_ai_enrichment_proposed"] as const;
export const PROPOSAL_CONFIRMED_EVENT_TYPES = [
  "founder_ai_enrichment_confirmed",
  "founder_portal_updated",
] as const;

export function getJourneyHandoffs(key: string) {
  return [...(SYSTEM_JOURNEYS.find((journey) => journey.key === key)?.handoffs ?? [])] as SystemConnectionHandoffKey[];
}

function compareIso(left: string | null, right: string | null) {
  const leftMs = left ? new Date(left).getTime() : Number.NEGATIVE_INFINITY;
  const rightMs = right ? new Date(right).getTime() : Number.NEGATIVE_INFINITY;
  return leftMs - rightMs;
}

export function resolveFounderRefreshPending(args: {
  latestMeaningfulUpdateAt: string | null;
  capabilityGeneratedAt: string | null;
  indexGeneratedAt: string | null;
}) {
  if (!args.latestMeaningfulUpdateAt) return false;
  if (!args.indexGeneratedAt || !args.capabilityGeneratedAt) return true;
  return compareIso(args.latestMeaningfulUpdateAt, args.indexGeneratedAt) > 0
    || compareIso(args.latestMeaningfulUpdateAt, args.capabilityGeneratedAt) > 0;
}

export function buildJourneyAudit(args: Omit<JourneyAuditResult, "checkpointCoverage"> & {
  checkpoints: JourneyAuditResult["checkpoints"];
}): JourneyAuditResult {
  return {
    ...args,
    checkpointCoverage: buildCheckpointRecord(args.checkpoints),
  };
}
