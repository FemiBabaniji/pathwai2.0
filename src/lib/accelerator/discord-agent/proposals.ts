import type { AdminDb } from "@/lib/supabase/admin";
import {
  buildFounderProfileDraft,
  FOUNDER_WIDGET_DRAFT_KEYS,
  summarizeFounderWidgetLabel,
  type FounderEditableWidgetId,
  type FounderProfileDraft,
} from "@/lib/accelerator/founder-profile-draft";
import {
  FOUNDER_NOTIFICATION_CAMPAIGN_EVENT_TYPES,
  type FounderNotificationCampaignPurpose,
} from "@/lib/accelerator/notifications/founder-campaigns";
import {
  applyPortfolioContextualizationState,
  buildPortfolioContextSubmission,
} from "@/lib/accelerator/portfolio/contextualization";
import { truncatePortfolioCopy } from "@/lib/accelerator/portfolio/schema";
import type {
  PortfolioContextSubmission,
  PortfolioContextVisibilityScope,
  PortfolioEnrichmentProposal,
  PortfolioEnrichmentProposalChange,
  PortfolioFounderRequest,
} from "@/lib/accelerator/portfolio/schema";
import { dispatchFounderQuestionnaireSubmission } from "@/lib/accelerator/portfolio/dispatch-founder-questionnaire-submission";
import {
  parseFounderQuestionnaireReply,
  prepareFounderQuestionnaireSubmission,
} from "@/lib/accelerator/questionnaires";
import { applyAtomicAcceleratorPortalMutation } from "@/lib/accelerator/portfolio/apply-atomic-accelerator-portal-mutation";
import { FOUNDER_DRAFT_KEY_TO_CANONICAL_PATHS } from "@/lib/accelerator/portfolio/reducer";
import type { AcceleratorPortalContext } from "@/lib/accelerator/update-packet/service";
import {
  buildUpdatedAcceleratorPortalStateWriteBundle,
  loadAcceleratorPortalContext,
} from "@/lib/accelerator/update-packet/service";
import {
  buildProposalTrustPolicyAuditContext,
  resolvePortfolioProposalApprovalRequirement,
} from "@/lib/accelerator/trust-policy";
import type { DiscordWebhookInstallationResolution } from "@/lib/accelerator/discord-agent/resolve-installation";
import {
  buildDiscordCreateMessagePayload,
  type DiscordCreateMessagePayload,
} from "@/lib/accelerator/discord-agent/format";
import {
  classifyDiscordCampaignReply,
  describeDiscordExtractedDraftKeys,
  extractDiscordFounderUpdate,
  type DiscordCampaignReplyClassification,
  type DiscordFounderUpdateExtraction,
} from "@/lib/accelerator/discord-agent/extract-update";
import {
  resolveDiscordFounderReplyContext,
  type DiscordFounderReplyContext,
} from "@/lib/accelerator/discord-agent/reply-context";
import {
  recordDiscordAgentInspectorEvent,
  type DiscordAgentInspectorEventType,
} from "@/lib/accelerator/discord-agent/inspector";

type ReadyDiscordInstallation = Extract<DiscordWebhookInstallationResolution, { status: "ready" }>;
type DraftKey = keyof FounderProfileDraft;

type DiscordReplyMessageLike = {
  id: string;
  channel_id: string;
  guild_id?: string;
  content: string;
  timestamp: string;
  author: {
    id: string;
    username: string;
  };
  message_reference?: {
    message_id?: string;
    channel_id?: string;
    guild_id?: string;
  };
  referenced_message?: {
    id?: string;
  } | null;
};

type DiscordProposalDispatchResult = {
  submission: PortfolioContextSubmission;
  proposal: PortfolioEnrichmentProposal;
  portalState: unknown;
  updatedAt: string;
  submissionEventId: string | null;
  proposalEventId: string | null;
};

export type DiscordCampaignReplyHandleResult =
  | {
      handled: false;
    }
  | {
      handled: true;
      outcome:
        | "proposal_created"
        | "clarification_requested"
        | "duplicate"
        | "blocked"
        | "unsupported"
        | "error";
      audit: Record<string, unknown>;
      submissionId?: string | null;
      proposalId?: string | null;
    };

const DISCORD_API_BASE = "https://discord.com/api/v10";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function unique<T>(values: readonly T[]) {
  return [...new Set(values)];
}

function normalizeStringValue(value: string | null | undefined) {
  const normalized = value?.trim() ?? "";
  return normalized.length > 0 ? normalized : null;
}

function draftValueChanged(previousValue: string, nextValue: string) {
  return normalizeStringValue(previousValue) !== normalizeStringValue(nextValue);
}

function readDiscordReplySourceMessageId(value: unknown) {
  return readString(asRecord(asRecord(value).discordReply).sourceMessageId);
}

