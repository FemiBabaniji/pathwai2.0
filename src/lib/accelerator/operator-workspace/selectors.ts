import { buildFounderCampaignConsoleData } from "@/lib/accelerator/notifications/build-founder-campaign-console-data";
import type { AcceleratorRecordAggregateSnapshot } from "@/lib/accelerator/records/types";
import type { FounderHistoryProjection } from "@/lib/accelerator/founder-history";
import type { FounderNotificationCampaignRunSummary } from "@/lib/accelerator/notifications/founder-campaign-records";
import type { FounderNotificationCampaignTemplateRecord } from "@/lib/accelerator/notifications/founder-campaign-templates";
import {
  buildFounderNotificationCampaign,
  isFounderNotificationPurposeAllowedByAdminSettings,
  resolveFounderNotificationCampaignTargets,
} from "@/lib/accelerator/notifications/founder-campaigns";
import { resolveDiscordFounderCampaignRecipientFromPublishedState } from "@/lib/accelerator/discord-agent/campaigns";
import {
  filterAcceleratorRecommendationsByAdminSettings,
  filterFounderMatchEdgesByAcceleratorAdminSettings,
  filterMentorMatchEdgesByAcceleratorAdminSettings,
  type AcceleratorAdminSettings,
} from "@/lib/accelerator/admin-settings";
import type { AcceleratorPortalIntakeReviewRecord } from "@/lib/accelerator/intake-review";
import type { AcceleratorMentorAssignmentRecommendationRecord } from "@/lib/accelerator/mentor-recommendations";
import { parseAcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import {
  mergePortfolioProposalLifecycle,
  type PersistedPortfolioProposalProjection,
} from "@/lib/accelerator/background-jobs/proposal-projections";
import type { AcceleratorStaleProfileSignal } from "@/lib/accelerator/background-jobs/stale-profile-signals";
import type {
  AcceleratorMentorAssignmentRecord,
  AcceleratorMentorRecord,
} from "@/lib/accelerator/mentors";
import { mapAcceleratorMentorToTenantMentorProfile } from "@/lib/accelerator/mentors";
import {
  buildBfnPortfolioRenderModel,
  isBfnPortfolioWidgetId,
} from "@/lib/accelerator/portfolio/render-model";
import {
  normalizePortfolioStoredState,
  type PortfolioStoredState,
} from "@/lib/accelerator/portfolio/provenance";
import type {
  PortfolioActivityItem,
  PortfolioEnrichmentProposal,
} from "@/lib/accelerator/portfolio/schema";
import {
  projectAcceleratorDataPackForViewer,
  projectAcceleratorRecordSnapshotForViewer,
  projectPortfolioStoredStateForViewer,
  projectTenantPortfolioIndexForViewer,
  type ResolvedAcceleratorPortfolioViewer,
} from "@/lib/accelerator/portfolio/viewer-state";
import type {
  AcceleratorNotificationPreset,
  ResolvedAcceleratorTenantProductConfig,
} from "@/lib/accelerator/productization";
import {
  buildTenantCohortInsights,
  collectLowSignalTenantPortfolioIndexRecords,
} from "@/lib/accelerator/tenant-controller/build-cohort-insights";
import { buildTenantControllerRecommendations } from "@/lib/accelerator/tenant-controller/build-controller-recommendations";
import { buildTenantFounderMatchEdges } from "@/lib/accelerator/tenant-controller/build-founder-match-edges";
import { buildTenantMentorMatchEdges } from "@/lib/accelerator/tenant-controller/build-mentor-match-edges";
import type {
  TenantControllerInsight,
  TenantControllerRecommendation,
  TenantFounderMatchEdge,
  TenantMentorMatchEdge,
  TenantPortfolioIndex,
  TenantPortfolioIndexRecord,
} from "@/lib/accelerator/tenant-controller/schema";
import type { OnboardingState } from "@/lib/tenant/onboarding";
import type { OperatorAutomationRequest } from "@/lib/accelerator/rollout-experiments";
import type {
  AcceleratorOnboardingFounderRosterRecord,
  AcceleratorOnboardingSetupSnapshot,
  OperatorAttentionReason,
  OperatorAttentionSeverity,
  OperatorReviewTask,
  OperatorReviewTaskAutomationResolution,
  OperatorWorkspaceActivityEntry,
  OperatorWorkspaceCampaignSegment,
  OperatorWorkspaceFounderDetail,
  OperatorWorkspaceFounderMentorMatch,
  OperatorWorkspaceMentor,
  OperatorWorkspaceMentorAssignment,
  OperatorWorkspacePendingFounderResponse,
  OperatorWorkspaceRecord,
  OperatorWorkspaceSnapshot,
  OperatorWorkspaceStatus,
  OperatorWorkspaceWidgetHealth,
} from "./types";
import { resolveAcceleratorPortalShareToken } from "@/lib/accelerator/preview";

type OperatorWorkspacePortalRow = {
  id: string;
  slug: string;
  name: string | null;
  updatedAt: string | null;
  portalState: unknown;
  shareToken?: string | null;
  shareTokenExpiresAt?: string | null;
  shareTokenRevokedAt?: string | null;
  proposalProjections?: readonly PersistedPortfolioProposalProjection[];
};

type OperatorWorkspaceEventRow = {
  id?: string | null;
  portalId: string;
  eventType: string | null;
  payload: unknown;
  createdAt: string | null;
};

const OPERATOR_WORKSPACE_ACTIVITY_EVENT_TYPES = [
  "founder_questionnaire_submitted",
  "founder_questionnaire_draft_saved",
  "founder_request_opened",
  "founder_context_submitted",
  "founder_ai_enrichment_proposed",
  "founder_ai_enrichment_confirmed",
  "founder_ai_enrichment_rejected",
  "founder_ai_enrichment_edited",
  "founder_ai_enrichment_reverted",
  "operator_proposal_approved",
  "operator_proposal_rejected",
  "operator_proposal_edited",
  "operator_proposal_deferred",
  "founder_notification_campaign_created",
  "founder_notification_campaign_scheduled",
  "founder_notification_campaign_sent",
  "founder_sparse_profile_nudge_requested",
  "founder_context_refresh_requested",
  "founder_notification_delivery_sent",
  "founder_notification_delivery_failed",
  "founder_notification_delivery_suppressed",
  "accelerator_rollout_operator_task_requested",
  "accelerator_founder_intake_review_requested",
  "accelerator_founder_intake_review_approved",
  "accelerator_founder_intake_review_needs_changes",
  "accelerator_founder_intake_review_rejected",
  "accelerator_mentor_assignment_recommendation_created",
  "accelerator_mentor_assignment_recommendation_accepted",
  "accelerator_mentor_assignment_recommendation_dismissed",
  "tenant_controller_index_refresh_requested",
  "tenant_controller_matches_recomputed",
  "tenant_controller_insight_proposed",
  "tenant_controller_portal_enrichment_requested",
] as const;

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function asRecordArray(value: unknown) {
  return Array.isArray(value)
    ? value
      .filter((entry) => entry && typeof entry === "object" && !Array.isArray(entry))
      .map((entry) => entry as Record<string, unknown>)
    : [];
}

function readResolutionStatus(value: unknown): OperatorReviewTaskAutomationResolution["status"] | null {
  switch (value) {
    case "acknowledged":
    case "completed":
    case "dismissed":
      return value;
    default:
      return null;
  }
}

function normalizeAutomationResolution(
  value: unknown,
): Omit<OperatorReviewTaskAutomationResolution, "historyCount"> | null {
  const record = asRecord(value);
  const status = readResolutionStatus(record.status);
  if (!status) {
    return null;
  }

  return {
    status,
    actorUserId: readString(record.actorUserId),
    note: readString(record.note),
    updatedAt: readString(record.updatedAt),
  };
}

function readAutomationResolution(
  metadata: Record<string, unknown>,
): OperatorReviewTaskAutomationResolution | null {
  const history = asRecordArray(metadata.operatorResolutionHistory)
    .map((entry) => normalizeAutomationResolution(entry))
    .filter((entry): entry is Omit<OperatorReviewTaskAutomationResolution, "historyCount"> => Boolean(entry));
  const latest = normalizeAutomationResolution(metadata.operatorResolution)
    ?? history[history.length - 1]
    ?? null;

  if (!latest) {
    return null;
  }

  return {
    ...latest,
    historyCount: history.length > 0 ? history.length : 1,
  };
}

function compareWorkspaceRecords(left: OperatorWorkspaceRecord, right: OperatorWorkspaceRecord) {
  const statusRank: Record<OperatorWorkspaceStatus, number> = {
    blocked: 0,
    in_review: 1,
    needs_attention: 2,
    healthy: 3,
  };

  const severityRank = (record: OperatorWorkspaceRecord) => {
    const topReason = record.attentionReasons[0];
    if (!topReason) return 3;
    return topReason.severity === "high" ? 0 : topReason.severity === "medium" ? 1 : 2;
  };

  const leftTime = left.lastActivityAt ? Date.parse(left.lastActivityAt) : 0;
  const rightTime = right.lastActivityAt ? Date.parse(right.lastActivityAt) : 0;

  return statusRank[left.status] - statusRank[right.status]
    || severityRank(left) - severityRank(right)
    || left.pendingProposalCount - right.pendingProposalCount
    || rightTime - leftTime
    || left.startupName.localeCompare(right.startupName)
    || left.portalId.localeCompare(right.portalId);
}

function compareFounderDetails(left: OperatorWorkspaceFounderDetail, right: OperatorWorkspaceFounderDetail) {
  return left.startupName.localeCompare(right.startupName)
    || left.portalId.localeCompare(right.portalId);
}

function compareWidgetHealth(left: OperatorWorkspaceWidgetHealth, right: OperatorWorkspaceWidgetHealth) {
  const severityRank = (item: OperatorWorkspaceWidgetHealth) => (
    item.primaryGap?.severity === "high"
      ? 0
      : item.primaryGap?.severity === "medium"
        ? 1
        : item.primaryGap?.severity === "low"
          ? 2
          : 3
  );

  return severityRank(left) - severityRank(right)
    || left.title.localeCompare(right.title)
    || left.widgetId.localeCompare(right.widgetId);
}

function compareActivity(left: OperatorWorkspaceActivityEntry, right: OperatorWorkspaceActivityEntry) {
  const leftTime = left.at ? Date.parse(left.at) : 0;
  const rightTime = right.at ? Date.parse(right.at) : 0;
  return rightTime - leftTime
    || left.summary.localeCompare(right.summary)
    || left.id.localeCompare(right.id);
}

function compareIsoAscending(left: string | null | undefined, right: string | null | undefined) {
  const leftTime = left ? Date.parse(left) : 0;
  const rightTime = right ? Date.parse(right) : 0;
  return (Number.isFinite(leftTime) ? leftTime : 0) - (Number.isFinite(rightTime) ? rightTime : 0);
}

function compareReviewTasks(left: OperatorReviewTask, right: OperatorReviewTask) {
  const priorityRank: Record<OperatorAttentionSeverity, number> = {
    high: 0,
    medium: 1,
    low: 2,
  };
  const leftTime = left.createdAt ? Date.parse(left.createdAt) : 0;
  const rightTime = right.createdAt ? Date.parse(right.createdAt) : 0;

  return priorityRank[left.priority] - priorityRank[right.priority]
    || rightTime - leftTime
    || left.title.localeCompare(right.title)
    || left.id.localeCompare(right.id);
}

function compareResolvedReviewTasks(left: OperatorReviewTask, right: OperatorReviewTask) {
  const leftTime = left.automationResolution?.updatedAt
    ? Date.parse(left.automationResolution.updatedAt)
    : left.createdAt
      ? Date.parse(left.createdAt)
      : 0;
  const rightTime = right.automationResolution?.updatedAt
    ? Date.parse(right.automationResolution.updatedAt)
    : right.createdAt
      ? Date.parse(right.createdAt)
      : 0;

  return rightTime - leftTime
    || left.title.localeCompare(right.title)
    || left.id.localeCompare(right.id);
}

function compareMentors(left: OperatorWorkspaceMentor, right: OperatorWorkspaceMentor) {
  const availabilityRank = (mentor: OperatorWorkspaceMentor) => (
    mentor.availability === "available"
      ? 0
      : mentor.availability === "limited"
        ? 1
        : 2
  );

  return availabilityRank(left) - availabilityRank(right)
    || left.mentorName.localeCompare(right.mentorName)
    || left.mentorId.localeCompare(right.mentorId);
}

function compareMentorAssignments(left: OperatorWorkspaceMentorAssignment, right: OperatorWorkspaceMentorAssignment) {
  return left.startupName.localeCompare(right.startupName)
    || left.mentorName.localeCompare(right.mentorName)
    || left.id.localeCompare(right.id);
}

function compareFounderMentorMatches(left: OperatorWorkspaceFounderMentorMatch, right: OperatorWorkspaceFounderMentorMatch) {
  return (right.assigned ? 1 : 0) - (left.assigned ? 1 : 0)
    || right.score - left.score
    || (right.confidence ?? 0) - (left.confidence ?? 0)
    || left.mentorName.localeCompare(right.mentorName)
    || left.mentorId.localeCompare(right.mentorId);
}

function buildAutomationReviewTaskTitle(request: OperatorAutomationRequest) {
  if (request.trigger === "onboarding_step_incomplete" && !request.portalId) {
    return "Workspace onboarding follow-up";
  }

  return "Automation follow-up";
}

function buildAutomationReviewTaskPriority(request: OperatorAutomationRequest): OperatorAttentionSeverity {
  if (request.trigger === "proposal_pending_too_long") {
    return "high";
  }

  if (request.trigger === "onboarding_step_incomplete" || request.trigger === "no_match_signals_detected") {
    return "medium";
  }

  return "low";
}

function isResolvedAutomationRequestStatus(status: OperatorAutomationRequest["status"]) {
  return status === "completed" || status === "dismissed";
}

function buildAutomationReviewTask(request: OperatorAutomationRequest): OperatorReviewTask {
  return {
    id: `automation:${request.id}`,
    portalId: request.portalId,
    type: "nudge_review",
    title: buildAutomationReviewTaskTitle(request),
    summary: request.summary,
    priority: buildAutomationReviewTaskPriority(request),
    createdAt: request.lastTriggeredAt,
    proposalId: null,
    automationRequestId: request.id,
    automationStatus: request.status,
    automationTrigger: request.trigger,
    automationRationale: request.rationale,
    automationResolution: readAutomationResolution(request.metadata),
  };
}

function compareCampaignSegments(left: OperatorWorkspaceCampaignSegment, right: OperatorWorkspaceCampaignSegment) {
  return left.purpose.localeCompare(right.purpose)
    || left.audience.localeCompare(right.audience)
    || left.title.localeCompare(right.title);
}

function compareAttentionReasons(left: OperatorAttentionReason, right: OperatorAttentionReason) {
  const severityRank: Record<OperatorAttentionSeverity, number> = {
    high: 0,
    medium: 1,
    low: 2,
  };
  const leftTime = left.detectedAt ? Date.parse(left.detectedAt) : 0;
  const rightTime = right.detectedAt ? Date.parse(right.detectedAt) : 0;
  return severityRank[left.severity] - severityRank[right.severity]
    || rightTime - leftTime
    || left.summary.localeCompare(right.summary)
    || (left.relatedWidgetId ?? "").localeCompare(right.relatedWidgetId ?? "");
}

function summarizeEventFallback(eventType: string | null) {
  switch (eventType) {
    case "founder_questionnaire_submitted":
      return "Founder submitted a request response.";
    case "founder_context_submitted":
      return "Founder submitted new context for review.";
    case "founder_questionnaire_draft_saved":
      return "Founder saved progress on a request.";
    case "founder_request_opened":
      return "Founder opened a request from the inbox.";
    case "founder_ai_enrichment_proposed":
      return "AI prepared a founder proposal for review.";
    case "founder_ai_enrichment_confirmed":
      return "A founder-facing proposal was confirmed.";
    case "founder_ai_enrichment_rejected":
      return "A founder-facing proposal was rejected.";
    case "founder_ai_enrichment_edited":
      return "A founder-facing proposal was edited.";
    case "founder_ai_enrichment_reverted":
      return "A confirmed proposal was reverted.";
    case "founder_notification_campaign_sent":
      return "Campaign send completed for this founder.";
    case "founder_notification_campaign_created":
      return "Operator created a founder campaign targeting this profile.";
    case "founder_notification_campaign_scheduled":
      return "Operator scheduled a founder campaign for this profile.";
    case "founder_sparse_profile_nudge_requested":
      return "Sparse-profile nudge requested.";
    case "founder_context_refresh_requested":
      return "Context refresh requested.";
    case "founder_notification_delivery_sent":
      return "Campaign email delivered.";
    case "founder_notification_delivery_failed":
      return "Campaign email delivery failed.";
    case "founder_notification_delivery_suppressed":
      return "Campaign email was suppressed.";
    case "accelerator_rollout_operator_task_requested":
      return "Automation requested an operator follow-up.";
    case "accelerator_founder_intake_review_requested":
      return "Founder intake review is waiting for operator approval.";
    case "accelerator_founder_intake_review_approved":
      return "Operator approved the founder intake review.";
    case "accelerator_founder_intake_review_needs_changes":
      return "Operator requested changes before publishing this founder.";
    case "accelerator_founder_intake_review_rejected":
      return "Operator rejected this founder intake publish request.";
    case "accelerator_mentor_assignment_recommendation_created":
      return "Mentor recommendations are ready for operator review.";
    case "accelerator_mentor_assignment_recommendation_accepted":
      return "Operator accepted a mentor recommendation.";
    case "accelerator_mentor_assignment_recommendation_dismissed":
      return "Operator dismissed a mentor recommendation.";
    case "operator_proposal_approved":
      return "Operator approved a founder proposal.";
    case "operator_proposal_rejected":
      return "Operator rejected a founder proposal.";
    case "operator_proposal_edited":
      return "Operator edited a founder proposal.";
    case "operator_proposal_deferred":
      return "Operator deferred a founder proposal.";
    case "tenant_controller_index_refresh_requested":
      return "Tenant controller requested an index refresh.";
    case "tenant_controller_matches_recomputed":
      return "Tenant controller recomputed founder matches.";
    case "tenant_controller_insight_proposed":
      return "Tenant controller proposed a cohort insight.";
    case "tenant_controller_portal_enrichment_requested":
      return "Tenant controller requested portal enrichment.";
    default:
      return "Workspace activity recorded.";
  }
}

function summarizeQuestionnaireActivity(eventType: string | null, payload: Record<string, unknown>) {
  const requestTitle = readString(payload.requestTitle)
    ?? readString(payload.questionnaireTitle);
  const answerCount = typeof payload.answerCount === "number" && Number.isFinite(payload.answerCount)
    ? payload.answerCount
    : null;

  if (eventType === "founder_questionnaire_submitted") {
    return requestTitle
      ? `Founder submitted ${requestTitle}.`
      : summarizeEventFallback(eventType);
  }

  if (eventType === "founder_questionnaire_draft_saved") {
    const answerLabel = answerCount === null
      ? null
      : `${answerCount} answer${answerCount === 1 ? "" : "s"}`;
    return requestTitle
      ? `Founder saved ${answerLabel ?? "progress"} on ${requestTitle}.`
      : summarizeEventFallback(eventType);
  }

  return summarizeEventFallback(eventType);
}

function mapPortfolioActivityItem(item: PortfolioActivityItem, index: number): OperatorWorkspaceActivityEntry {
  return {
    id: `portfolio:${index}:${item.summary}`,
    at: item.at,
    summary: item.summary,
    source: "portfolio_activity",
    eventType: item.source,
    widgetId: item.widgetId ?? null,
  };
}

function mapEventActivityItem(event: OperatorWorkspaceEventRow, index: number): OperatorWorkspaceActivityEntry {
  const payload = asRecord(event.payload);
  const targetWidgetId = readString(payload.targetWidgetId);
  return {
    id: `event:${index}:${event.eventType ?? "activity"}`,
    at: event.createdAt,
    summary: readString(payload.summary)
      ?? readString(payload.message)
      ?? readString(payload.reason)
      ?? summarizeQuestionnaireActivity(event.eventType, payload),
    source: event.eventType?.startsWith("founder_notification_delivery_")
      ? "campaign_delivery"
      : event.eventType?.startsWith("operator_proposal_")
        ? "operator_action"
        : event.eventType?.startsWith("tenant_controller_")
          ? "tenant_controller"
      : "engagement_event",
    eventType: event.eventType,
    widgetId: targetWidgetId && isBfnPortfolioWidgetId(targetWidgetId)
      ? targetWidgetId
      : null,
  };
}

function buildActivityMap(args: {
  founderDetailsByPortalId: ReadonlyMap<string, {
    portfolioState: PortfolioStoredState | null;
  }>;
  events: readonly OperatorWorkspaceEventRow[];
}) {
  const result = new Map<string, OperatorWorkspaceActivityEntry[]>();

  for (const [portalId, detail] of args.founderDetailsByPortalId.entries()) {
    const portfolioItems = (detail.portfolioState?.latestActivity ?? [])
      .map(mapPortfolioActivityItem);
    result.set(portalId, portfolioItems);
  }

  const eventsByPortalId = new Map<string, OperatorWorkspaceEventRow[]>();
  for (const event of args.events) {
    const bucket = eventsByPortalId.get(event.portalId) ?? [];
    bucket.push(event);
    eventsByPortalId.set(event.portalId, bucket);
  }

  for (const [portalId, events] of eventsByPortalId.entries()) {
    const existing = result.get(portalId) ?? [];
    const next = [
      ...existing,
      ...events.map(mapEventActivityItem),
    ]
      .sort(compareActivity)
      .slice(0, 10);
    result.set(portalId, next);
  }

  for (const [portalId, items] of result.entries()) {
    result.set(portalId, [...items].sort(compareActivity).slice(0, 10));
  }

  return result;
}

function readDeliveryRequestLabel(payload: Record<string, unknown>) {
  const campaign = asRecord(payload.campaign);
  const questionnaire = asRecord(campaign.questionnaire);
  return readString(questionnaire.title)
    ?? readString(campaign.subject)
    ?? readString(payload.rationale)
    ?? readString(payload.purpose)
    ?? "Founder update request";
}

function readDeliveryPurpose(payload: Record<string, unknown>) {
  const purpose = readString(payload.purpose);
  switch (purpose) {
    case "portal_ready":
    case "context_refresh":
    case "update_request":
    case "stale_profile_nudge":
      return purpose;
    default:
      return null;
  }
}

function readRequestIdentifier(payload: Record<string, unknown>, key: string) {
  const campaign = asRecord(payload.campaign);
  const metadata = asRecord(payload.metadata);
  return readString(payload[key])
    ?? readString(campaign[key])
    ?? readString(metadata[key]);
}

function readQuestionnaireId(payload: Record<string, unknown>) {
  const questionnaire = asRecord(asRecord(payload.campaign).questionnaire);
  return readRequestIdentifier(payload, "questionnaireId")
    ?? readString(questionnaire.id);
}

function hasRequestIdentifiers(entry: {
  campaignId: string | null;
  requestId: string | null;
  questionnaireId: string | null;
}) {
  return Boolean(entry.campaignId || entry.requestId || entry.questionnaireId);
}

function eventsMatchRequest(args: {
  delivery: {
    campaignId: string | null;
    requestId: string | null;
    questionnaireId: string | null;
  };
  response: {
    campaignId: string | null;
    requestId: string | null;
    questionnaireId: string | null;
  };
}) {
  if (args.delivery.campaignId && args.delivery.campaignId === args.response.campaignId) return true;
  if (args.delivery.requestId && args.delivery.requestId === args.response.requestId) return true;
  if (args.delivery.campaignId || args.delivery.requestId) return false;
  if (args.delivery.questionnaireId) return args.delivery.questionnaireId === args.response.questionnaireId;
  return !hasRequestIdentifiers(args.delivery) && !hasRequestIdentifiers(args.response);
}

function buildPendingFounderResponses(args: {
  events: readonly OperatorWorkspaceEventRow[];
  founderDetails: readonly OperatorWorkspaceFounderDetail[];
}) {
  const latestDeliveryByPortalId = new Map<string, OperatorWorkspaceEventRow>();
  const respondedPortalIds = new Set<string>();

  for (const event of args.events) {
    if (event.eventType !== "founder_notification_delivery_sent" || !event.createdAt) continue;
    const current = latestDeliveryByPortalId.get(event.portalId);
    if (!current || compareIsoAscending(current.createdAt, event.createdAt) < 0) {
      latestDeliveryByPortalId.set(event.portalId, event);
    }
  }

  for (const event of args.events) {
    if (
      event.eventType !== "founder_questionnaire_submitted"
      && event.eventType !== "founder_context_submitted"
      && event.eventType !== "founder_portal_updated"
      && event.eventType !== "founder_ai_enrichment_confirmed"
    ) {
      continue;
    }
    const delivery = latestDeliveryByPortalId.get(event.portalId);
    if (!delivery?.createdAt || !event.createdAt || compareIsoAscending(delivery.createdAt, event.createdAt) > 0) {
      continue;
    }
    const deliveryPayload = asRecord(delivery.payload);
    const eventPayload = asRecord(event.payload);
    if (eventsMatchRequest({
      delivery: {
        campaignId: readRequestIdentifier(deliveryPayload, "campaignId"),
        requestId: readRequestIdentifier(deliveryPayload, "requestId") ?? delivery.id ?? null,
        questionnaireId: readQuestionnaireId(deliveryPayload),
      },
      response: {
        campaignId: readRequestIdentifier(eventPayload, "campaignId"),
        requestId: readRequestIdentifier(eventPayload, "requestId"),
        questionnaireId: readQuestionnaireId(eventPayload),
      },
    })) {
      respondedPortalIds.add(event.portalId);
    }
  }

  const founderByPortalId = new Map(args.founderDetails.map((detail) => [detail.portalId, detail] as const));

  return [...latestDeliveryByPortalId.entries()]
    .flatMap(([portalId, delivery]) => {
      if (!delivery.createdAt || respondedPortalIds.has(portalId)) return [];
      const detail = founderByPortalId.get(portalId);
      if (!detail) return [];
      const payload = asRecord(delivery.payload);
      const campaignId = readRequestIdentifier(payload, "campaignId");

      return [{
        portalId,
        portalSlug: detail.portalSlug,
        founderName: detail.founderName,
        founderEmail: detail.founderEmail,
        startupName: detail.startupName,
        sentAt: delivery.createdAt,
        requestId: readRequestIdentifier(payload, "requestId") ?? delivery.id ?? null,
        requestLabel: readDeliveryRequestLabel(payload),
        campaignId,
        questionnaireId: readQuestionnaireId(payload),
        purpose: readDeliveryPurpose(payload),
        channel: readString(payload.channel),
        actionUrl: readString(payload.actionUrl),
      } satisfies OperatorWorkspacePendingFounderResponse];
    })
    .sort((left, right) => compareIsoAscending(left.sentAt, right.sentAt) || left.startupName.localeCompare(right.startupName));
}

function extractWidgetHealth(args: {
  portfolioState: PortfolioStoredState | null;
  portalSnapshot: ReturnType<typeof parseAcceleratorPublishedSnapshot>;
  viewer?: ResolvedAcceleratorPortfolioViewer | null;
}) : OperatorWorkspaceWidgetHealth[] {
  const portalSnapshot = args.portalSnapshot;
  if (!portalSnapshot) return [];
  const { dataPack } = projectAcceleratorDataPackForViewer({
    dataPack: portalSnapshot.acceleratorDataPack,
    viewer: args.viewer,
  });

  const model = buildBfnPortfolioRenderModel({
    dataPack,
    presentation: portalSnapshot.acceleratorPresentation,
    portfolioState: args.portfolioState,
  });

  return model.widgets.map((widget) => ({
    widgetId: widget.id,
    title: widget.defaultState.title,
    completenessLabel: widget.defaultState.quality.completenessLabel,
    confidenceLabel: widget.defaultState.quality.confidenceLabel,
    freshnessLabel: widget.defaultState.quality.freshnessLabel,
    primaryGap: widget.defaultState.quality.primaryGap,
  })).sort(compareWidgetHealth);
}

function countPendingProposals(proposals: readonly PortfolioEnrichmentProposal[]) {
  return proposals.filter((proposal) => proposal.status === "proposed" || proposal.status === "edited").length;
}

function buildWorkspaceMentors(args: {
  mentors: readonly AcceleratorMentorRecord[];
  assignments: readonly AcceleratorMentorAssignmentRecord[];
}) {
  const assignmentPortalIdsByMentorId = new Map<string, Set<string>>();

  for (const assignment of args.assignments) {
    const bucket = assignmentPortalIdsByMentorId.get(assignment.mentorId) ?? new Set<string>();
    bucket.add(assignment.portalId);
    assignmentPortalIdsByMentorId.set(assignment.mentorId, bucket);
  }

  return args.mentors.map((mentor) => {
    const assignedPortalIds = [...(assignmentPortalIdsByMentorId.get(mentor.id) ?? new Set<string>())]
      .sort((left, right) => left.localeCompare(right));

    return {
      mentorId: mentor.id,
      tenantId: mentor.tenantId,
      mentorName: mentor.name,
      headline: mentor.headline,
      email: mentor.email,
      linkedinUrl: mentor.linkedinUrl,
      industries: [...mentor.industries],
      expertise: [...mentor.expertise],
      strengths: [...mentor.strengths],
      topics: [...mentor.topics],
      compatibleStages: [...mentor.compatibleStages],
      availability: mentor.availability,
      capacity: mentor.capacity,
      notes: mentor.notes,
      createdAt: mentor.createdAt,
      updatedAt: mentor.updatedAt,
      assignmentCount: assignedPortalIds.length,
      assignedPortalIds,
    } satisfies OperatorWorkspaceMentor;
  }).sort(compareMentors);
}

function buildWorkspaceMentorAssignments(args: {
  assignments: readonly AcceleratorMentorAssignmentRecord[];
  index: TenantPortfolioIndex;
  mentorsById: ReadonlyMap<string, AcceleratorMentorRecord>;
}) {
  const recordsByPortalId = new Map<string, TenantPortfolioIndexRecord>(
    args.index.records.map((record) => [record.portalId, record] as const),
  );

  return args.assignments.reduce<OperatorWorkspaceMentorAssignment[]>((items, assignment) => {
    const mentor = args.mentorsById.get(assignment.mentorId);
    const founder = recordsByPortalId.get(assignment.portalId);
    if (!mentor || !founder) return items;

    items.push({
      id: assignment.id,
      tenantId: assignment.tenantId,
      mentorId: assignment.mentorId,
      mentorName: mentor.name,
      portalId: assignment.portalId,
      startupName: founder.startupName,
      founderName: founder.founderName,
      notes: assignment.notes,
      createdAt: assignment.createdAt,
      updatedAt: assignment.updatedAt,
    });

    return items;
  }, []).sort(compareMentorAssignments);
}

function buildFounderDetailMap(args: {
  index: TenantPortfolioIndex;
  portals: readonly OperatorWorkspacePortalRow[];
  recommendations: readonly TenantControllerRecommendation[];
  insights: readonly TenantControllerInsight[];
  matchEdges: readonly TenantFounderMatchEdge[];
  mentors?: readonly AcceleratorMentorRecord[];
  mentorAssignments?: readonly AcceleratorMentorAssignmentRecord[];
  mentorMatches?: readonly TenantMentorMatchEdge[];
  founderHistoryByPortalId?: ReadonlyMap<string, FounderHistoryProjection>;
  recordSnapshotsByPortalId?: ReadonlyMap<string, AcceleratorRecordAggregateSnapshot>;
  viewer?: ResolvedAcceleratorPortfolioViewer | null;
}) {
  type FounderDetailSeed = {
    record: TenantPortfolioIndexRecord;
    portfolioState: PortfolioStoredState | null;
    portalShareToken: string | null;
    proposals: readonly PortfolioEnrichmentProposal[];
    widgetHealth: readonly OperatorWorkspaceWidgetHealth[];
    recommendations: readonly TenantControllerRecommendation[];
    insights: readonly TenantControllerInsight[];
    matchEdges: readonly TenantFounderMatchEdge[];
    mentorAssignments: readonly OperatorWorkspaceMentorAssignment[];
    mentorMatches: readonly OperatorWorkspaceFounderMentorMatch[];
    founderHistory: FounderHistoryProjection | null;
    recordSnapshot: AcceleratorRecordAggregateSnapshot | null;
  };

  const recommendationsByPortalId = new Map<string, TenantControllerRecommendation[]>();
  for (const recommendation of args.recommendations) {
    for (const portalId of recommendation.relatedPortalIds) {
      const bucket = recommendationsByPortalId.get(portalId) ?? [];
      bucket.push(recommendation);
      recommendationsByPortalId.set(portalId, bucket);
    }
  }

  const insightsByPortalId = new Map<string, TenantControllerInsight[]>();
  for (const insight of args.insights) {
    for (const portalId of insight.relatedPortalIds) {
      const bucket = insightsByPortalId.get(portalId) ?? [];
      bucket.push(insight);
      insightsByPortalId.set(portalId, bucket);
    }
  }

  const matchesByPortalId = new Map<string, TenantFounderMatchEdge[]>();
  for (const edge of args.matchEdges) {
    const sourceBucket = matchesByPortalId.get(edge.sourcePortalId) ?? [];
    sourceBucket.push(edge);
    matchesByPortalId.set(edge.sourcePortalId, sourceBucket);
  }

  const mentorsById = new Map((args.mentors ?? []).map((mentor) => [mentor.id, mentor] as const));
  const mentorAssignmentsByPortalId = new Map<string, OperatorWorkspaceMentorAssignment[]>();
  for (const assignment of buildWorkspaceMentorAssignments({
    assignments: args.mentorAssignments ?? [],
    index: args.index,
    mentorsById,
  })) {
    const bucket = mentorAssignmentsByPortalId.get(assignment.portalId) ?? [];
    bucket.push(assignment);
    mentorAssignmentsByPortalId.set(assignment.portalId, bucket);
  }

  const assignedMentorIdsByPortalId = new Map<string, Set<string>>();
  for (const assignment of args.mentorAssignments ?? []) {
    const bucket = assignedMentorIdsByPortalId.get(assignment.portalId) ?? new Set<string>();
    bucket.add(assignment.mentorId);
    assignedMentorIdsByPortalId.set(assignment.portalId, bucket);
  }

  const mentorMatchesByPortalId = new Map<string, OperatorWorkspaceFounderMentorMatch[]>();
  for (const edge of args.mentorMatches ?? []) {
    const mentor = mentorsById.get(edge.mentorId);
    if (!mentor) continue;

    const bucket = mentorMatchesByPortalId.get(edge.founderPortalId) ?? [];
    bucket.push({
      ...edge,
      mentorName: mentor.name,
      assigned: Boolean(assignedMentorIdsByPortalId.get(edge.founderPortalId)?.has(edge.mentorId)),
    });
    mentorMatchesByPortalId.set(edge.founderPortalId, bucket);
  }

  const portalById = new Map(args.portals.map((portal) => [portal.id, portal] as const));

  return new Map<string, FounderDetailSeed>(args.index.records.map((record) => {
    const portal = portalById.get(record.portalId) ?? null;
    const portalSnapshot = parseAcceleratorPublishedSnapshot(portal?.portalState);
    const rawPortfolioState = portalSnapshot?.portfolioState
      ?? normalizePortfolioStoredState(asRecord(portal?.portalState).portfolioState)
      ?? null;
    const portfolioState = projectPortfolioStoredStateForViewer({
      storedState: rawPortfolioState,
      viewer: args.viewer,
    });
    const proposals = mergePortfolioProposalLifecycle({
      storedState: portfolioState,
      persistedProjections: portal?.proposalProjections ?? [],
    }).proposals;
    const projectedRecordSnapshot = projectAcceleratorRecordSnapshotForViewer({
      snapshot: args.recordSnapshotsByPortalId?.get(record.portalId) ?? null,
      viewer: args.viewer,
    }).snapshot;

    return [record.portalId, {
      record,
      portfolioState,
      portalShareToken: resolveAcceleratorPortalShareToken({
        shareToken: portal?.shareToken ?? null,
        shareTokenExpiresAt: portal?.shareTokenExpiresAt ?? null,
        shareTokenRevokedAt: portal?.shareTokenRevokedAt ?? null,
      }),
      proposals,
      widgetHealth: extractWidgetHealth({
        portfolioState,
        portalSnapshot,
        viewer: args.viewer,
      }),
      recommendations: [...(recommendationsByPortalId.get(record.portalId) ?? [])].sort((left, right) => (
        left.action.localeCompare(right.action)
        || left.relatedPortalIds.join(":").localeCompare(right.relatedPortalIds.join(":"))
      )),
      insights: [...(insightsByPortalId.get(record.portalId) ?? [])].sort((left, right) => (
        left.title.localeCompare(right.title)
        || left.relatedPortalIds.join(":").localeCompare(right.relatedPortalIds.join(":"))
      )),
      matchEdges: [...(matchesByPortalId.get(record.portalId) ?? [])].sort((left, right) => (
        right.score - left.score
        || left.targetPortalId.localeCompare(right.targetPortalId)
      )).slice(0, 5),
      mentorAssignments: [...(mentorAssignmentsByPortalId.get(record.portalId) ?? [])].sort(compareMentorAssignments),
      mentorMatches: [...(mentorMatchesByPortalId.get(record.portalId) ?? [])]
        .sort(compareFounderMentorMatches)
        .slice(0, 5),
      founderHistory: args.founderHistoryByPortalId?.get(record.portalId) ?? null,
      recordSnapshot: projectedRecordSnapshot,
    }] as const;
  }));
}

function buildAttentionReasons(args: {
  now: Date;
  record: TenantPortfolioIndexRecord;
  detail: {
    proposals: readonly PortfolioEnrichmentProposal[];
    recommendations: readonly TenantControllerRecommendation[];
    matchEdges: readonly TenantFounderMatchEdge[];
    widgetHealth: readonly OperatorWorkspaceWidgetHealth[];
  };
  staleSignal?: AcceleratorStaleProfileSignal | null;
  lowSignalPortalIds: ReadonlySet<string>;
  staleThresholdMs: number;
  activity: readonly OperatorWorkspaceActivityEntry[];
}) {
  const reasons: OperatorAttentionReason[] = [];
  const lastActivityAt = args.record.lastActivityAt ?? args.record.updatedAt ?? args.record.publishedAt ?? null;
  const lastActivityTime = lastActivityAt ? Date.parse(lastActivityAt) : 0;
  const ageMs = Number.isFinite(lastActivityTime) ? args.now.getTime() - lastActivityTime : Number.POSITIVE_INFINITY;
  const pendingProposals = args.detail.proposals.filter((proposal) => proposal.status === "proposed" || proposal.status === "edited");
  const freshnessGap = args.detail.widgetHealth.find((widget) => widget.primaryGap?.dimension === "freshness");
  const highSeverityGap = args.detail.widgetHealth.find((widget) => widget.primaryGap?.severity === "high");
  const topMatch = args.detail.matchEdges[0] ?? null;
  const deliveryIssue = args.activity.find((entry) => (
    entry.eventType === "founder_notification_delivery_failed"
    || entry.eventType === "founder_notification_delivery_suppressed"
  )) ?? null;
  const founderHelpRequest = args.activity.find((entry) => entry.eventType === "founder_context_submitted") ?? null;

  if (pendingProposals.length > 0) {
    reasons.push({
      kind: "proposal_review_needed",
      severity: "high",
      summary: `${pendingProposals.length} founder proposal${pendingProposals.length === 1 ? "" : "s"} need operator review.`,
      relatedWidgetId: pendingProposals[0]?.widgetIds[0] ?? null,
      detectedAt: pendingProposals[0]?.createdAt ?? null,
    });
  }

  if (args.lowSignalPortalIds.has(args.record.portalId) || (args.record.readinessScore ?? 0) < 55 || highSeverityGap) {
    reasons.push({
      kind: "sparse_profile",
      severity: "high",
      summary: `${args.record.startupName} is still missing enough profile signal for reliable discovery and matching.`,
      relatedWidgetId: highSeverityGap?.widgetId ?? null,
      detectedAt: args.record.updatedAt ?? null,
    });
  }

  if (args.staleSignal) {
    if (args.staleSignal.status === "stale") {
      reasons.push({
        kind: "stale_profile",
        severity: args.staleSignal.severity,
        summary: args.staleSignal.summary,
        relatedWidgetId: args.staleSignal.targetWidgetId ?? freshnessGap?.widgetId ?? null,
        detectedAt: args.staleSignal.detectedAt,
      });
    }
  } else if (
    ageMs >= args.staleThresholdMs
    || freshnessGap
  ) {
    reasons.push({
      kind: "stale_profile",
      severity: ageMs >= args.staleThresholdMs * 2 ? "high" : "medium",
      summary: `${args.record.startupName} has not refreshed key portfolio signals recently.`,
      relatedWidgetId: freshnessGap?.widgetId ?? null,
      detectedAt: lastActivityAt,
    });
  }

  if (args.record.openTo.length === 0 || args.record.supportAreas.length === 0) {
    reasons.push({
      kind: "missing_networking_intent",
      severity: "medium",
      summary: `${args.record.startupName} needs clearer networking intent so operators can target intros and follow-ups well.`,
      relatedWidgetId: "open_to",
      detectedAt: args.record.updatedAt ?? null,
    });
  }

  if (topMatch && topMatch.score >= 8) {
    reasons.push({
      kind: "high_value_match_opportunity",
      severity: topMatch.score >= 11 ? "medium" : "low",
      summary: topMatch.reasons[0]
        ? `Strong founder-intro opportunity: ${topMatch.reasons[0]}.`
        : "Strong founder-intro opportunity available.",
      relatedPortalIds: [args.record.portalId, topMatch.targetPortalId],
      detectedAt: topMatch.generatedAt ?? args.record.updatedAt ?? null,
    });
  }

  if (deliveryIssue) {
    reasons.push({
      kind: "campaign_followup_needed",
      severity: "medium",
      summary: deliveryIssue.summary,
      detectedAt: deliveryIssue.at,
    });
  }

  if (founderHelpRequest) {
    reasons.push({
      kind: "founder_requested_help",
      severity: "low",
      summary: "Founder recently submitted new context that may need operator follow-up.",
      detectedAt: founderHelpRequest.at,
    });
  }

  return reasons.sort(compareAttentionReasons);
}

function deriveWorkspaceStatus(reasons: readonly OperatorAttentionReason[], pendingProposalCount: number): OperatorWorkspaceStatus {
  if (reasons.some((reason) => reason.kind === "campaign_followup_needed")) {
    return "blocked";
  }

  if (pendingProposalCount > 0 || reasons.some((reason) => reason.kind === "proposal_review_needed")) {
    return "in_review";
  }

  if (reasons.length > 0) {
    return "needs_attention";
  }

  return "healthy";
}

function buildReviewTasks(args: {
  founderDetails: readonly OperatorWorkspaceFounderDetail[];
  automationRequests?: readonly OperatorAutomationRequest[];
  intakeReviews?: readonly AcceleratorPortalIntakeReviewRecord[];
  mentorRecommendations?: readonly AcceleratorMentorAssignmentRecommendationRecord[];
}) {
  const founderByPortalId = new Map(args.founderDetails.map((detail) => [detail.portalId, detail] as const));
  const proposalTasks = args.founderDetails
    .flatMap((detail) => detail.proposals
      .filter((proposal) => proposal.status === "proposed" || proposal.status === "edited")
      .map((proposal) => ({
        id: `proposal:${proposal.id}`,
        portalId: detail.portalId,
        type: "proposal_review" as const,
        title: `${detail.startupName}: proposal review`,
        summary: proposal.summary,
        priority: proposal.status === "edited" ? "high" as const : "medium" as const,
        createdAt: proposal.createdAt,
        proposalId: proposal.id,
        automationRequestId: null,
        automationStatus: null,
        automationTrigger: null,
        automationRationale: null,
        automationResolution: null,
      } satisfies OperatorReviewTask)));
  const intakeReviewTasks = (args.intakeReviews ?? [])
    .filter((review) => review.status === "pending")
    .map((review) => {
      const founder = founderByPortalId.get(review.portalId);
      return {
        id: `intake:${review.id}`,
        portalId: review.portalId,
        type: "intake_review" as const,
        title: `${founder?.startupName ?? "Founder"}: intake review`,
        summary: "Review this Airtable intake before it becomes directory-visible and matchable.",
        priority: "high" as const,
        createdAt: review.updatedAt ?? review.createdAt,
        proposalId: null,
        intakeReviewId: review.id,
        mentorRecommendationId: null,
        automationRequestId: null,
        automationStatus: null,
        automationTrigger: null,
        automationRationale: null,
        automationResolution: null,
      } satisfies OperatorReviewTask;
    });
  const mentorRecommendationTasks = (args.mentorRecommendations ?? [])
    .filter((recommendation) => recommendation.status === "pending")
    .map((recommendation) => {
      const founder = founderByPortalId.get(recommendation.portalId);
      const candidateCount = recommendation.recommendedMentors.length;
      return {
        id: `mentor-recommendation:${recommendation.id}`,
        portalId: recommendation.portalId,
        type: "mentor_assignment_review" as const,
        title: `${founder?.startupName ?? "Founder"}: mentor recommendation`,
        summary: candidateCount > 0
          ? `${candidateCount} mentor candidate${candidateCount === 1 ? "" : "s"} ready for operator review.`
          : "Mentor recommendation is ready for operator review.",
        priority: "medium" as const,
        createdAt: recommendation.updatedAt ?? recommendation.createdAt,
        proposalId: null,
        intakeReviewId: null,
        mentorRecommendationId: recommendation.id,
        automationRequestId: null,
        automationStatus: null,
        automationTrigger: null,
        automationRationale: recommendation.rationale,
        automationResolution: null,
      } satisfies OperatorReviewTask;
    });
  const automationTasks = (args.automationRequests ?? [])
    .filter((request) => (
      request.action === "create_operator_task"
      && !isResolvedAutomationRequestStatus(request.status)
    ))
    .map((request) => buildAutomationReviewTask(request));

  return [...proposalTasks, ...intakeReviewTasks, ...mentorRecommendationTasks, ...automationTasks]
    .sort(compareReviewTasks);
}

function buildResolvedReviewTasks(args: {
  automationRequests?: readonly OperatorAutomationRequest[];
  founderDetails?: readonly OperatorWorkspaceFounderDetail[];
  intakeReviews?: readonly AcceleratorPortalIntakeReviewRecord[];
  mentorRecommendations?: readonly AcceleratorMentorAssignmentRecommendationRecord[];
}) {
  const founderByPortalId = new Map((args.founderDetails ?? []).map((detail) => [detail.portalId, detail] as const));
  const automationTasks = (args.automationRequests ?? [])
    .filter((request) => (
      request.action === "create_operator_task"
      && isResolvedAutomationRequestStatus(request.status)
    ))
    .map((request) => buildAutomationReviewTask(request))
    .sort(compareResolvedReviewTasks);
  const intakeTasks = (args.intakeReviews ?? [])
    .filter((review) => review.status !== "pending")
    .map((review) => {
      const founder = founderByPortalId.get(review.portalId);
      return {
        id: `intake:${review.id}`,
        portalId: review.portalId,
        type: "intake_review" as const,
        title: `${founder?.startupName ?? "Founder"}: intake review`,
        summary: review.status === "approved"
          ? "Founder intake approved."
          : review.status === "needs_changes"
            ? "Founder intake needs changes before publishing."
            : "Founder intake was rejected.",
        priority: review.status === "approved" ? "low" as const : "medium" as const,
        createdAt: review.createdAt,
        proposalId: null,
        intakeReviewId: review.id,
        mentorRecommendationId: null,
        automationRequestId: null,
        automationStatus: null,
        automationTrigger: null,
        automationRationale: review.reviewNote,
        automationResolution: null,
      } satisfies OperatorReviewTask;
    });
  const mentorTasks = (args.mentorRecommendations ?? [])
    .filter((recommendation) => recommendation.status !== "pending")
    .map((recommendation) => {
      const founder = founderByPortalId.get(recommendation.portalId);
      return {
        id: `mentor-recommendation:${recommendation.id}`,
        portalId: recommendation.portalId,
        type: "mentor_assignment_review" as const,
        title: `${founder?.startupName ?? "Founder"}: mentor recommendation`,
        summary: recommendation.status === "accepted"
          ? "Operator accepted a mentor recommendation."
          : "Operator dismissed a mentor recommendation.",
        priority: "low" as const,
        createdAt: recommendation.createdAt,
        proposalId: null,
        intakeReviewId: null,
        mentorRecommendationId: recommendation.id,
        automationRequestId: null,
        automationStatus: null,
        automationTrigger: null,
        automationRationale: recommendation.rationale,
        automationResolution: null,
      } satisfies OperatorReviewTask;
    });

  return [...intakeTasks, ...mentorTasks, ...automationTasks]
    .sort(compareResolvedReviewTasks);
}

function buildCampaignSegments(args: {
  index: TenantPortfolioIndex;
  recommendations: readonly TenantControllerRecommendation[];
  staleSignals?: readonly AcceleratorStaleProfileSignal[];
  settings?: AcceleratorAdminSettings | null;
}) : OperatorWorkspaceCampaignSegment[] {
  const configs: Array<Pick<OperatorWorkspaceCampaignSegment, "purpose" | "audience" | "title">> = [
    {
      purpose: "portal_ready" as const,
      audience: "all_founders" as const,
      title: "Portal-ready notifications",
    },
    {
      purpose: "stale_profile_nudge" as const,
      audience: "segment" as const,
      title: "Sparse-profile nudges",
    },
    {
      purpose: "context_refresh" as const,
      audience: "segment" as const,
      title: "Context refresh requests",
    },
    {
      purpose: "update_request" as const,
      audience: "all_founders" as const,
      title: "Bulk update requests",
    },
  ];

  const segments: OperatorWorkspaceCampaignSegment[] = [];

  for (const config of configs) {
    if (!isFounderNotificationPurposeAllowedByAdminSettings({
      purpose: config.purpose,
      settings: args.settings,
    })) {
      continue;
    }

    const targets = resolveFounderNotificationCampaignTargets({
      index: args.index,
      audience: config.audience,
      purpose: config.purpose,
      recommendations: args.recommendations,
      staleSignals: args.staleSignals,
      settings: args.settings,
    });
    const campaign = buildFounderNotificationCampaign({
      tenantId: args.index.tenant.id,
      audience: config.audience,
      purpose: config.purpose,
      targetPortalIds: targets.map((target) => target.portalId),
    });

    segments.push({
      purpose: config.purpose,
      audience: config.audience,
      title: config.title,
      targetCount: targets.length,
      targetPortalIds: campaign.targetPortalIds,
      previewTargets: targets.slice(0, 4),
    });
  }

  return segments.sort(compareCampaignSegments);
}

export function buildOperatorWorkspaceSnapshot(args: {
  index: TenantPortfolioIndex;
  portals: readonly OperatorWorkspacePortalRow[];
  events?: readonly OperatorWorkspaceEventRow[];
  proposalProjectionsByPortalId?: ReadonlyMap<string, readonly PersistedPortfolioProposalProjection[]>;
  founderHistoryByPortalId?: ReadonlyMap<string, FounderHistoryProjection>;
  recordSnapshotsByPortalId?: ReadonlyMap<string, AcceleratorRecordAggregateSnapshot>;
  staleSignals?: readonly AcceleratorStaleProfileSignal[];
  mentors?: readonly AcceleratorMentorRecord[];
  mentorAssignments?: readonly AcceleratorMentorAssignmentRecord[];
  recommendations?: readonly TenantControllerRecommendation[];
  insights?: readonly TenantControllerInsight[];
  matchEdges?: readonly TenantFounderMatchEdge[];
  mentorMatches?: readonly TenantMentorMatchEdge[];
  automationRequests?: readonly OperatorAutomationRequest[];
  intakeReviews?: readonly AcceleratorPortalIntakeReviewRecord[];
  mentorRecommendations?: readonly AcceleratorMentorAssignmentRecommendationRecord[];
  founderCampaignTemplates?: readonly FounderNotificationCampaignTemplateRecord[];
  founderCampaignRuns?: readonly FounderNotificationCampaignRunSummary[];
  onboardingState?: OnboardingState | null;
  productConfig?: ResolvedAcceleratorTenantProductConfig | null;
  notificationPreset?: AcceleratorNotificationPreset | null;
  adminSettings?: AcceleratorAdminSettings | null;
  viewer?: ResolvedAcceleratorPortfolioViewer | null;
  now?: Date;
}) : OperatorWorkspaceSnapshot {
  const now = args.now ?? new Date();
  const adminSettings = args.adminSettings ?? null;
  const projectedIndex = projectTenantPortfolioIndexForViewer({
    index: args.index,
    viewer: args.viewer,
  }).index;
  const mentorProfiles = (args.mentors ?? []).map((mentor) => mapAcceleratorMentorToTenantMentorProfile(mentor));
  const insights = args.insights ?? buildTenantCohortInsights({
    index: projectedIndex,
  });
  const rawMatchEdges = args.matchEdges ?? buildTenantFounderMatchEdges({
    index: projectedIndex,
    settings: adminSettings,
    founderHistoryByPortalId: args.founderHistoryByPortalId,
  });
  const matchEdges = adminSettings
    ? filterFounderMatchEdgesByAcceleratorAdminSettings(rawMatchEdges, adminSettings)
    : rawMatchEdges;
  const rawMentorMatches = args.mentorMatches ?? buildTenantMentorMatchEdges({
    index: projectedIndex,
    mentors: mentorProfiles,
    settings: adminSettings,
  });
  const mentorMatches = adminSettings
    ? filterMentorMatchEdgesByAcceleratorAdminSettings(rawMentorMatches, adminSettings)
    : rawMentorMatches;
  const rawRecommendations = args.recommendations ?? buildTenantControllerRecommendations({
    index: projectedIndex,
    mentors: mentorProfiles,
    insights,
    matchEdges,
    mentorMatches,
    settings: adminSettings,
  });
  const recommendations = adminSettings
    ? filterAcceleratorRecommendationsByAdminSettings(rawRecommendations, adminSettings)
    : rawRecommendations;
  const founderDetailMap = buildFounderDetailMap({
    index: projectedIndex,
    portals: args.portals.map((portal) => ({
      ...portal,
      proposalProjections: args.proposalProjectionsByPortalId?.get(portal.id) ?? [],
    })),
    recommendations,
    insights,
    matchEdges,
    mentors: args.mentors,
    mentorAssignments: args.mentorAssignments,
    mentorMatches,
    founderHistoryByPortalId: args.founderHistoryByPortalId,
    recordSnapshotsByPortalId: args.recordSnapshotsByPortalId,
    viewer: args.viewer,
  });
  const activityByPortalId = buildActivityMap({
    founderDetailsByPortalId: founderDetailMap,
    events: args.events ?? [],
  });
  const lowSignalPortalIds = new Set<string>(
    collectLowSignalTenantPortfolioIndexRecords(projectedIndex).map((record) => record.portalId),
  );
  const staleSignalsByPortalId = new Map(
    (args.staleSignals ?? []).map((signal) => [signal.portalId, signal] as const),
  );
  const discordEligibilityByPortalId = new Map(
    args.portals.map((portal) => [portal.id, {
      update_request: resolveDiscordFounderCampaignRecipientFromPublishedState({
        purpose: "update_request",
        portalId: portal.id,
        portalSlug: portal.slug,
        publishedState: portal.portalState,
      }),
      context_refresh: resolveDiscordFounderCampaignRecipientFromPublishedState({
        purpose: "context_refresh",
        portalId: portal.id,
        portalSlug: portal.slug,
        publishedState: portal.portalState,
      }),
      stale_profile_nudge: resolveDiscordFounderCampaignRecipientFromPublishedState({
        purpose: "stale_profile_nudge",
        portalId: portal.id,
        portalSlug: portal.slug,
        publishedState: portal.portalState,
      }),
      portal_ready: resolveDiscordFounderCampaignRecipientFromPublishedState({
        purpose: "portal_ready",
        portalId: portal.id,
        portalSlug: portal.slug,
        publishedState: portal.portalState,
      }),
    }] as const),
  );

  const founderDetails = projectedIndex.records.map((record) => {
    const detail = founderDetailMap.get(record.portalId);
    const activity = activityByPortalId.get(record.portalId) ?? [];
    const attentionReasons = buildAttentionReasons({
      now,
      record,
      detail: detail ?? {
        proposals: [],
        recommendations: [],
        matchEdges: [],
        widgetHealth: [],
      },
      staleSignal: staleSignalsByPortalId.get(record.portalId) ?? null,
      lowSignalPortalIds,
      staleThresholdMs: 45 * 24 * 60 * 60 * 1000,
      activity,
    });

    return {
      portalId: record.portalId,
      portalSlug: record.portalSlug,
      portalShareToken: detail?.portalShareToken ?? null,
      founderName: record.founderName,
      founderEmail: record.founderEmail,
      startupName: record.startupName,
      headline: record.headline,
      stage: record.stage,
      founderLocation: record.founderLocation,
      founderBio: record.founderBio,
      readinessScore: record.readinessScore,
      readinessLabel: record.readinessLabel,
      record,
      recordSnapshot: detail?.recordSnapshot ?? null,
      historySummary: detail?.founderHistory?.summary ?? null,
      recentChanges: detail?.founderHistory?.recentChanges ?? [],
      historyTimelinePreview: detail?.founderHistory?.timeline.slice(0, 6) ?? [],
      historyDepthScore: detail?.founderHistory?.historyDepthScore ?? null,
      attentionReasons,
      widgetHealth: detail?.widgetHealth ?? [],
      latestActivity: activity,
      proposals: detail?.proposals ?? [],
      recommendations: detail?.recommendations ?? [],
      insights: detail?.insights ?? [],
      matchEdges: detail?.matchEdges ?? [],
      mentorAssignments: detail?.mentorAssignments ?? [],
      mentorMatches: detail?.mentorMatches ?? [],
    } satisfies OperatorWorkspaceFounderDetail;
  }).sort(compareFounderDetails);

  const records = founderDetails.map((detail) => {
    const pendingProposalCount = countPendingProposals(detail.proposals);
    return {
      portalId: detail.portalId,
      portalSlug: detail.portalSlug,
      founderName: detail.founderName,
      startupName: detail.startupName,
      founderEmail: detail.founderEmail,
      status: deriveWorkspaceStatus(detail.attentionReasons, pendingProposalCount),
      lastActivityAt: detail.latestActivity[0]?.at ?? detail.record.lastActivityAt ?? detail.record.updatedAt ?? null,
      readinessScore: detail.readinessScore,
      readinessLabel: detail.readinessLabel,
      attentionReasons: detail.attentionReasons,
      pendingProposalCount,
    } satisfies OperatorWorkspaceRecord;
  }).sort(compareWorkspaceRecords);

  return {
    tenantId: projectedIndex.tenant.id,
    tenantName: projectedIndex.tenant.name,
    tenantSlug: projectedIndex.tenant.slug,
    tenantHostname: projectedIndex.tenant.hostname,
    productConfig: args.productConfig
      ? {
          presetKey: args.productConfig.presetKey,
          widgetSetKey: args.productConfig.widgetSetKey,
          intakeMappingProfileKey: args.productConfig.intakeMappingProfileKey,
          notificationPresetKey: args.productConfig.notificationPresetKey,
          publicRouteStyle: args.productConfig.publicRouteStyle,
        }
      : null,
    generatedAt: args.now?.toISOString() ?? projectedIndex.generatedAt ?? null,
    analyticsSummary: null,
    onboardingState: args.onboardingState ?? null,
    index: projectedIndex,
    records,
    reviewTasks: buildReviewTasks({
      founderDetails,
      automationRequests: args.automationRequests,
      intakeReviews: args.intakeReviews,
      mentorRecommendations: args.mentorRecommendations,
    }),
    resolvedReviewTasks: buildResolvedReviewTasks({
      automationRequests: args.automationRequests,
      founderDetails,
      intakeReviews: args.intakeReviews,
      mentorRecommendations: args.mentorRecommendations,
    }),
    intakeReviews: args.intakeReviews ?? [],
    mentorAssignmentRecommendations: args.mentorRecommendations ?? [],
    recommendations,
    insights,
    matchEdges,
    mentors: buildWorkspaceMentors({
      mentors: args.mentors ?? [],
      assignments: args.mentorAssignments ?? [],
    }),
    mentorAssignments: buildWorkspaceMentorAssignments({
      assignments: args.mentorAssignments ?? [],
      index: projectedIndex,
      mentorsById: new Map((args.mentors ?? []).map((mentor) => [mentor.id, mentor] as const)),
    }),
    mentorMatches: founderDetails.flatMap((detail) => detail.mentorMatches).sort(compareFounderMentorMatches),
    founderDetails,
    pendingFounderResponses: buildPendingFounderResponses({
      events: args.events ?? [],
      founderDetails,
    }),
    campaignSegments: buildCampaignSegments({
      index: projectedIndex,
      recommendations,
      staleSignals: args.staleSignals,
      settings: adminSettings,
    }),
    campaignStudio: buildFounderCampaignConsoleData({
      index: projectedIndex,
      recommendations,
      staleSignals: args.staleSignals,
      notificationPreset: args.notificationPreset ?? null,
      settings: adminSettings,
      templates: args.founderCampaignTemplates,
      recentRuns: args.founderCampaignRuns,
      discordEligibilityByPortalId,
    }),
    connectionSummary: null,
    rolloutSummary: null,
  };
}

export function buildAcceleratorOnboardingSetupSnapshot(args: {
  founderDetails: readonly OperatorWorkspaceFounderDetail[];
  mentorAssignments: readonly OperatorWorkspaceMentorAssignment[];
  mentors: readonly OperatorWorkspaceMentor[];
  records: readonly OperatorWorkspaceRecord[];
}): AcceleratorOnboardingSetupSnapshot {
  const founderDetailByPortalId = new Map(
    args.founderDetails.map((detail) => [detail.portalId, detail] as const),
  );
  const assignmentsByPortalId = new Map<string, OperatorWorkspaceMentorAssignment[]>();

  for (const assignment of args.mentorAssignments) {
    const bucket = assignmentsByPortalId.get(assignment.portalId) ?? [];
    bucket.push(assignment);
    assignmentsByPortalId.set(assignment.portalId, bucket);
  }

  return {
    founders: args.records.map((record) => {
      const detail = founderDetailByPortalId.get(record.portalId);
      const assignments = assignmentsByPortalId.get(record.portalId) ?? [];

      return {
        portalId: record.portalId,
        founderName: record.founderName,
        founderEmail: record.founderEmail,
        startupName: record.startupName,
        stage: detail?.stage ?? null,
        status: record.status,
        readinessLabel: record.readinessLabel,
        assignmentCount: assignments.length,
        assignedMentorNames: assignments.map((assignment) => assignment.mentorName),
      } satisfies AcceleratorOnboardingFounderRosterRecord;
    }),
    mentors: args.mentors,
    mentorAssignments: args.mentorAssignments,
  };
}

export function listOperatorAttentionQueue(snapshot: OperatorWorkspaceSnapshot) {
  return [...snapshot.records].sort(compareWorkspaceRecords);
}

export function getOperatorWorkspaceFounderDetail(args: {
  snapshot: OperatorWorkspaceSnapshot;
  portalId: string;
}) {
  return args.snapshot.founderDetails.find((detail) => detail.portalId === args.portalId) ?? null;
}

export function listOperatorReviewTasks(snapshot: OperatorWorkspaceSnapshot) {
  return [...snapshot.reviewTasks].sort(compareReviewTasks);
}

export function listOperatorResolvedReviewTasks(snapshot: OperatorWorkspaceSnapshot) {
  return [...snapshot.resolvedReviewTasks].sort(compareResolvedReviewTasks);
}

export function listOperatorCampaignSegments(snapshot: OperatorWorkspaceSnapshot) {
  return [...snapshot.campaignSegments].sort(compareCampaignSegments);
}

export function listOperatorWorkspaceEventTypes() {
  return [...OPERATOR_WORKSPACE_ACTIVITY_EVENT_TYPES];
}
