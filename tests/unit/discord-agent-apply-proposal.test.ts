import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildFounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import {
  applyPortfolioContextualizationState,
  buildPortfolioContextSubmission,
  buildPortfolioEnrichmentProposal,
} from "@/lib/accelerator/portfolio";
import { buildBfnSamplePortalDataPack } from "@/lib/accelerator/demo/bfn-sample-portal";

const {
  dispatchFounderProfileMutationMock,
  dispatchAcceleratorApprovalGrantedEventMock,
  dispatchTenantControllerEventMock,
} = vi.hoisted(() => ({
  dispatchFounderProfileMutationMock: vi.fn(),
  dispatchAcceleratorApprovalGrantedEventMock: vi.fn(),
  dispatchTenantControllerEventMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/portfolio/dispatch-founder-profile-mutation", () => ({
  dispatchFounderProfileMutation: dispatchFounderProfileMutationMock,
}));

vi.mock("@/lib/controller/dispatch-event", () => ({
  dispatchAcceleratorApprovalGrantedEvent: dispatchAcceleratorApprovalGrantedEventMock,
}));

vi.mock("@/lib/accelerator/tenant-controller/dispatch-tenant-controller-event", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/tenant-controller/dispatch-tenant-controller-event")>("@/lib/accelerator/tenant-controller/dispatch-tenant-controller-event");
  return {
    ...actual,
    dispatchTenantControllerEvent: dispatchTenantControllerEventMock,
  };
});

function buildFixture() {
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
        sourceMessageId: "discord-in-1",
        replyToMessageId: "discord-out-1",
        sourceUserId: "user-1",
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
  const confirmedProposal = {
    ...proposal,
    status: "confirmed" as const,
    metadata: submission.metadata,
    confirmedAt: "2026-05-03T14:10:00.000Z",
  };
  const nextStoredState = applyPortfolioContextualizationState({
    submission,
    proposal: confirmedProposal,
  });

  return {
    draft,
    confirmedProposal,
    nextStoredState,
    context: {
      portal: {
        id: "portal-1",
        tenant_id: "tenant-1",
        name: "Sora Health",
      },
      snapshot: {
        acceleratorDataPack: buildBfnSamplePortalDataPack(),
        portfolioState: nextStoredState,
      },
    },
  };
}

describe("apply approved discord proposal", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    dispatchFounderProfileMutationMock.mockResolvedValue({
      nextProfile: {
        ...buildFounderProfileDraft(buildBfnSamplePortalDataPack()),
        openToSelections: "Clinic operators",
        supportAreas: "Pilot conversion feedback",
      },
      portalState: {
        vertical: "accelerator",
      },
      startupName: "Sora Health",
      changedCanonicalPaths: ["networkIntent.openTo", "networkIntent.supportAreas"],
      updatedAt: "2026-05-03T14:10:00.000Z",
      eventId: "evt-founder-1",
    });
    dispatchAcceleratorApprovalGrantedEventMock.mockResolvedValue({
      ok: true,
      eventType: "APPROVAL_GRANTED",
      engagementId: "portal-1",
      packetId: "portal-1",
      eventId: "evt-controller-1",
      applied: true,
      queued: false,
    });
    dispatchTenantControllerEventMock.mockResolvedValue({
      ok: true,
      tenantId: "tenant-1",
      kind: "TENANT_INDEX_REFRESH_REQUESTED",
      writePolicy: "apply_via_portal_event",
      applied: true,
      proposed: true,
      eventIds: ["evt-tenant-1"],
      relatedPortalIds: ["portal-1"],
      targetPortalIds: ["portal-1"],
    });
  });

  it("applies the approved Discord proposal through founder-truth mutation plus controller and tenant-controller events", async () => {
    const fixture = buildFixture();
    const { applyApprovedDiscordProposal } = await import("@/lib/accelerator/discord-agent/apply-proposal");

    const result = await applyApprovedDiscordProposal({
      db: { rpc: vi.fn() } as never,
      context: fixture.context as never,
      currentDraft: fixture.draft,
      proposal: fixture.confirmedProposal,
      nextStoredState: fixture.nextStoredState,
      actorId: "operator-1",
      approvedAt: "2026-05-03T14:10:00.000Z",
      approverType: "operator",
    });

    expect(dispatchFounderProfileMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      context: fixture.context,
      currentDraft: fixture.draft,
      basePortfolioState: fixture.nextStoredState,
      widgetId: "open_to",
      source: "operator_update",
      markOperatorOverrides: true,
      eventType: "founder_ai_enrichment_confirmed",
      actorId: "operator-1",
      actorType: "operator",
      updates: {
        openToSelections: "Clinic operators",
        supportAreas: "Pilot conversion feedback",
      },
      additionalBackgroundJobs: expect.arrayContaining([
        expect.objectContaining({
          jobType: "accelerator.proposal.persist",
          payload: expect.objectContaining({
            proposalId: fixture.confirmedProposal.id,
          }),
        }),
      ]),
    }));
    expect(dispatchAcceleratorApprovalGrantedEventMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      actorId: "operator-1",
      event: expect.objectContaining({
        type: "APPROVAL_GRANTED",
        payload: expect.objectContaining({
          source: "discord_agent_campaign_reply",
          campaignId: "campaign-1",
        }),
      }),
    }));
    expect(dispatchTenantControllerEventMock).toHaveBeenCalledWith(expect.objectContaining({
      event: expect.objectContaining({
        kind: "TENANT_INDEX_REFRESH_REQUESTED",
        writePolicy: "apply_via_portal_event",
      }),
    }));
    expect(result.controllerEventId).toBe("evt-controller-1");
    expect(result.tenantControllerEventIds).toEqual(["evt-tenant-1"]);
    expect(result.eventId).toBe("evt-founder-1");
  });
});