function isFounderEditableWidgetId(value: unknown): value is FounderEditableWidgetId {
  return value === "founder_identity"
    || value === "metric_strip"
    || value === "founder_snapshot"
    || value === "venture_summary"
    || value === "program_goals"
    || value === "open_to"
    || value === "contact";
}

function resolveDraftKeyWidgetIds(draftKey: DraftKey) {
  if (!(Object.keys(FOUNDER_DRAFT_KEY_TO_CANONICAL_PATHS) as DraftKey[]).includes(draftKey)) {
    return [] as FounderEditableWidgetId[];
  }

  return unique(
    (Object.keys(FOUNDER_WIDGET_DRAFT_KEYS) as FounderEditableWidgetId[]).filter((widgetId) => (
      FOUNDER_WIDGET_DRAFT_KEYS[widgetId].includes(draftKey)
    )),
  );
}

function resolveWidgetIdsForDraftKeys(draftKeys: readonly DraftKey[]) {
  const widgetIds = draftKeys.flatMap((draftKey) => resolveDraftKeyWidgetIds(draftKey));
  return unique(widgetIds);
}

function buildRequestEventType(purpose: FounderNotificationCampaignPurpose) {
  switch (purpose) {
    case "context_refresh":
      return FOUNDER_NOTIFICATION_CAMPAIGN_EVENT_TYPES.CONTEXT_REFRESH_REQUESTED;
    case "stale_profile_nudge":
      return FOUNDER_NOTIFICATION_CAMPAIGN_EVENT_TYPES.SPARSE_PROFILE_NUDGE_REQUESTED;
    case "update_request":
      return FOUNDER_NOTIFICATION_CAMPAIGN_EVENT_TYPES.BULK_UPDATE_REQUESTED;
    default:
      return null;
  }
}

function buildDiscordReplyMetadata(args: {
  replyContext: DiscordFounderReplyContext;
  visibilityScope: PortfolioContextVisibilityScope;
  blockedDraftKeys: readonly DraftKey[];
  classification: DiscordCampaignReplyClassification;
  extraction: DiscordFounderUpdateExtraction;
}) {
  return {
    source: "discord_agent_campaign_reply",
    sourceLabel: "Discord founder reply",
    sourceTrustTier: "ai_inferred_unconfirmed",
    visibilityScope: args.visibilityScope,
    campaignId: args.replyContext.campaignId,
    requestPurpose: args.replyContext.campaignPurpose,
    requestTitle: args.replyContext.subject,
    requestEventType: buildRequestEventType(args.replyContext.campaignPurpose),
    discordReply: {
      deliveryId: args.replyContext.deliveryId,
      notificationKey: args.replyContext.notificationKey,
      sourceMessageId: args.replyContext.sourceMessageId,
      replyToMessageId: args.replyContext.replyToMessageId,
      sourceUserId: args.replyContext.sourceUserId,
      sourceUsername: args.replyContext.sourceUsername,
      discordChannelId: args.replyContext.channelId,
      discordGuildId: args.replyContext.guildId,
      expectedDiscordUserId: args.replyContext.expectedDiscordUserId,
    },
    extractionSummary: args.extraction.summary,
    blockedDraftKeys: [...args.blockedDraftKeys],
    classification: {
      outcome: args.classification.outcome,
      reason: args.classification.reason,
      suggestedWidgetId: args.classification.suggestedWidgetId,
    },
  } satisfies Record<string, unknown>;
}

function buildProposalSummary(args: {
  widgetIds: readonly FounderEditableWidgetId[];
  changeCount: number;
}) {
  if (args.changeCount === 0) {
    return "No new founder profile changes were extracted from this Discord reply.";
  }

  if (args.widgetIds.length === 1) {
    return `${summarizeFounderWidgetLabel(args.widgetIds[0])} proposal created from a Discord founder reply.`;
  }

  if (args.widgetIds.length > 1) {
    return `${args.widgetIds.length} widget updates were proposed from a Discord founder reply.`;
  }

  return "Founder update proposal created from a Discord reply.";
}

function buildProposalActivitySummary(text: string) {
  const summary = truncatePortfolioCopy(normalizeStringValue(text), 96);
  return summary ? `Founder replied in Discord: ${summary}` : null;
}

