import { findFounderQuestionnaireDraft, findFounderQuestionnaireResponse } from "@/lib/accelerator/questionnaires";
import { isPortfolioContextScopePublishable, truncatePortfolioCopy, type FounderQuestionnaireDraft, type FounderQuestionnaireResponse, type PortfolioContextSubmission, type PortfolioEnrichmentProposal, type PortfolioFounderRequest, type PortfolioFounderRequestStatus } from "@/lib/accelerator/portfolio/schema";
import { resolveFounderRequestLifecycleState } from "@/lib/public-runtime/contracts/request-lifecycle-state";
import { asRecord, readString, type FounderPortalEventRow } from "./founder-portal-session-shared";
import { isDeliveryBackedPortalRequest, isLegacyFounderRequestEventType, readRequestCampaignId, readRequestTargetWidgetId, requestDescriptorForEvent, resolveRequestDescription, resolveRequestDueAt, resolveRequestQuestionnaire, resolveRequestTitle } from "./founder-portal-session-request-descriptors";

function readFounderHelpRequestStatus(value: unknown): PortfolioFounderRequestStatus {
  return value === "review_needed" || value === "done"
    ? value
    : value === "requested" || value === "due"
      ? "submitted"
      : "submitted";
}

function compareFounderRequests(left: PortfolioFounderRequest, right: PortfolioFounderRequest) {
  const statusRank: Record<PortfolioFounderRequestStatus, number> = { review_needed: 0, due: 1, requested: 2, submitted: 3, done: 4 };
  const leftDue = left.dueAt ? Date.parse(left.dueAt) : Number.POSITIVE_INFINITY;
  const rightDue = right.dueAt ? Date.parse(right.dueAt) : Number.POSITIVE_INFINITY;
  const leftCreated = left.createdAt ? Date.parse(left.createdAt) : 0;
  const rightCreated = right.createdAt ? Date.parse(right.createdAt) : 0;
  return statusRank[left.status] - statusRank[right.status]
    || leftDue - rightDue
    || rightCreated - leftCreated
    || left.title.localeCompare(right.title)
    || left.id.localeCompare(right.id);
}

function collectRequestIdsWithExplicitMatches(args: {
  submissions: readonly PortfolioContextSubmission[];
  proposals: readonly PortfolioEnrichmentProposal[];
}) {
  const requestIds = new Set<string>();
  for (const submission of args.submissions) {
    const requestId = readString(submission.metadata?.requestId);
    if (requestId) requestIds.add(requestId);
  }
  for (const proposal of args.proposals) {
    const requestId = readString(proposal.metadata?.requestId);
    if (requestId) requestIds.add(requestId);
  }
  return requestIds;
}

function buildDeliveryBackedCampaignIds(events: readonly FounderPortalEventRow[]) {
  return new Set(
    events
      .map((event) => ({ eventType: event.eventType, payload: asRecord(event.payload) }))
      .filter((event) => event.eventType === "founder_notification_delivery_sent" && isDeliveryBackedPortalRequest(event.payload))
      .map((event) => readRequestCampaignId(event.payload))
      .filter((campaignId): campaignId is string => Boolean(campaignId)),
  );
}

function matchSubmissionForRequest(args: {
  eventId: string;
  createdAt: string;
  campaignId: string | null;
  targetWidgetId: PortfolioFounderRequest["targetWidgetId"];
  submissions: readonly PortfolioContextSubmission[];
  requestIdsWithExplicitMatches: ReadonlySet<string>;
  matchedSubmissionIds: Set<string>;
}) {
  const directSubmission = args.submissions.find((submission) => (
    readString(submission.metadata?.requestId) === args.eventId
    || (args.campaignId !== null && readString(submission.metadata?.campaignId) === args.campaignId)
  )) ?? null;
  return directSubmission ?? (
    args.requestIdsWithExplicitMatches.has(args.eventId)
      ? null
      : args.submissions.find((submission) => (
          !args.matchedSubmissionIds.has(submission.id)
          && new Date(submission.createdAt).getTime() >= new Date(args.createdAt).getTime()
          && (args.targetWidgetId === null || submission.widgetId === null || submission.widgetId === args.targetWidgetId)
        )) ?? null
  );
}

function matchProposalForRequest(args: {
  eventId: string;
  campaignId: string | null;
  proposals: readonly PortfolioEnrichmentProposal[];
  proposalBySubmissionId: ReadonlyMap<string, PortfolioEnrichmentProposal>;
  matchedSubmission: PortfolioContextSubmission | null;
}) {
  const directProposal = args.proposals.find((proposal) => (
    readString(proposal.metadata?.requestId) === args.eventId
    || (args.campaignId !== null && readString(proposal.metadata?.campaignId) === args.campaignId)
  )) ?? null;
  return directProposal ?? (args.matchedSubmission?.id ? args.proposalBySubmissionId.get(args.matchedSubmission.id) ?? null : null);
}

