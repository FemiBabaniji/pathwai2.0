import type { SupabaseClient } from "@supabase/supabase-js";
import {
  summarizeFounderWidgetLabel,
} from "@/lib/accelerator/founder-profile-draft";
import { isDiscordAgentReplyProposal } from "@/lib/accelerator/discord-agent/events";
import {
  isTenantDiscordConnectionReadyForGuild,
  loadTenantDiscordConnection,
} from "@/lib/accelerator/discord-agent/operator-connection";
import { applyDiscordRuntimeState } from "@/lib/accelerator/discord-agent/published-config";
import { loadPortalStateForViewer } from "@/lib/accelerator/portal-state-access";
import { resolveAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/schema";
import type { DiscordAgentAuditEntry } from "@/lib/accelerator/discord-agent/audit";
import type { DiscordAgentScope } from "@/lib/accelerator/discord-agent/prompt";
import type { AcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/types";
import type {
  PortfolioChangeTimelineItem,
  PortfolioEnrichmentProposal,
  PortfolioFounderRequest,
} from "@/lib/accelerator/portfolio/schema";
import type { FounderNotificationCampaignPurpose } from "@/lib/accelerator/notifications/founder-campaigns";
import type { OperatorWorkspaceFounderDetail } from "@/lib/accelerator/operator-workspace";
import { asAdminDb } from "@/lib/supabase/admin";

export const DISCORD_AGENT_INSPECTOR_EVENT_TYPES = [
  "discord_agent_answered",
  "discord_agent_answer_sanitized",
  "discord_agent_answer_blocked",
  "discord_agent_campaign_reply_blocked",
  "discord_agent_campaign_reply_clarification_requested",
  "discord_agent_campaign_reply_duplicate",
  "discord_agent_campaign_reply_error",
  "discord_agent_campaign_reply_proposal_created",
  "discord_agent_campaign_reply_unsupported",
] as const;

export type DiscordAgentInspectorEventType = typeof DISCORD_AGENT_INSPECTOR_EVENT_TYPES[number];
export type DiscordAgentConnectionStatus = "not_connected" | "draft" | "live" | "needs_attention";
export type DiscordAgentInspectorTone = "neutral" | "success" | "warning" | "critical";

export type FounderDiscordAgentInspectorItem = {
  id: string;
  at: string | null;
  title: string;
  description: string;
  tone: DiscordAgentInspectorTone;
  statusLabel: string;
};

export type FounderDiscordAgentInspectorSummary = {
  status: DiscordAgentConnectionStatus;
  statusLabel: string;
  statusTone: DiscordAgentInspectorTone;
  description: string;
  guildId: string | null;
  channelCount: number;
  persistenceLabel: string;
  liveCapabilities: readonly string[];
  pendingReviewCount: number;
  openRequestCount: number;
  draftNotice: string | null;
  items: readonly FounderDiscordAgentInspectorItem[];
};

export type DiscordAgentPortalConnectionSummary = {
  portalId: string;
  portalSlug: string;
  startupName: string;
  founderName: string | null;
  status: Exclude<DiscordAgentConnectionStatus, "draft">;
  statusLabel: string;
  statusTone: DiscordAgentInspectorTone;
  guildId: string | null;
  channelCount: number;
  liveCapabilities: readonly string[];
  updateRequestEnabled: boolean;
  founderLinked: boolean;
  linkedDiscordUserId: string | null;
  liveReady: boolean;
  commandRegistrationStatus: AcceleratorDiscordAgentConfig["commandRegistration"]["status"];
};

export type DiscordAgentPendingReviewSummary = {
  proposalId: string;
  portalId: string;
  portalSlug: string;
  startupName: string;
  founderName: string | null;
  createdAt: string;
  summary: string;
  widgetLabels: readonly string[];
  requestPurpose: FounderNotificationCampaignPurpose | "proposal_review" | null;
  campaignId: string | null;
};

export type DiscordAgentOperatorActivityEntry = {
  id: string;
  at: string | null;
  title: string;
  summary: string;
  tone: DiscordAgentInspectorTone;
  portalId: string | null;
  portalSlug: string | null;
  startupName: string | null;
  founderName: string | null;
  eventType: string;
};

export type DiscordAgentOperatorSummary = {
  livePortalCount: number;
  needsAttentionCount: number;
  notConnectedCount: number;
  pendingReviewCount: number;
  failedDeliveryCount: number;
  identityAttentionCount: number;
  clarificationCount: number;
  connections: readonly DiscordAgentPortalConnectionSummary[];
  pendingReviews: readonly DiscordAgentPendingReviewSummary[];
  recentActivity: readonly DiscordAgentOperatorActivityEntry[];
};

type DiscordAgentOperatorPortalRow = {
  id: string;
  slug: string;
  name: string | null;
  portalState: unknown;
};

type DiscordAgentDeliveryRow = {
  id: string;
  portal_id: string;
  campaign_id: string;
  campaign_purpose: FounderNotificationCampaignPurpose;
  founder_name: string | null;
  startup_name: string;
  portal_slug: string;
  subject: string;
  status: "pending" | "sent" | "failed" | "suppressed" | "skipped";
  scheduled_for: string | null;
  sent_at: string | null;
  processed_at: string | null;
  error_message: string | null;
};

type DiscordAgentEventRow = {
  id: string;
  engagement_id: string;
  event_type: string | null;
  payload: unknown;
  created_at: string | null;
};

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

function compareIsoDesc(left: string | null | undefined, right: string | null | undefined) {
  return new Date(right ?? 0).getTime() - new Date(left ?? 0).getTime();
}

function truncate(value: string | null | undefined, maxLength: number) {
  if (!value) return null;
  if (value.length <= maxLength) return value;
  return `${value.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

function readCapabilityLabels(config: AcceleratorDiscordAgentConfig) {
  const labels: string[] = [];
  if (config.capabilities.networkingSearch) labels.push("directory search");
  if (config.capabilities.founderMatching) labels.push("founder matching");
  if (config.capabilities.startupHelp) labels.push("startup help");
  if (config.capabilities.updateRequestHandling) labels.push("update requests");
  if (config.capabilities.profileSummary) labels.push("founder summaries");
  if (config.capabilities.mentorMatching) labels.push("mentor matching");
  if (config.capabilities.introRecommendations) labels.push("intro recommendations");
  return labels;
}

function isConfigLiveReady(config: AcceleratorDiscordAgentConfig) {
  return config.liveReadiness.liveReady
    || (
      config.enabled
      && Boolean(config.guildId)
      && config.channelIds.length > 0
      && Boolean(config.linkedDiscordUserId)
      && config.commandRegistration.status === "registered"
    );
}

function readFoundingStatus(args: {
  draftConfig: AcceleratorDiscordAgentConfig;
  publishedConfig: AcceleratorDiscordAgentConfig;
  dirty: boolean;
}) {
  const liveConfig = args.publishedConfig;

  if (args.dirty) {
    return {
      status: "draft" as const,
      statusLabel: "Draft",
      statusTone: "warning" as const,
      description: "Discord settings are saved in draft but not live yet. Publish to activate the agent.",
    };
  }

  if (isConfigLiveReady(liveConfig)) {
    return {
      status: "live" as const,
      statusLabel: "Live",
      statusTone: "success" as const,
      description: "Discord agent is live. Members can ask for BFN search, startup help, and update-request support.",
    };
  }

  if (liveConfig.enabled || liveConfig.guildId || liveConfig.channelIds.length > 0) {
    return {
      status: "needs_attention" as const,
      statusLabel: "Needs attention",
      statusTone: "critical" as const,
      description: "Discord agent needs attention before members can use it safely. Review channels, identity rules, or publish state.",
    };
  }

  void args.draftConfig;
  return {
    status: "not_connected" as const,
    statusLabel: "Not connected",
    statusTone: "neutral" as const,
    description: "Connect Discord to let members ask BFN for networking and startup help where they already chat.",
  };
}

function mapFounderRequestTone(status: PortfolioFounderRequest["status"]): DiscordAgentInspectorTone {
  switch (status) {
    case "review_needed":
      return "warning";
    case "due":
      return "critical";
    case "submitted":
    case "done":
      return "success";
    default:
      return "neutral";
  }
}

function buildFounderRequestStatusLabel(status: PortfolioFounderRequest["status"]) {
  switch (status) {
    case "review_needed":
      return "Review needed";
    case "due":
      return "Due";
    case "submitted":
      return "Submitted";
    case "done":
      return "Done";
    default:
      return "Requested";
  }
}

function isDiscordFounderRequest(request: PortfolioFounderRequest) {
  return request.purpose === "context_refresh"
    || request.purpose === "update_request"
    || request.purpose === "stale_profile_nudge"
    || request.purpose === "proposal_review"
    || Boolean(request.campaignId);
}

function isDiscordProposal(proposal: PortfolioEnrichmentProposal | null | undefined) {
  return Boolean(proposal && isDiscordAgentReplyProposal(proposal));
}

export function buildFounderDiscordAgentInspectorSummary(args: {
  draftConfig: AcceleratorDiscordAgentConfig;
  publishedConfig: AcceleratorDiscordAgentConfig;
  dirty: boolean;
  persistenceScope: "session" | "local_browser";
  requestInbox: readonly PortfolioFounderRequest[];
  pendingProposal: PortfolioEnrichmentProposal | null;
  changeTimeline: readonly PortfolioChangeTimelineItem[];
}) : FounderDiscordAgentInspectorSummary {
  const status = readFoundingStatus({
    draftConfig: args.draftConfig,
    publishedConfig: args.publishedConfig,
    dirty: args.dirty,
  });
  const discordRequests = args.requestInbox.filter(isDiscordFounderRequest);
  const pendingDiscordProposal = isDiscordProposal(args.pendingProposal)
    && (args.pendingProposal?.status === "proposed" || args.pendingProposal?.status === "edited")
      ? args.pendingProposal
      : null;
  const timelineLookup = new Map(
    args.changeTimeline.map((item) => [item.proposalId, item] as const),
  );
  const requestItems = discordRequests.map((request) => ({
    id: request.id,
    at: request.createdAt,
    title: request.title,
    description: request.description ?? "Discord agent activity is waiting on your response or review.",
    tone: mapFounderRequestTone(request.status),
    statusLabel: buildFounderRequestStatusLabel(request.status),
  }));

  const proposalItems = pendingDiscordProposal
    ? [{
        id: pendingDiscordProposal.id,
        at: timelineLookup.get(pendingDiscordProposal.id)?.at ?? pendingDiscordProposal.createdAt,
        title: "Discord update draft ready for review",
        description: truncate(
          pendingDiscordProposal.activitySummary
          ?? pendingDiscordProposal.summary,
          160,
        ) ?? "Review the Discord-origin founder update before anything public changes.",
        tone: "warning" as const,
        statusLabel: pendingDiscordProposal.status === "edited" ? "Edited draft" : "Draft ready",
      }]
    : [];

  const items = [...requestItems, ...proposalItems]
    .sort((left, right) => compareIsoDesc(left.at, right.at) || left.id.localeCompare(right.id))
    .slice(0, 4);

  const pendingReviewCount = unique([
    ...discordRequests
      .filter((request) => request.status === "review_needed")
      .map((request) => request.proposalId ?? `request:${request.id}`),
    ...(pendingDiscordProposal ? [pendingDiscordProposal.id] : []),
  ]).length;

  return {
    status: status.status,
    statusLabel: status.statusLabel,
    statusTone: status.statusTone,
    description: status.description,
    guildId: args.publishedConfig.guildId,
    channelCount: args.publishedConfig.channelIds.length,
    persistenceLabel: args.persistenceScope === "local_browser" ? "Saved in this browser" : "Saved in this session",
    liveCapabilities: readCapabilityLabels(args.publishedConfig),
    pendingReviewCount,
    openRequestCount: discordRequests.filter((request) => request.status !== "done").length,
    draftNotice: args.dirty
      ? "Draft settings are ahead of the live Discord agent. Publish when you are ready to change member behavior."
      : null,
    items,
  };
}

type DiscordAgentInteractionEventBuilderArgs = {
  audit: DiscordAgentAuditEntry;
  channelId: string | null;
  guildId: string | null;
  interactionMode: "message" | "interaction";
  prompt: string;
  scope: DiscordAgentScope;
  userId: string | null;
};

function summarizeInteractionScope(scope: DiscordAgentScope) {
  switch (scope) {
    case "general_directory_question":
      return "directory search";
    case "startup_advice":
      return "startup help";
    default:
      return "founder summary";
  }
}

function resolveInteractionAttentionCategory(audit: DiscordAgentAuditEntry) {
  if (audit.reasons.some((reason) => reason.startsWith("self_query_identity_"))) {
    return "identity";
  }

  if (audit.blockedFields.length > 0) {
    return "trust";
  }

  return null;
}

export function buildDiscordAgentInteractionInspectorEvent(
  args: DiscordAgentInteractionEventBuilderArgs,
): {
  eventType: DiscordAgentInspectorEventType;
  payload: Record<string, unknown>;
} {
  const category = resolveInteractionAttentionCategory(args.audit);
  const scopeLabel = summarizeInteractionScope(args.scope);
  const promptSummary = truncate(args.prompt, 120);
  const eventType = args.audit.outcome === "blocked"
    ? "discord_agent_answer_blocked"
    : args.audit.outcome === "sanitized"
      ? "discord_agent_answer_sanitized"
      : "discord_agent_answered";

  const summary = eventType === "discord_agent_answer_blocked"
    ? `Blocked a Discord ${scopeLabel} request for trust or identity reasons.`
    : eventType === "discord_agent_answer_sanitized"
      ? `Answered a Discord ${scopeLabel} request with redactions.`
      : `Answered a Discord ${scopeLabel} request.`;

  return {
    eventType,
    payload: {
      summary,
      attentionCategory: category,
      scope: args.scope,
      scopeLabel,
      interactionMode: args.interactionMode,
      promptSummary,
      discordChannelId: args.channelId,
      discordGuildId: args.guildId,
      discordUserId: args.userId,
      queryMode: args.audit.queryMode,
      identityConfidence: args.audit.identityConfidence,
      reasons: [...args.audit.reasons],
      blockedFields: [...args.audit.blockedFields],
      redactions: [...args.audit.redactions],
      signals: [...args.audit.signals],
      currentPortalSlug: args.audit.currentPortalSlug,
      referencesOtherProfile: args.audit.referencesOtherProfile,
      otherProfilePortalSlugs: [...args.audit.otherProfilePortalSlugs],
    },
  };
}

export async function recordDiscordAgentInspectorEvent(args: {
  db: SupabaseClient;
  portalId: string;
  actorId?: string | null;
  eventType: DiscordAgentInspectorEventType;
  payload: Record<string, unknown>;
}) {
  const { error } = await args.db.rpc("insert_engagement_event", {
    p_engagement_id: args.portalId,
    p_event_type: args.eventType,
    p_payload: args.payload,
    p_actor_id: args.actorId ?? null,
    p_actor_type: args.actorId ? "user" : "system",
  });

  if (error) {
    throw new Error(error.message || `Failed to record ${args.eventType}`);
  }
}

function mapPortalConnectionStatus(config: AcceleratorDiscordAgentConfig) {
  if (isConfigLiveReady(config)) {
    return {
      status: "live" as const,
      statusLabel: "Live",
      statusTone: "success" as const,
    };
  }

  if (config.enabled || config.guildId || config.channelIds.length > 0) {
    return {
      status: "needs_attention" as const,
      statusLabel: "Needs attention",
      statusTone: "critical" as const,
    };
  }

  return {
    status: "not_connected" as const,
    statusLabel: "Not connected",
    statusTone: "neutral" as const,
  };
}

function comparePortalConnections(left: DiscordAgentPortalConnectionSummary, right: DiscordAgentPortalConnectionSummary) {
  const rank: Record<DiscordAgentPortalConnectionSummary["status"], number> = {
    needs_attention: 0,
    live: 1,
    not_connected: 2,
  };

  return rank[left.status] - rank[right.status]
    || left.startupName.localeCompare(right.startupName)
    || left.portalId.localeCompare(right.portalId);
}

function readProposalWidgetLabels(proposal: PortfolioEnrichmentProposal) {
  const labels = proposal.changes.reduce<string[]>((result, change) => {
    if (!change.widgetId) {
      return result;
    }

    result.push(summarizeFounderWidgetLabel(change.widgetId));
    return result;
  }, []);

  return unique(labels);
}

function readProposalRequestPurpose(proposal: PortfolioEnrichmentProposal) {
  const value = readString(proposal.metadata?.requestPurpose);
  if (
    value === "portal_ready"
    || value === "stale_profile_nudge"
    || value === "context_refresh"
    || value === "update_request"
  ) {
    return value;
  }
  return value === "proposal_review" ? "proposal_review" : null;
}

function readProposalCampaignId(proposal: PortfolioEnrichmentProposal) {
  return readString(proposal.metadata?.campaignId);
}

function buildPendingReviewSummary(args: {
  detail: Pick<OperatorWorkspaceFounderDetail, "portalId" | "portalSlug" | "startupName" | "founderName">;
  proposal: PortfolioEnrichmentProposal;
}) : DiscordAgentPendingReviewSummary {
  return {
    proposalId: args.proposal.id,
    portalId: args.detail.portalId,
    portalSlug: args.detail.portalSlug,
    startupName: args.detail.startupName,
    founderName: args.detail.founderName,
    createdAt: args.proposal.createdAt,
    summary: truncate(args.proposal.summary, 180) ?? "Discord-origin proposal ready for review.",
    widgetLabels: readProposalWidgetLabels(args.proposal),
    requestPurpose: readProposalRequestPurpose(args.proposal),
    campaignId: readProposalCampaignId(args.proposal),
  };
}

function buildProposalActivityEntry(args: {
  detail: Pick<OperatorWorkspaceFounderDetail, "portalId" | "portalSlug" | "startupName" | "founderName">;
  proposal: PortfolioEnrichmentProposal;
}) : DiscordAgentOperatorActivityEntry {
  const title = args.proposal.status === "confirmed"
    ? "Discord update approved"
    : args.proposal.status === "rejected"
      ? "Discord update rejected"
      : args.proposal.status === "reverted"
        ? "Discord update reverted"
        : "Discord update drafted";
  const tone = args.proposal.status === "confirmed"
    ? "success"
    : args.proposal.status === "rejected" || args.proposal.status === "reverted"
      ? "critical"
      : "warning";

  return {
    id: `proposal:${args.proposal.id}`,
    at: args.proposal.confirmedAt ?? args.proposal.createdAt,
    title,
    summary: truncate(args.proposal.summary, 180) ?? "Discord-origin founder mutation recorded.",
    tone,
    portalId: args.detail.portalId,
    portalSlug: args.detail.portalSlug,
    startupName: args.detail.startupName,
    founderName: args.detail.founderName,
    eventType: `proposal:${args.proposal.status}`,
  };
}

function buildDeliveryActivityEntry(row: DiscordAgentDeliveryRow): DiscordAgentOperatorActivityEntry {
  const at = row.processed_at ?? row.sent_at ?? row.scheduled_for;
  const title = row.status === "sent"
    ? "Discord campaign delivered"
    : row.status === "failed"
      ? "Discord delivery failed"
      : row.status === "suppressed"
        ? "Discord delivery suppressed"
        : row.status === "skipped"
          ? "Discord delivery skipped"
          : "Discord delivery queued";
  const tone = row.status === "sent"
    ? "success"
    : row.status === "failed" || row.status === "suppressed"
      ? "critical"
      : row.status === "skipped"
        ? "warning"
        : "neutral";
  const summary = row.status === "sent"
    ? `Sent ${row.campaign_purpose.replace(/_/g, " ")} through the Discord agent.`
    : truncate(row.error_message, 180)
      ?? `Discord ${row.campaign_purpose.replace(/_/g, " ")} delivery still needs attention.`;

  return {
    id: `delivery:${row.id}`,
    at,
    title,
    summary,
    tone,
    portalId: row.portal_id,
    portalSlug: row.portal_slug,
    startupName: row.startup_name,
    founderName: row.founder_name,
    eventType: `delivery:${row.status}`,
  };
}

function buildEventActivityEntry(args: {
  detail: Pick<OperatorWorkspaceFounderDetail, "portalId" | "portalSlug" | "startupName" | "founderName"> | null;
  row: DiscordAgentEventRow;
}) : DiscordAgentOperatorActivityEntry {
  const payload = asRecord(args.row.payload);
  const eventType = readString(args.row.event_type) ?? "discord_agent_activity";
  const titleMap: Partial<Record<DiscordAgentInspectorEventType, string>> = {
    discord_agent_answered: "Discord answer sent",
    discord_agent_answer_sanitized: "Discord answer redacted",
    discord_agent_answer_blocked: "Discord answer blocked",
    discord_agent_campaign_reply_blocked: "Discord reply blocked",
    discord_agent_campaign_reply_clarification_requested: "Discord reply needs clarification",
    discord_agent_campaign_reply_duplicate: "Duplicate Discord reply ignored",
    discord_agent_campaign_reply_error: "Discord reply could not be processed",
    discord_agent_campaign_reply_proposal_created: "Discord update proposal created",
    discord_agent_campaign_reply_unsupported: "Discord reply unsupported",
  };
  const tone = eventType === "discord_agent_answered"
    || eventType === "discord_agent_campaign_reply_proposal_created"
      ? "success"
      : eventType === "discord_agent_answer_sanitized"
        || eventType === "discord_agent_campaign_reply_duplicate"
          ? "warning"
          : "critical";

  return {
    id: `event:${args.row.id}`,
    at: args.row.created_at,
    title: titleMap[eventType as DiscordAgentInspectorEventType] ?? "Discord agent activity",
    summary: readString(payload.summary)
      ?? readString(payload.reason)
      ?? "Discord agent activity recorded for operator review.",
    tone,
    portalId: args.detail?.portalId ?? args.row.engagement_id,
    portalSlug: args.detail?.portalSlug ?? null,
    startupName: args.detail?.startupName ?? null,
    founderName: args.detail?.founderName ?? null,
    eventType,
  };
}

async function loadOperatorPortalRows(args: {
  db: SupabaseClient;
  tenantId: string;
}) {
  const { data, error } = await args.db
    .from("engagements")
    .select("id, slug, name, portal_state, portal_state_gated")
    .eq("tenant_id", args.tenantId)
    .neq("phase", "archived")
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(error.message || "Failed to load Discord agent portal rows");
  }

  return Array.isArray(data)
      ? (data as Array<Record<string, unknown>>).map((row) => ({
        id: String(row.id),
        slug: readString(row.slug) ?? String(row.id),
        name: readString(row.name),
        portalState: loadPortalStateForViewer({
          portalState: row.portal_state,
          portalStateGated: row.portal_state_gated,
          viewer: {
            actorClass: "operator_owner",
          },
        }),
      } satisfies DiscordAgentOperatorPortalRow))
    : [];
}

async function loadOperatorDiscordDeliveries(args: {
  db: SupabaseClient;
  tenantId: string;
  portalIds: readonly string[];
}) {
  if (args.portalIds.length === 0) return [] as DiscordAgentDeliveryRow[];

  const { data, error } = await args.db
    .from("accelerator_founder_campaign_deliveries")
    .select("id, portal_id, campaign_id, campaign_purpose, founder_name, startup_name, portal_slug, subject, status, scheduled_for, sent_at, processed_at, error_message")
    .eq("tenant_id", args.tenantId)
    .eq("channel", "discord")
    .in("portal_id", [...new Set(args.portalIds)])
    .order("scheduled_for", { ascending: false })
    .limit(80);

  if (error) {
    throw new Error(error.message || "Failed to load Discord founder campaign deliveries");
  }

  return Array.isArray(data) ? data as DiscordAgentDeliveryRow[] : [];
}

async function loadOperatorDiscordEvents(args: {
  db: SupabaseClient;
  portalIds: readonly string[];
}) {
  if (args.portalIds.length === 0) return [] as DiscordAgentEventRow[];

  const { data, error } = await args.db
    .from("engagement_events")
    .select("id, engagement_id, event_type, payload, created_at")
    .in("engagement_id", [...new Set(args.portalIds)])
    .in("event_type", [...DISCORD_AGENT_INSPECTOR_EVENT_TYPES])
    .order("created_at", { ascending: false })
    .limit(120);

  if (error) {
    throw new Error(error.message || "Failed to load Discord agent audit events");
  }

  return Array.isArray(data) ? data as DiscordAgentEventRow[] : [];
}

export async function loadDiscordAgentOperatorInspector(args: {
  db: SupabaseClient;
  tenantId: string;
  founderDetails: readonly Pick<
    OperatorWorkspaceFounderDetail,
    "portalId" | "portalSlug" | "startupName" | "founderName" | "proposals"
  >[];
}) : Promise<DiscordAgentOperatorSummary> {
  const portalRows = await loadOperatorPortalRows({
    db: args.db,
    tenantId: args.tenantId,
  });
  const tenantDiscordConnection = await loadTenantDiscordConnection({
    db: asAdminDb(args.db),
    tenantId: args.tenantId,
  });
  const portalIds = portalRows.map((row) => row.id);
  const [deliveries, events] = await Promise.all([
    loadOperatorDiscordDeliveries({
      db: args.db,
      tenantId: args.tenantId,
      portalIds,
    }),
    loadOperatorDiscordEvents({
      db: args.db,
      portalIds,
    }),
  ]);

  const detailByPortalId = new Map(
    args.founderDetails.map((detail) => [detail.portalId, detail] as const),
  );
  const connections = portalRows
    .map((row) => {
      const detail = detailByPortalId.get(row.id);
      const persistedConfig = resolveAcceleratorDiscordAgentConfig(row.portalState);
      const config = applyDiscordRuntimeState({
        config: persistedConfig,
        operatorConnectionReady: isTenantDiscordConnectionReadyForGuild({
          summary: tenantDiscordConnection?.summary ?? null,
          guildId: persistedConfig.guildId ?? tenantDiscordConnection?.summary.selectedGuildId ?? null,
        }),
      });
      const status = mapPortalConnectionStatus(config);
      return {
        portalId: row.id,
        portalSlug: detail?.portalSlug ?? row.slug,
        startupName: detail?.startupName ?? row.name ?? row.slug,
        founderName: detail?.founderName ?? null,
        status: status.status,
        statusLabel: status.statusLabel,
        statusTone: status.statusTone,
        guildId: config.guildId,
        channelCount: config.channelIds.length,
        liveCapabilities: readCapabilityLabels(config),
        updateRequestEnabled: config.enabled && config.updateRequests.enabled,
        founderLinked: Boolean(config.linkedDiscordUserId),
        linkedDiscordUserId: config.linkedDiscordUserId,
        liveReady: isConfigLiveReady(config),
        commandRegistrationStatus: config.commandRegistration.status,
      } satisfies DiscordAgentPortalConnectionSummary;
    })
    .sort(comparePortalConnections);

  const pendingReviews = args.founderDetails
    .flatMap((detail) => detail.proposals
      .filter((proposal) => (
        isDiscordAgentReplyProposal(proposal)
        && (proposal.status === "proposed" || proposal.status === "edited")
      ))
      .map((proposal) => buildPendingReviewSummary({
        detail,
        proposal,
      })))
    .sort((left, right) => compareIsoDesc(left.createdAt, right.createdAt) || left.proposalId.localeCompare(right.proposalId));

  const proposalActivity = args.founderDetails
    .flatMap((detail) => detail.proposals
      .filter((proposal) => (
        isDiscordAgentReplyProposal(proposal)
        && (
          proposal.status === "confirmed"
          || proposal.status === "rejected"
          || proposal.status === "reverted"
          || proposal.status === "proposed"
          || proposal.status === "edited"
        )
      ))
      .map((proposal) => buildProposalActivityEntry({
        detail,
        proposal,
      })));

  const deliveryActivity = deliveries.map(buildDeliveryActivityEntry);
  const eventActivity = events.map((row) => buildEventActivityEntry({
    detail: detailByPortalId.get(row.engagement_id) ?? null,
    row,
  }));
  const recentActivity = [...deliveryActivity, ...eventActivity, ...proposalActivity]
    .sort((left, right) => compareIsoDesc(left.at, right.at) || left.id.localeCompare(right.id))
    .slice(0, 12);

  const identityAttentionCount = events.filter((row) => (
    readString(asRecord(row.payload).attentionCategory) === "identity"
  )).length;
  const clarificationCount = events.filter((row) => (
    row.event_type === "discord_agent_campaign_reply_clarification_requested"
    || row.event_type === "discord_agent_campaign_reply_error"
  )).length;

  return {
    livePortalCount: connections.filter((connection) => connection.status === "live").length,
    needsAttentionCount: connections.filter((connection) => connection.status === "needs_attention").length,
    notConnectedCount: connections.filter((connection) => connection.status === "not_connected").length,
    pendingReviewCount: pendingReviews.length,
    failedDeliveryCount: deliveries.filter((row) => row.status === "failed" || row.status === "suppressed").length,
    identityAttentionCount,
    clarificationCount,
    connections,
    pendingReviews: pendingReviews.slice(0, 8),
    recentActivity,
  };
}