function buildDiscordFounderProposal(args: {
  portalId: string;
  submission: PortfolioContextSubmission;
  currentDraft: FounderProfileDraft;
  extraction: DiscordFounderUpdateExtraction;
  metadata: Record<string, unknown>;
}) : PortfolioEnrichmentProposal {
  const changeEntries = Object.entries(args.extraction.updates)
    .flatMap(([draftKey, proposedValue]) => (
      typeof proposedValue === "string"
        ? [[draftKey as DraftKey, proposedValue] as const]
        : []
    ))
    .sort(([left], [right]) => left.localeCompare(right));

  const changes = changeEntries.flatMap(([draftKey, proposedValue]) => {
    const previousValue = args.currentDraft[draftKey];
    const previousText = typeof previousValue === "string" ? previousValue : null;
    if (!draftValueChanged(previousText ?? "", proposedValue)) {
      return [] as PortfolioEnrichmentProposalChange[];
    }

    return (FOUNDER_DRAFT_KEY_TO_CANONICAL_PATHS[draftKey] ?? []).map((canonicalPath) => ({
      draftKey,
      canonicalPath,
      widgetId: resolveWidgetIdsForDraftKeys([draftKey])[0] ?? args.submission.widgetId ?? null,
      previousValue: normalizeStringValue(previousText),
      proposedValue: normalizeStringValue(proposedValue),
    } satisfies PortfolioEnrichmentProposalChange));
  });

  const widgetIds = unique([
    ...(args.submission.widgetId ? [args.submission.widgetId] : []),
    ...resolveWidgetIdsForDraftKeys(changeEntries.map(([draftKey]) => draftKey)),
  ]).filter(isFounderEditableWidgetId);

  return {
    id: crypto.randomUUID(),
    portalId: args.portalId,
    widgetIds,
    sourceSubmissionId: args.submission.id,
    summary: buildProposalSummary({
      widgetIds,
      changeCount: changes.length,
    }),
    inputKind: "update",
    activitySummary: buildProposalActivitySummary(args.submission.text ?? ""),
    changes,
    status: "proposed",
    provider: process.env.OPENAI_API_KEY
      ? "openai"
      : process.env.ANTHROPIC_API_KEY
        ? "anthropic"
        : null,
    model: process.env.OPENAI_PORTAL_ASSISTANT_MODEL || process.env.OPENAI_DEFAULT_MODEL || null,
    metadata: args.metadata,
    createdAt: args.submission.createdAt,
    confirmedAt: null,
  };
}

function findExistingDiscordSubmission(args: {
  context: AcceleratorPortalContext;
  sourceMessageId: string;
}) {
  return (args.context.snapshot.portfolioState?.contextSubmissions ?? []).find((submission) => (
    readDiscordReplySourceMessageId(submission.metadata) === args.sourceMessageId
  )) ?? null;
}

function findExistingDiscordQuestionnaireResponse(args: {
  context: AcceleratorPortalContext;
  sourceMessageId: string;
}) {
  return (args.context.snapshot.acceleratorDataPack.questionnaires?.responses ?? []).find((response) => (
    readDiscordReplySourceMessageId(response.metadata) === args.sourceMessageId
  )) ?? null;
}

async function findExistingDiscordQuestionnaireEventResponse(args: {
  db: AdminDb;
  portalId: string;
  sourceMessageId: string;
}) {
  const { data, error } = await args.db
    .from("engagement_events")
    .select("id, payload, created_at")
    .eq("engagement_id", args.portalId)
    .eq("event_type", "founder_questionnaire_submitted")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message || "Failed to load Discord questionnaire response history");
  }

  const rows = Array.isArray(data) ? data as Array<Record<string, unknown>> : [];
  const match = rows.find((row) => (
    readDiscordReplySourceMessageId(asRecord(row.payload).metadata) === args.sourceMessageId
  )) ?? null;

  if (!match) {
    return null;
  }

  const payload = asRecord(match.payload);
  return {
    id: readString(payload.responseId) ?? readString(match.id) ?? args.sourceMessageId,
  };
}

function buildDiscordQuestionnaireMetadata(args: {
  replyContext: DiscordFounderReplyContext;
}) {
  return {
    source: "discord_agent_questionnaire_reply",
    campaignId: args.replyContext.campaignId,
    requestPurpose: args.replyContext.campaignPurpose,
    requestTitle: args.replyContext.subject,
    discordReply: {
      deliveryId: args.replyContext.deliveryId,
      notificationKey: args.replyContext.notificationKey,
      sourceMessageId: args.replyContext.sourceMessageId,
      replyToMessageId: args.replyContext.replyToMessageId,
      sourceUserId: args.replyContext.sourceUserId,
      sourceUsername: args.replyContext.sourceUsername,
      discordChannelId: args.replyContext.channelId,
      discordGuildId: args.replyContext.guildId,
      expectedDiscordUserId: args.replyContext.expectedDiscordUserId,
    },
  } satisfies Record<string, unknown>;
}

function buildDiscordQuestionnaireRequest(args: {
  replyContext: DiscordFounderReplyContext;
}) : PortfolioFounderRequest {
  return {
    id: `campaign:${args.replyContext.campaignId}`,
    campaignId: args.replyContext.campaignId,
    questionnaireId: args.replyContext.questionnaire?.id ?? null,
    purpose: "update_request",
    title: args.replyContext.subject,
    description: args.replyContext.bodyText,
    status: "requested",
    createdAt: new Date().toISOString(),
    dueAt: null,
    targetWidgetId: args.replyContext.targetWidgetId,
    suggestedKind: "update",
    suggestedVisibilityScope: "publishable_to_portal",
    requestEventType: "founder_bulk_update_requested",
    rationale: args.replyContext.rationale,
    submissionId: null,
    proposalId: null,
    questionnaire: args.replyContext.questionnaire,
    latestQuestionnaireDraft: null,
    latestQuestionnaireResponse: null,
  };
}

