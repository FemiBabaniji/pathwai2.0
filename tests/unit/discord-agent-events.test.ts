import { describe, expect, it } from "vitest";
import { buildFounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import {
  buildPortfolioContextSubmission,
  buildPortfolioEnrichmentProposal,
} from "@/lib/accelerator/portfolio";
import { buildBfnSamplePortalDataPack } from "@/lib/accelerator/demo/bfn-sample-portal";
import {
  buildDiscordProposalApprovalGrantedControllerEvent,
  buildDiscordProposalTenantIndexRefreshEvent,
  isDiscordAgentReplyProposal,
} from "@/lib/accelerator/discord-agent/events";

function buildDiscordProposal() {
  const draft = buildFounderProfileDraft(buildBfnSamplePortalDataPack());
  const submission = buildPortfolioContextSubmission({
    portalId: "portal-1",
    actorId: null,
    actorType: "founder",
    kind: "update",
    widgetId: "open_to",
    text: "Who I want to meet: Clinic operators",
    metadata: {
      source: "discord_agent_campaign_reply",
      campaignId: "campaign-1",
      requestPurpose: "update_request",
      requestTitle: "BFN update request",
      requestEventType: "founder_bulk_update_requested",
      visibilityScope: "publishable_to_portal",
      discordReply: {
        deliveryId: "delivery-1",
        notificationKey: "founder-campaign:campaign-1:portal-1:discord",
        sourceMessageId: "discord-in-1",
        replyToMessageId: "discord-out-1",
        sourceUserId: "user-1",
        sourceUsername: "jordan",
        discordChannelId: "channel-1",
        discordGuildId: "guild-1",
      },
    },
    at: "2026-05-03T14:00:00.000Z",
  });
  const proposal = buildPortfolioEnrichmentProposal({
    portalId: "portal-1",
    submission,
    currentDraft: draft,
    updates: {
      openToSelections: "Clinic operators",
      supportAreas: "Pilot conversion feedback",
    },
  });

  return {
    proposal: {
      ...proposal,
      status: "confirmed" as const,
      metadata: submission.metadata,
    },
  };
}

describe("discord agent events", () => {
  it("identifies Discord-origin proposals from proposal metadata", () => {
    const { proposal } = buildDiscordProposal();
    expect(isDiscordAgentReplyProposal(proposal)).toBe(true);
    expect(isDiscordAgentReplyProposal({
      metadata: {
        source: "other",
      },
    })).toBe(false);
  });

  it("builds a controller approval-granted event with Discord provenance and draft updates", () => {
    const { proposal } = buildDiscordProposal();
    const event = buildDiscordProposalApprovalGrantedControllerEvent({
      portalId: "portal-1",
      packetId: "portal-1",
      actorId: "operator-1",
      approverType: "operator",
      proposal,
      changedCanonicalPaths: ["networkIntent.openTo", "networkIntent.supportAreas"],
      approvedAt: "2026-05-03T14:10:00.000Z",
    });

    expect(event).toMatchObject({
      type: "APPROVAL_GRANTED",
      actor: {
        type: "operator",
        id: "operator-1",
      },
      payload: {
        source: "discord_agent_campaign_reply",
        proposalId: proposal.id,
        campaignId: "campaign-1",
        requestPurpose: "update_request",
        changedCanonicalPaths: ["networkIntent.openTo", "networkIntent.supportAreas"],
        discordReply: {
          sourceMessageId: "discord-in-1",
          replyToMessageId: "discord-out-1",
        },
        draftUpdates: {
          openToSelections: "Clinic operators",
          supportAreas: "Pilot conversion feedback",
        },
      },
      visibilityImpact: "client_visible",
      requiresApproval: false,
    });
  });

  it("builds an apply-via-portal tenant-controller refresh event after approval", () => {
    const { proposal } = buildDiscordProposal();
    const event = buildDiscordProposalTenantIndexRefreshEvent({
      tenantId: "tenant-1",
      portalId: "portal-1",
      proposal,
      approvedAt: "2026-05-03T14:10:00.000Z",
      approverType: "operator",
      actorId: "operator-1",
    });

    expect(event).toMatchObject({
      kind: "TENANT_INDEX_REFRESH_REQUESTED",
      writePolicy: "apply_via_portal_event",
      relatedPortalIds: ["portal-1"],
      targetPortalIds: ["portal-1"],
      payload: {
        reason: expect.stringContaining("campaign-1"),
      },
      actor: {
        type: "operator",
        id: "operator-1",
      },
    });
  });
});

