import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildFounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import { applyPortfolioStoredStateMutation } from "@/lib/accelerator/portfolio";
import { buildBfnSamplePortalDataPack } from "@/lib/accelerator/demo/bfn-sample-portal";
import { createSupabaseMock } from "../helpers/supabase";

const { applyAtomicAcceleratorPortalMutationMock } = vi.hoisted(() => ({
  applyAtomicAcceleratorPortalMutationMock: vi.fn(),
}));
const { buildUpdatedAcceleratorPortalStateMock } = vi.hoisted(() => ({
  buildUpdatedAcceleratorPortalStateMock: vi.fn(),
}));
const {
  loadTenantPortfolioIndexFromPublishedPortalsMock,
  persistTenantPortfolioIndexProjectionMock,
} = vi.hoisted(() => ({
  loadTenantPortfolioIndexFromPublishedPortalsMock: vi.fn(),
  persistTenantPortfolioIndexProjectionMock: vi.fn(),
}));
const { syncAcceleratorRecordFromPortalSnapshotMock } = vi.hoisted(() => ({
  syncAcceleratorRecordFromPortalSnapshotMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/portfolio/apply-atomic-accelerator-portal-mutation", () => ({
  applyAtomicAcceleratorPortalMutation: applyAtomicAcceleratorPortalMutationMock,
}));

vi.mock("@/lib/accelerator/update-packet/service", () => ({
  buildUpdatedAcceleratorPortalState: buildUpdatedAcceleratorPortalStateMock,
  buildUpdatedAcceleratorPortalStateWriteBundle: buildUpdatedAcceleratorPortalStateMock,
}));

vi.mock("@/lib/accelerator/tenant-controller/load-tenant-portfolio-index", () => ({
  loadTenantPortfolioIndexFromPublishedPortals: loadTenantPortfolioIndexFromPublishedPortalsMock,
}));

vi.mock("@/lib/accelerator/background-jobs/tenant-index-projections", () => ({
  persistTenantPortfolioIndexProjection: persistTenantPortfolioIndexProjectionMock,
}));

vi.mock("@/lib/accelerator/records/service", () => ({
  syncAcceleratorRecordFromPortalSnapshot: syncAcceleratorRecordFromPortalSnapshotMock,
}));

