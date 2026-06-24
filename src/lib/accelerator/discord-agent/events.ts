import type {
  FounderEditableWidgetId,
  FounderProfileDraft,
} from "@/lib/accelerator/founder-profile-draft";
import type { PortfolioEnrichmentProposal } from "@/lib/accelerator/portfolio/schema";
import type { ControllerEventInput } from "@/lib/controller/types";
import { buildTenantIndexRefreshRequestedEvent } from "@/lib/accelerator/tenant-controller/dispatch-tenant-controller-event";
import type { TenantControllerEventRequest } from "@/lib/accelerator/tenant-controller/schema";

type DraftKey = keyof FounderProfileDraft;

type DiscordReplyMetadata = {
  deliveryId?: string | null;
  notificationKey?: string | null;
  sourceMessageId?: string | null;
  replyToMessageId?: string | null;
  sourceUserId?: string | null;
  sourceUsername?: string | null;
  discordChannelId?: string | null;
  discordGuildId?: string | null;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

export function isDiscordAgentReplyProposal(proposal: Pick<PortfolioEnrichmentProposal, "metadata">) {
  return readString(proposal.metadata?.source) === "discord_agent_campaign_reply"
    || Boolean(asRecord(proposal.metadata?.discordReply).sourceMessageId);
}

function readDiscordReplyMetadata(
  proposal: Pick<PortfolioEnrichmentProposal, "metadata">,
): DiscordReplyMetadata {
  return asRecord(proposal.metadata?.discordReply);
}

function resolveApprovalActorType(value: "founder" | "operator") {
  return value === "operator" ? "operator" : "user";
}

export function buildDiscordProposalApprovalGrantedControllerEvent(args: {
  portalId: string;
  packetId?: string | null;
  actorId: string;
  approverType: "founder" | "operator";
  proposal: PortfolioEnrichmentProposal;
  changedCanonicalPaths: readonly string[];
  approvedAt: string;
}) : ControllerEventInput {
  const discordReply = readDiscordReplyMetadata(args.proposal);

  return {
    packetId: args.packetId ?? args.portalId,
    portalId: args.portalId,
    type: "APPROVAL_GRANTED",
    actor: {
      type: resolveApprovalActorType(args.approverType),
      id: args.actorId,
    },
    payload: {
      source: "discord_agent_campaign_reply",
      proposalId: args.proposal.id,
      sourceSubmissionId: args.proposal.sourceSubmissionId,
      widgetIds: [...args.proposal.widgetIds],
      changedCanonicalPaths: [...args.changedCanonicalPaths],
      summary: args.proposal.summary,
      inputKind: args.proposal.inputKind,
      campaignId: readString(args.proposal.metadata?.campaignId),
      requestPurpose: readString(args.proposal.metadata?.requestPurpose),
      requestTitle: readString(args.proposal.metadata?.requestTitle),
      requestEventType: readString(args.proposal.metadata?.requestEventType),
      visibilityScope: readString(args.proposal.metadata?.visibilityScope),
      analyticsReason: buildDiscordApprovedUpdateAnalyticsReason({
        proposal: args.proposal,
      }),
      draftUpdates: Object.fromEntries(
        args.proposal.changes.map((change) => [change.draftKey, change.proposedValue ?? ""]),
      ) as Partial<Record<DraftKey, string>>,
      discordReply: {
        deliveryId: readString(discordReply.deliveryId),
        notificationKey: readString(discordReply.notificationKey),
        sourceMessageId: readString(discordReply.sourceMessageId),
        replyToMessageId: readString(discordReply.replyToMessageId),
        sourceUserId: readString(discordReply.sourceUserId),
        sourceUsername: readString(discordReply.sourceUsername),
        discordChannelId: readString(discordReply.discordChannelId),
        discordGuildId: readString(discordReply.discordGuildId),
      },
      approvedAt: args.approvedAt,
    },
    visibilityImpact: "client_visible",
    requiresApproval: false,
  };
}

export function buildDiscordProposalTenantIndexRefreshEvent(args: {
  tenantId: string;
  portalId: string;
  proposal: Pick<PortfolioEnrichmentProposal, "id" | "metadata" | "widgetIds" | "changes" | "summary">;
  approvedAt: string;
  approverType: "founder" | "operator";
  actorId?: string | null;
}) : TenantControllerEventRequest {
  const requestPurpose = readString(args.proposal.metadata?.requestPurpose) ?? "update_request";
  const campaignId = readString(args.proposal.metadata?.campaignId);
  const actor = args.approverType === "operator" && readString(args.actorId)
    ? {
        type: "operator" as const,
        id: readString(args.actorId),
      }
    : {
        type: "system" as const,
        id: null,
      };

  return buildTenantIndexRefreshRequestedEvent({
    tenantId: args.tenantId,
    reason: `Refresh tenant controller index after approved Discord founder update (${requestPurpose}) for proposal ${args.proposal.id}${campaignId ? ` from campaign ${campaignId}` : ""}.`,
    relatedPortalIds: [args.portalId],
    targetPortalIds: [args.portalId],
    generatedAt: args.approvedAt,
    writePolicy: "apply_via_portal_event",
    actor,
  });
}

export function buildDiscordApprovedUpdateAnalyticsReason(args: {
  proposal: Pick<PortfolioEnrichmentProposal, "metadata">;
}) {
  const campaignId = readString(args.proposal.metadata?.campaignId);
  return campaignId
    ? `discord_agent_proposal_approved:${campaignId}`
    : "discord_agent_proposal_approved";
}

export function readDiscordProposalPrimaryWidgetId(proposal: Pick<PortfolioEnrichmentProposal, "widgetIds">) {
  const candidate = proposal.widgetIds[0] ?? null;
  return candidate && typeof candidate === "string"
    ? candidate as FounderEditableWidgetId
    : null;
}