function buildQuestionnaireAck(replyContext: DiscordFounderReplyContext) {
  return [
    "I saved those questionnaire answers and synced them to your founder portal request.",
    `Campaign: ${replyContext.subject}`,
  ].join(" ");
}

function buildQuestionnaireClarification(args: {
  replyContext: DiscordFounderReplyContext;
  validationErrors: readonly string[];
  unresolvedLines: readonly string[];
}) {
  return [
    "I found the questionnaire request, but I still need the answers in the labeled format from the original message.",
    args.validationErrors.length > 0 ? args.validationErrors.join(" ") : null,
    args.unresolvedLines.length > 0
      ? `I could not match these lines: ${args.unresolvedLines.slice(0, 3).join(" | ")}`
      : null,
    args.replyContext.actionUrl ? `You can also answer in the portal: ${args.replyContext.actionUrl}` : null,
  ].filter(Boolean).join(" ");
}

async function postDiscordCampaignReply(args: {
  channelId: string;
  payload: DiscordCreateMessagePayload;
}) {
  const botToken = process.env.DISCORD_BOT_TOKEN;
  if (!botToken) {
    return false;
  }

  const response = await fetch(`${DISCORD_API_BASE}/channels/${args.channelId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bot ${botToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args.payload),
  });

  return response.ok;
}

async function replyInDiscord(args: {
  message: DiscordReplyMessageLike;
  content: string;
}) {
  try {
    await postDiscordCampaignReply({
      channelId: args.message.channel_id,
      payload: buildDiscordCreateMessagePayload({
        content: args.content,
        replyToMessageId: args.message.id,
      }),
    });
  } catch (error) {
    console.error("Discord campaign reply: failed to post channel reply:", error);
  }
}

async function dispatchDiscordFounderProposal(args: {
  db: AdminDb;
  context: AcceleratorPortalContext;
  submission: PortfolioContextSubmission;
  proposal: PortfolioEnrichmentProposal;
}) : Promise<DiscordProposalDispatchResult> {
  const updatedAt = args.submission.createdAt;
  const trustPolicy = buildProposalTrustPolicyAuditContext({
    proposal: args.proposal,
    actorClass: "founder",
  });
  const nextPortfolioState = applyPortfolioContextualizationState({
    storedState: args.context.snapshot.portfolioState ?? null,
    submission: args.submission,
    proposal: args.proposal,
  });
  const portalStateBundle = buildUpdatedAcceleratorPortalStateWriteBundle({
    context: args.context,
    portalName: args.context.portal.name,
    updateSource: "founder_portal_update",
    portfolioState: nextPortfolioState,
  });
  const tenantId = typeof args.context.portal.tenant_id === "string"
    ? args.context.portal.tenant_id
    : null;

  if (!tenantId) {
    throw new Error("Portal tenant could not be resolved for Discord founder update reply");
  }

  const mutationResult = await applyAtomicAcceleratorPortalMutation({
    db: args.db,
    engagementId: args.context.portal.id,
    tenantId,
    portalState: portalStateBundle.portalState,
    portalStateGated: portalStateBundle.portalStateGated,
    events: [
      {
        eventType: "founder_context_submitted",
        payload: {
          submissionId: args.submission.id,
          widgetId: args.submission.widgetId ?? null,
          kind: args.submission.kind,
          text: args.submission.text ?? null,
          fileRef: args.submission.fileRef ?? null,
          metadata: args.submission.metadata ?? {},
          trustPolicy,
        },
        actorId: null,
        actorType: "system",
      },
      {
        eventType: "founder_ai_enrichment_proposed",
        payload: {
          proposalId: args.proposal.id,
          sourceSubmissionId: args.proposal.sourceSubmissionId,
          widgetIds: args.proposal.widgetIds,
          summary: args.proposal.summary,
          inputKind: args.proposal.inputKind,
          activitySummary: args.proposal.activitySummary ?? null,
          changes: args.proposal.changes,
          provider: args.proposal.provider ?? null,
          model: args.proposal.model ?? null,
          metadata: args.proposal.metadata ?? {},
          trustPolicy,
        },
        actorId: null,
        actorType: "system",
      },
    ],
    backgroundJobs: [
      {
        jobType: "accelerator.proposal.persist",
        payload: {
          tenantId,
          portalId: args.context.portal.id,
          proposalId: args.proposal.id,
          reason: "founder_ai_enrichment_proposed",
          triggerEventType: "founder_ai_enrichment_proposed",
        },
        tenantId,
        idempotencyKey: `accelerator.proposal.persist:${args.context.portal.id}:${args.proposal.id}:${updatedAt}`,
      },
      {
        jobType: "accelerator.analytics-health.refresh",
        payload: {
          tenantId,
          portalId: args.context.portal.id,
          reason: "founder_ai_enrichment_proposed",
          triggerEventType: "founder_ai_enrichment_proposed",
        },
        tenantId,
        idempotencyKey: `accelerator.analytics-health.refresh:${args.context.portal.id}:${updatedAt}:discord-reply`,
      },
    ],
  });

  return {
    submission: args.submission,
    proposal: args.proposal,
    portalState: portalStateBundle.portalState,
    updatedAt,
    submissionEventId: mutationResult.eventIds[0] ?? null,
    proposalEventId: mutationResult.eventIds[1] ?? null,
  };
}

function buildReviewAck(args: {
  replyContext: DiscordFounderReplyContext;
  proposal: PortfolioEnrichmentProposal;
}) {
  const widgetLabel = args.proposal.widgetIds[0]
    ? summarizeFounderWidgetLabel(args.proposal.widgetIds[0]).toLowerCase()
    : "your founder profile";
  const fieldLabels = describeDiscordExtractedDraftKeys(
    unique(args.proposal.changes.map((change) => change.draftKey as DraftKey)),
  );
  const requirement = resolvePortfolioProposalApprovalRequirement(args.proposal);
  const reviewLine = requirement === "operator_review_required"
    ? "Pathwai will review it before it changes your portal truth."
    : requirement === "founder_or_operator_review_required"
      ? "It is now a reviewable proposal tied to this request."
      : "It is now captured as a structured profile update proposal.";

  return [
    `I captured that as a reviewable update for ${widgetLabel}.`,
    fieldLabels.length > 0
      ? `Proposed fields: ${fieldLabels.slice(0, 3).join(", ")}${fieldLabels.length > 3 ? ", and more" : ""}.`
      : null,
    reviewLine,
    `Campaign: ${args.replyContext.subject}`,
  ].filter(Boolean).join(" ");
}

function buildBlockedReplyText(reason: "author_mismatch" | "channel_mismatch" | "guild_mismatch") {
  switch (reason) {
    case "author_mismatch":
      return "I can only record updates from the Discord member connected to this founder request.";
    case "channel_mismatch":
      return "This reply is not coming from the Discord channel linked to that founder update request.";
    case "guild_mismatch":
      return "This reply is not coming from the Discord server linked to that founder update request.";
    default:
      return "I could not safely attach this reply to the original founder update request.";
  }
}

function buildUnsupportedReplyText(replyContext: DiscordFounderReplyContext) {
  if (replyContext.campaignPurpose === "portal_ready") {
    return "That thread is attached to a portal-ready notification, not an update request. Reply to an update request or mention the BFN agent if you want networking help.";
  }

  return "I could not safely turn that reply into a structured founder update yet.";
}

function buildNoChangeReply(args: {
  replyContext: DiscordFounderReplyContext;
  extraction: DiscordFounderUpdateExtraction;
}) {
  return args.extraction.clarificationPrompt
    ?? `I found this update thread, but I still need the concrete change you want recorded for ${args.replyContext.startupName}.`;
}

function buildDiscordCampaignReplyInspectorEvent(args: {
  replyContext: DiscordFounderReplyContext;
  outcome:
    | "proposal_created"
    | "clarification_requested"
    | "duplicate"
    | "blocked"
    | "unsupported"
    | "error";
  audit: Record<string, unknown>;
  proposalId?: string | null;
  submissionId?: string | null;
}) : {
  eventType: DiscordAgentInspectorEventType;
  payload: Record<string, unknown>;
} {
  const reason = readString(args.audit.reason);
  const blockedDraftKeys = Array.isArray(args.audit.blockedDraftKeys)
    ? args.audit.blockedDraftKeys.filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    : [];
  const widgetIds = Array.isArray(args.audit.widgetIds)
    ? args.audit.widgetIds.filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    : [];
  const eventType = args.outcome === "proposal_created"
    ? "discord_agent_campaign_reply_proposal_created"
    : args.outcome === "clarification_requested"
      ? "discord_agent_campaign_reply_clarification_requested"
      : args.outcome === "duplicate"
        ? "discord_agent_campaign_reply_duplicate"
        : args.outcome === "blocked"
          ? "discord_agent_campaign_reply_blocked"
          : args.outcome === "unsupported"
            ? "discord_agent_campaign_reply_unsupported"
            : "discord_agent_campaign_reply_error";
  const summary = eventType === "discord_agent_campaign_reply_proposal_created"
    ? `Created a reviewable Discord founder update for ${args.replyContext.startupName}.`
    : eventType === "discord_agent_campaign_reply_clarification_requested"
      ? `Asked ${args.replyContext.startupName} for a clearer Discord founder update.`
      : eventType === "discord_agent_campaign_reply_duplicate"
        ? `Ignored a duplicate Discord founder reply for ${args.replyContext.startupName}.`
        : eventType === "discord_agent_campaign_reply_blocked"
          ? `Blocked a Discord founder reply for ${args.replyContext.startupName}.`
          : eventType === "discord_agent_campaign_reply_unsupported"
            ? `Marked a Discord founder reply as unsupported for ${args.replyContext.startupName}.`
            : `Discord founder reply processing failed for ${args.replyContext.startupName}.`;

  return {
    eventType,
    payload: {
      summary,
      campaignId: args.replyContext.campaignId,
      requestPurpose: args.replyContext.campaignPurpose,
      portalSlug: args.replyContext.portalSlug,
      discordChannelId: args.replyContext.channelId,
      discordGuildId: args.replyContext.guildId,
      discordUserId: args.replyContext.sourceUserId,
      sourceUsername: args.replyContext.sourceUsername,
      deliveryId: args.replyContext.deliveryId,
      notificationKey: args.replyContext.notificationKey,
      targetWidgetId: args.replyContext.targetWidgetId,
      reason,
      blockedDraftKeys,
      widgetIds,
      proposalId: args.proposalId ?? null,
      submissionId: args.submissionId ?? null,
      attentionCategory: eventType === "discord_agent_campaign_reply_clarification_requested"
        || eventType === "discord_agent_campaign_reply_error"
        ? "parse"
        : eventType === "discord_agent_campaign_reply_blocked" && reason === "author_mismatch"
          ? "identity"
          : null,
    },
  };
}

async function recordDiscordCampaignReplyInspectorEvent(args: {
  db: AdminDb;
  replyContext: DiscordFounderReplyContext;
  outcome:
    | "proposal_created"
    | "clarification_requested"
    | "duplicate"
    | "blocked"
    | "unsupported"
    | "error";
  audit: Record<string, unknown>;
  proposalId?: string | null;
  submissionId?: string | null;
}) {
  const event = buildDiscordCampaignReplyInspectorEvent(args);

  try {
    await recordDiscordAgentInspectorEvent({
      db: args.db,
      portalId: args.replyContext.portalId,
      eventType: event.eventType,
      payload: event.payload,
    });
  } catch (error) {
    console.error("Discord agent: failed to record campaign reply inspector event:", error);
  }
}

export async function maybeHandleDiscordCampaignReply(args: {
  db: AdminDb;
  installation: ReadyDiscordInstallation;
  message: DiscordReplyMessageLike;
}) : Promise<DiscordCampaignReplyHandleResult> {
  const replyResolution = await resolveDiscordFounderReplyContext({
    db: args.db,
    installation: args.installation,
    message: args.message,
  });

  if (replyResolution.status === "none") {
    return { handled: false };
  }

  if (replyResolution.status === "blocked") {
    const content = buildBlockedReplyText(replyResolution.reason);
    await replyInDiscord({
      message: args.message,
      content,
    });
    const result = {
      handled: true as const,
      outcome: "blocked" as const,
      audit: {
        outcome: "blocked",
        reason: replyResolution.reason,
        campaignId: replyResolution.context.campaignId,
      },
    } satisfies DiscordCampaignReplyHandleResult;
    await recordDiscordCampaignReplyInspectorEvent({
      db: args.db,
      replyContext: replyResolution.context,
      outcome: "blocked",
      audit: result.audit,
    });
    return result;
  }

  const replyContext = replyResolution.context;
  if (replyContext.campaignPurpose === "portal_ready") {
    const content = buildUnsupportedReplyText(replyContext);
    await replyInDiscord({
      message: args.message,
      content,
    });
    const result = {
      handled: true as const,
      outcome: "unsupported" as const,
      audit: {
        outcome: "unsupported",
        reason: "portal_ready_campaign",
        campaignId: replyContext.campaignId,
      },
    } satisfies DiscordCampaignReplyHandleResult;
    await recordDiscordCampaignReplyInspectorEvent({
      db: args.db,
      replyContext,
      outcome: "unsupported",
      audit: result.audit,
    });
    return result;
  }

  const portalContext = await loadAcceleratorPortalContext({
    db: args.db,
    tenantId: replyContext.tenantId,
    portalId: replyContext.portalId,
  });

  if (!portalContext) {
    const content = "I found the update thread, but I could not load the linked founder portal safely right now. Please try again in a moment.";
    await replyInDiscord({
      message: args.message,
      content,
    });
    const result = {
      handled: true as const,
      outcome: "error" as const,
      audit: {
        outcome: "portal_context_unavailable",
        campaignId: replyContext.campaignId,
      },
    } satisfies DiscordCampaignReplyHandleResult;
    await recordDiscordCampaignReplyInspectorEvent({
      db: args.db,
      replyContext,
      outcome: "error",
      audit: result.audit,
    });
    return result;
  }

  if (replyContext.questionnaire) {
    let duplicateResponse = null as { id: string } | ReturnType<typeof findExistingDiscordQuestionnaireResponse>;
    try {
      duplicateResponse = await findExistingDiscordQuestionnaireEventResponse({
        db: args.db,
        portalId: replyContext.portalId,
        sourceMessageId: replyContext.sourceMessageId,
      });
    } catch (error) {
      console.error("[discord-campaign-reply] questionnaire duplicate lookup failed:", error);
    }

    duplicateResponse = duplicateResponse ?? findExistingDiscordQuestionnaireResponse({
      context: portalContext,
      sourceMessageId: replyContext.sourceMessageId,
    });
    if (duplicateResponse) {
      await replyInDiscord({
        message: args.message,
        content: "I already captured that Discord reply as the current questionnaire response for this request.",
      });
      const result = {
        handled: true as const,
        outcome: "duplicate" as const,
        audit: {
          outcome: "duplicate",
          campaignId: replyContext.campaignId,
          responseId: duplicateResponse.id,
        },
      } satisfies DiscordCampaignReplyHandleResult;
      await recordDiscordCampaignReplyInspectorEvent({
        db: args.db,
        replyContext,
        outcome: "duplicate",
        audit: result.audit,
      });
      return result;
    }

    const parsedReply = parseFounderQuestionnaireReply({
      questionnaire: replyContext.questionnaire,
      content: args.message.content,
    });
    const prepared = prepareFounderQuestionnaireSubmission({
      questionnaire: replyContext.questionnaire,
      answers: parsedReply.answers,
    });

    if (
      Object.keys(parsedReply.answers).length === 0
      || parsedReply.unresolvedLines.length > 0
      || prepared.validationErrors.length > 0
    ) {
      const content = buildQuestionnaireClarification({
        replyContext,
        validationErrors: prepared.validationErrors,
        unresolvedLines: parsedReply.unresolvedLines,
      });
      await replyInDiscord({
        message: args.message,
        content,
      });
      const result = {
        handled: true as const,
        outcome: "clarification_requested" as const,
        audit: {
          outcome: "clarification_requested",
          campaignId: replyContext.campaignId,
          validationErrors: prepared.validationErrors,
          unresolvedLines: parsedReply.unresolvedLines,
        },
      } satisfies DiscordCampaignReplyHandleResult;
      await recordDiscordCampaignReplyInspectorEvent({
        db: args.db,
        replyContext,
        outcome: "clarification_requested",
        audit: result.audit,
      });
      return result;
    }

    const questionnaireRequest = buildDiscordQuestionnaireRequest({
      replyContext,
    });
    const questionnaireResult = await dispatchFounderQuestionnaireSubmission({
      db: args.db,
      context: portalContext,
      request: questionnaireRequest,
      questionnaire: replyContext.questionnaire,
      answers: parsedReply.answers,
      actorId: replyContext.sourceUserId,
      actorType: "system",
      submittedByActorType: "system",
      submissionChannel: "discord",
      at: args.message.timestamp,
      metadata: buildDiscordQuestionnaireMetadata({
        replyContext,
      }),
    });

    await replyInDiscord({
      message: args.message,
      content: buildQuestionnaireAck(replyContext),
    });

    const result = {
      handled: true as const,
      outcome: "proposal_created" as const,
      audit: {
        outcome: "questionnaire_saved",
        campaignId: replyContext.campaignId,
        questionnaireId: replyContext.questionnaire.id,
      },
    } satisfies DiscordCampaignReplyHandleResult;
    await recordDiscordCampaignReplyInspectorEvent({
      db: args.db,
      replyContext,
      outcome: "proposal_created",
      audit: result.audit,
      submissionId: questionnaireResult.response.id,
    });
    return result;
  }

  const duplicateSubmission = findExistingDiscordSubmission({
    context: portalContext,
    sourceMessageId: replyContext.sourceMessageId,
  });
  if (duplicateSubmission) {
    await replyInDiscord({
      message: args.message,
      content: "I already captured that Discord reply as a reviewable founder update.",
    });
    const result = {
      handled: true as const,
      outcome: "duplicate" as const,
      audit: {
        outcome: "duplicate",
        campaignId: replyContext.campaignId,
        submissionId: duplicateSubmission.id,
      },
      submissionId: duplicateSubmission.id,
    } satisfies DiscordCampaignReplyHandleResult;
    await recordDiscordCampaignReplyInspectorEvent({
      db: args.db,
      replyContext,
      outcome: "duplicate",
      audit: result.audit,
      submissionId: result.submissionId,
    });
    return result;
  }

  const currentDraft = buildFounderProfileDraft(portalContext.snapshot.acceleratorDataPack);
  const classification = await classifyDiscordCampaignReply({
    text: args.message.content,
    context: {
      campaignPurpose: replyContext.campaignPurpose,
      targetWidgetId: replyContext.targetWidgetId,
      subject: replyContext.subject,
      rationale: replyContext.rationale,
      founderName: replyContext.founderName,
      startupName: replyContext.startupName,
    },
  });

  if (classification.outcome !== "structured_update") {
    const content = classification.outcome === "unsupported"
      ? buildUnsupportedReplyText(replyContext)
      : [
          "I found the update request, but I need a little more detail before I can structure it.",
          truncatePortfolioCopy(classification.reason, 140),
          buildNoChangeReply({
            replyContext,
            extraction: {
              summary: "",
              primaryWidgetId: replyContext.targetWidgetId,
              widgetIds: [],
              visibilityScope: classification.visibilityScope,
              updates: {},
              blockedDraftKeys: [],
              clarificationPrompt: null,
            },
          }),
        ].filter(Boolean).join(" ");
    await replyInDiscord({
      message: args.message,
      content,
    });
    const result = {
      handled: true as const,
      outcome: (classification.outcome === "unsupported" ? "unsupported" : "clarification_requested") as "unsupported" | "clarification_requested",
      audit: {
        outcome: classification.outcome,
        campaignId: replyContext.campaignId,
        reason: classification.reason,
      },
    } satisfies DiscordCampaignReplyHandleResult;
    await recordDiscordCampaignReplyInspectorEvent({
      db: args.db,
      replyContext,
      outcome: result.outcome,
      audit: result.audit,
    });
    return result;
  }

  const extraction = await extractDiscordFounderUpdate({
    text: args.message.content,
    context: {
      campaignPurpose: replyContext.campaignPurpose,
      targetWidgetId: replyContext.targetWidgetId,
      subject: replyContext.subject,
      rationale: replyContext.rationale,
      founderName: replyContext.founderName,
      startupName: replyContext.startupName,
    },
    classification,
    currentDraft,
  });

  if (Object.keys(extraction.updates).length === 0) {
    await replyInDiscord({
      message: args.message,
      content: buildNoChangeReply({
        replyContext,
        extraction,
      }),
    });
    const result = {
      handled: true as const,
      outcome: "clarification_requested" as const,
      audit: {
        outcome: "clarification_requested",
        campaignId: replyContext.campaignId,
        blockedDraftKeys: extraction.blockedDraftKeys,
      },
    } satisfies DiscordCampaignReplyHandleResult;
    await recordDiscordCampaignReplyInspectorEvent({
      db: args.db,
      replyContext,
      outcome: "clarification_requested",
      audit: result.audit,
    });
    return result;
  }

  const visibilityScope = extraction.visibilityScope;
  const submissionMetadata = buildDiscordReplyMetadata({
    replyContext,
    visibilityScope,
    blockedDraftKeys: extraction.blockedDraftKeys,
    classification,
    extraction,
  });
  const submission = buildPortfolioContextSubmission({
    portalId: replyContext.portalId,
    actorId: null,
    actorType: "founder",
    kind: "update",
    widgetId: extraction.primaryWidgetId ?? replyContext.targetWidgetId,
    text: args.message.content,
    metadata: submissionMetadata,
    at: args.message.timestamp,
  });
  const proposal = buildDiscordFounderProposal({
    portalId: replyContext.portalId,
    submission,
    currentDraft,
    extraction,
    metadata: submissionMetadata,
  });

  if (proposal.changes.length === 0) {
    await replyInDiscord({
      message: args.message,
      content: "I found that update request, but the reply does not change any stored founder profile fields yet. Reply with the new milestone, ask, or profile detail you want captured.",
    });
    const result = {
      handled: true as const,
      outcome: "clarification_requested" as const,
      audit: {
        outcome: "no_new_changes",
        campaignId: replyContext.campaignId,
      },
    } satisfies DiscordCampaignReplyHandleResult;
    await recordDiscordCampaignReplyInspectorEvent({
      db: args.db,
      replyContext,
      outcome: "clarification_requested",
      audit: result.audit,
    });
    return result;
  }

  const dispatchResult = await dispatchDiscordFounderProposal({
    db: args.db,
    context: portalContext,
    submission,
    proposal,
  });

  await replyInDiscord({
    message: args.message,
    content: buildReviewAck({
      replyContext,
      proposal,
    }),
  });

  const result = {
    handled: true as const,
    outcome: "proposal_created" as const,
    audit: {
      outcome: "proposal_created",
      campaignId: replyContext.campaignId,
      blockedDraftKeys: extraction.blockedDraftKeys,
      widgetIds: proposal.widgetIds,
    },
    submissionId: dispatchResult.submission.id,
    proposalId: dispatchResult.proposal.id,
  } satisfies DiscordCampaignReplyHandleResult;
  await recordDiscordCampaignReplyInspectorEvent({
    db: args.db,
    replyContext,
    outcome: "proposal_created",
    audit: result.audit,
    proposalId: result.proposalId,
    submissionId: result.submissionId,
  });
  return result;
}