function buildRequestFromEvent(args: {
  event: FounderPortalEventRow;
  submissions: readonly PortfolioContextSubmission[];
  proposals: readonly PortfolioEnrichmentProposal[];
  proposalBySubmissionId: ReadonlyMap<string, PortfolioEnrichmentProposal>;
  requestIdsWithExplicitMatches: ReadonlySet<string>;
  matchedSubmissionIds: Set<string>;
  matchedProposalIds: Set<string>;
  deliveryBackedCampaignIds: ReadonlySet<string>;
  questionnaireDrafts: readonly FounderQuestionnaireDraft[];
  questionnaireResponses: readonly FounderQuestionnaireResponse[];
  now: number;
}) {
  const createdAt = readString(args.event.createdAt);
  const payload = asRecord(args.event.payload);
  const campaignId = readRequestCampaignId(payload);
  if (isLegacyFounderRequestEventType(args.event.eventType) && campaignId && args.deliveryBackedCampaignIds.has(campaignId)) return null;
  if (args.event.eventType === "founder_notification_delivery_sent" && !isDeliveryBackedPortalRequest(payload)) return null;
  const descriptor = requestDescriptorForEvent({ eventType: args.event.eventType, payload });
  if (!descriptor || !createdAt) return null;
  const questionnaire = resolveRequestQuestionnaire(payload);
  const latestQuestionnaireDraft = questionnaire
    ? findFounderQuestionnaireDraft({ drafts: args.questionnaireDrafts, requestId: args.event.id, questionnaireId: questionnaire.id })
      ?? findFounderQuestionnaireDraft({ drafts: args.questionnaireDrafts, campaignId, questionnaireId: questionnaire.id })
    : null;
  const latestQuestionnaireResponse = questionnaire
    ? findFounderQuestionnaireResponse({ responses: args.questionnaireResponses, requestId: args.event.id, questionnaireId: questionnaire.id })
      ?? findFounderQuestionnaireResponse({ responses: args.questionnaireResponses, campaignId, questionnaireId: questionnaire.id })
    : null;
  const targetWidgetId = readRequestTargetWidgetId(payload);
  const matchedSubmission = matchSubmissionForRequest({
    eventId: args.event.id,
    createdAt,
    campaignId,
    targetWidgetId,
    submissions: args.submissions,
    requestIdsWithExplicitMatches: args.requestIdsWithExplicitMatches,
    matchedSubmissionIds: args.matchedSubmissionIds,
  });
  const matchedProposal = matchProposalForRequest({
    eventId: args.event.id,
    campaignId,
    proposals: args.proposals,
    proposalBySubmissionId: args.proposalBySubmissionId,
    matchedSubmission,
  });
  if (matchedSubmission) args.matchedSubmissionIds.add(matchedSubmission.id);
  if (matchedProposal) args.matchedProposalIds.add(matchedProposal.id);
  if (descriptor.purpose === "founder_help_request") {
    const linkedRequestId = readString(payload.requestId);
    return {
      id: linkedRequestId ?? args.event.id,
      campaignId,
      questionnaireId: questionnaire?.id ?? null,
      purpose: descriptor.purpose,
      title: resolveRequestTitle({ payload, fallback: descriptor.title }),
      description: resolveRequestDescription({ payload, fallback: descriptor.description }),
      status: readFounderHelpRequestStatus(payload.status),
      createdAt,
      dueAt: null,
      targetWidgetId,
      suggestedKind: descriptor.suggestedKind,
      suggestedVisibilityScope: descriptor.suggestedVisibilityScope,
      requestEventType: args.event.eventType,
      rationale: readString(payload.rationale),
      submissionId: matchedSubmission?.id ?? null,
      proposalId: matchedProposal?.id ?? null,
      questionnaire,
      latestQuestionnaireDraft,
      latestQuestionnaireResponse,
    } satisfies PortfolioFounderRequest;
  }
  const lifecycle = resolveFounderRequestLifecycleState({
    purpose: descriptor.purpose,
    dueAt: resolveRequestDueAt({ createdAt, payload, descriptor }),
    latestQuestionnaireResponse,
    matchedSubmissionId: matchedSubmission?.id ?? null,
    publishableProposalStatus: matchedProposal && isPortfolioContextScopePublishable(matchedProposal.metadata?.visibilityScope) ? matchedProposal.status : null,
    now: args.now,
  });
  return {
    id: args.event.id,
    campaignId,
    questionnaireId: questionnaire?.id ?? null,
    purpose: descriptor.purpose,
    title: resolveRequestTitle({ payload, fallback: descriptor.title }),
    description: resolveRequestDescription({ payload, fallback: descriptor.description }),
    status: lifecycle.status,
    createdAt,
    dueAt: lifecycle.dueAt,
    targetWidgetId,
    suggestedKind: descriptor.suggestedKind,
    suggestedVisibilityScope: descriptor.suggestedVisibilityScope,
    requestEventType: args.event.eventType,
    rationale: readString(payload.rationale),
    submissionId: matchedSubmission?.id ?? null,
    proposalId: matchedProposal?.id ?? null,
    questionnaire,
    latestQuestionnaireDraft,
    latestQuestionnaireResponse,
  } satisfies PortfolioFounderRequest;
}