describe("dispatch founder profile mutation", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    buildUpdatedAcceleratorPortalStateMock.mockReturnValue({
      portalState: {
        vertical: "accelerator",
      },
      portalStateGated: {
        vertical: "accelerator",
      },
    });
    applyAtomicAcceleratorPortalMutationMock.mockResolvedValue({
      eventIds: ["evt-1"],
      jobs: [
        {
          jobType: "accelerator.tenant-index.refresh",
          jobId: "job-1",
          duplicate: false,
          idempotencyKey: "refresh-1",
        },
      ],
    });
    loadTenantPortfolioIndexFromPublishedPortalsMock.mockResolvedValue({
      tenant: {
        id: "tenant-1",
        slug: "bfn-uoft",
        name: "BFN Incubator UofT",
        hostname: "bfn-uoft.coarray.com",
      },
      generatedAt: "2026-04-30T12:00:00.000Z",
      source: "published_snapshot",
      records: [],
      recordCount: 0,
    });
    persistTenantPortfolioIndexProjectionMock.mockResolvedValue({
      generatedAt: "2026-04-30T12:00:00.000Z",
      refreshedAt: "2026-04-30T12:00:00.000Z",
      recordCount: 0,
    });
    syncAcceleratorRecordFromPortalSnapshotMock.mockResolvedValue(null);
  });

  it("routes founder-visible truth, event audit, and queue work through the shared atomic mutation path", async () => {
    const currentDraft = buildFounderProfileDraft(buildBfnSamplePortalDataPack());
    const context = {
      portal: {
        id: "portal-1",
        tenant_id: "tenant-1",
        name: "Sora Health",
      },
      snapshot: {
        acceleratorDataPack: buildBfnSamplePortalDataPack(),
        portfolioState: null,
      },
      claimState: {
        founderClaimed: false,
        claimantParticipantId: null,
        claimantUserId: null,
        claimantEmail: null,
      },
    };

    const { dispatchFounderProfileMutation } = await import("@/lib/accelerator/portfolio/dispatch-founder-profile-mutation");
    const db = createSupabaseMock(() => ({ data: null, error: null }));
    const result = await dispatchFounderProfileMutation({
      db: db as never,
      context: context as never,
      currentDraft,
      widgetId: "founder_snapshot",
      updates: {
        founderBio: "Updated founder bio",
      },
      source: "founder_portal_update",
      summary: "Founder updated Founder snapshot.",
      eventType: "founder_portal_updated",
      actorId: "user-1",
      at: "2026-04-30T12:00:00.000Z",
      additionalBackgroundJobs: [
        {
          jobType: "accelerator.proposal.persist",
          payload: {
            tenantId: "tenant-1",
            portalId: "portal-1",
            proposalId: "proposal-1",
          },
          tenantId: "tenant-1",
          idempotencyKey: "proposal-persist-1",
        },
      ],
      buildEventPayload: ({ nextProfile, startupName, changedCanonicalPaths }) => ({
        founderName: nextProfile.founderName,
        startupName,
        changedCanonicalPaths,
      }),
    });

    expect(applyAtomicAcceleratorPortalMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      engagementId: "portal-1",
      tenantId: "tenant-1",
      portalName: expect.any(String),
      portalState: {
        vertical: "accelerator",
      },
      events: expect.arrayContaining([
        expect.objectContaining({
          eventType: "founder_portal_updated",
          actorId: "user-1",
          actorType: "user",
          payload: expect.objectContaining({
            portalBlockStreamVersion: 1,
            portalBlockStream: expect.objectContaining({
              streamKind: "profile_mutation",
              tokens: [
                expect.objectContaining({
                  kind: "profile_patch",
                  blockId: "founderBio",
                }),
              ],
            }),
          }),
        }),
      ]),
      backgroundJobs: expect.arrayContaining([
        expect.objectContaining({
          jobType: "accelerator.tenant-index.refresh",
          payload: {
            tenantId: "tenant-1",
            portalId: "portal-1",
            reason: "founder_portal_updated",
            triggerEventType: "founder_portal_updated",
          },
        }),
        expect.objectContaining({
          jobType: "accelerator.proposal.persist",
          payload: {
            tenantId: "tenant-1",
            portalId: "portal-1",
            proposalId: "proposal-1",
          },
        }),
      ]),
    }));
    expect(loadTenantPortfolioIndexFromPublishedPortalsMock).toHaveBeenCalledWith({
      db,
      tenantId: "tenant-1",
    });
    expect(persistTenantPortfolioIndexProjectionMock).toHaveBeenCalledWith(expect.objectContaining({
      db,
      reason: "founder_portal_updated",
      triggerEventType: "founder_portal_updated",
      portalId: "portal-1",
      index: expect.objectContaining({
        source: "controller_projection",
      }),
    }));
    expect(syncAcceleratorRecordFromPortalSnapshotMock).toHaveBeenCalledWith(expect.objectContaining({
      source: "portal_profile_update",
      actorType: "user",
      metadataJson: expect.objectContaining({
        source: "founder_portal_update",
        sourceLabel: "Founder edit",
        sourceTrustTier: "self_asserted_unverified",
        portalBlockStreamVersion: 1,
        portalBlockStream: expect.objectContaining({
          streamKind: "profile_mutation",
        }),
      }),
    }));
    expect(result.eventId).toBe("evt-1");
  });

  it("writes operator-override conflict flags into portfolio provenance when requested", async () => {
    const currentDraft = buildFounderProfileDraft(buildBfnSamplePortalDataPack());
    const context = {
      portal: {
        id: "portal-1",
        tenant_id: "tenant-1",
        name: "Sora Health",
      },
      snapshot: {
        acceleratorDataPack: buildBfnSamplePortalDataPack(),
        portfolioState: applyPortfolioStoredStateMutation({
          source: "founder_portal_update",
          changedCanonicalPaths: ["snapshot.bio"],
          at: "2026-04-29T10:00:00.000Z",
          summary: "Founder updated founder note.",
          widgetId: "founder_snapshot",
        }),
      },
      claimState: {
        founderClaimed: false,
        claimantParticipantId: null,
        claimantUserId: null,
        claimantEmail: null,
      },
    };

    const { dispatchFounderProfileMutation } = await import("@/lib/accelerator/portfolio/dispatch-founder-profile-mutation");
    const db = createSupabaseMock(() => ({ data: null, error: null }));
    await dispatchFounderProfileMutation({
      db: db as never,
      context: context as never,
      currentDraft,
      widgetId: "founder_snapshot",
      updates: {
        founderBio: "Operator-refined founder bio",
      },
      source: "operator_update",
      markOperatorOverrides: true,
      summary: "Operator approved a founder bio rewrite.",
      eventType: "accelerator_portal_updated",
      actorId: "operator-1",
      actorType: "operator",
      at: "2026-04-30T12:00:00.000Z",
      buildEventPayload: () => ({}),
    });

    expect(buildUpdatedAcceleratorPortalStateMock).toHaveBeenCalledWith(expect.objectContaining({
      portfolioState: expect.objectContaining({
        provenance: expect.objectContaining({
          "snapshot.bio": expect.objectContaining({
            source: "operator_update",
            trustTier: "operator_confirmed",
            conflictFlag: "operator_override",
            conflictUpdatedAt: "2026-04-30T12:00:00.000Z",
          }),
        }),
      }),
    }));
    expect(syncAcceleratorRecordFromPortalSnapshotMock).toHaveBeenCalledWith(expect.objectContaining({
      source: "proposal_review",
      actorType: "operator",
      metadataJson: expect.objectContaining({
        source: "operator_update",
        sourceLabel: "Operator edit",
        sourceTrustTier: "operator_confirmed",
      }),
    }));
  });
});