function buildActiveProposalRequest(args: {
  activeProposal: PortfolioEnrichmentProposal | null;
  activeContextSubmission: PortfolioContextSubmission | null;
  matchedProposalIds: ReadonlySet<string>;
}) {
  if (!args.activeProposal || args.matchedProposalIds.has(args.activeProposal.id) || !isPortfolioContextScopePublishable(args.activeProposal.metadata?.visibilityScope)) {
    return null;
  }
  return {
    id: `proposal:${args.activeProposal.id}`,
    campaignId: readString(args.activeProposal.metadata?.campaignId),
    purpose: "proposal_review",
    title: "Review pending profile update",
    description: truncatePortfolioCopy(args.activeProposal.activitySummary ?? args.activeProposal.summary, 140) || "Confirm the draft before it changes your founder-facing portal.",
    status: args.activeProposal.status === "confirmed" ? "done" : "review_needed",
    createdAt: args.activeProposal.createdAt,
    dueAt: null,
    targetWidgetId: args.activeProposal.widgetIds[0] ?? args.activeContextSubmission?.widgetId ?? null,
    suggestedKind: args.activeProposal.inputKind,
    suggestedVisibilityScope: "publishable_to_portal",
    requestEventType: null,
    rationale: null,
    submissionId: args.activeContextSubmission?.id ?? args.activeProposal.sourceSubmissionId ?? null,
    proposalId: args.activeProposal.id,
    questionnaireId: null,
    questionnaire: null,
    latestQuestionnaireDraft: null,
    latestQuestionnaireResponse: null,
  } satisfies PortfolioFounderRequest;
}

export function buildFounderRequestInbox(args: {
  events: readonly FounderPortalEventRow[];
  proposals: readonly PortfolioEnrichmentProposal[];
  submissions: readonly PortfolioContextSubmission[];
  questionnaireDrafts: readonly FounderQuestionnaireDraft[];
  questionnaireResponses: readonly FounderQuestionnaireResponse[];
  activeProposal: PortfolioEnrichmentProposal | null;
  activeContextSubmission: PortfolioContextSubmission | null;
}): PortfolioFounderRequest[] {
  const submissions = [...args.submissions].sort((left, right) => new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime());
  const proposals = [...args.proposals].sort((left, right) => new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime());
  const proposalBySubmissionId = new Map(proposals.filter((proposal) => proposal.sourceSubmissionId).map((proposal) => [proposal.sourceSubmissionId as string, proposal] as const));
  const requestIdsWithExplicitMatches = collectRequestIdsWithExplicitMatches({ submissions, proposals });
  const matchedSubmissionIds = new Set<string>();
  const matchedProposalIds = new Set<string>();
  const deliveryBackedCampaignIds = buildDeliveryBackedCampaignIds(args.events);
  const now = Date.now();
  const requestItems = args.events.flatMap((event) => {
    const request = buildRequestFromEvent({
      event,
      submissions,
      proposals,
      proposalBySubmissionId,
      requestIdsWithExplicitMatches,
      matchedSubmissionIds,
      matchedProposalIds,
      deliveryBackedCampaignIds,
      questionnaireDrafts: args.questionnaireDrafts,
      questionnaireResponses: args.questionnaireResponses,
      now,
    });

    return request ? [request] : [];
  });
  const activeProposalRequest = buildActiveProposalRequest({
    activeProposal: args.activeProposal,
    activeContextSubmission: args.activeContextSubmission,
    matchedProposalIds,
  });
  if (activeProposalRequest) requestItems.push(activeProposalRequest);
  return requestItems.sort(compareFounderRequests);
}
