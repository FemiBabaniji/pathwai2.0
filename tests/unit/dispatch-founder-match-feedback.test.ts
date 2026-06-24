import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildBfnSamplePortalDataPack } from "@/lib/accelerator/demo/bfn-sample-portal";

const { applyAtomicAcceleratorPortalMutationMock } = vi.hoisted(() => ({
  applyAtomicAcceleratorPortalMutationMock: vi.fn(),
}));
const { buildUpdatedAcceleratorPortalStateMock } = vi.hoisted(() => ({
  buildUpdatedAcceleratorPortalStateMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/portfolio/apply-atomic-accelerator-portal-mutation", () => ({
  applyAtomicAcceleratorPortalMutation: applyAtomicAcceleratorPortalMutationMock,
}));

vi.mock("@/lib/accelerator/update-packet/service", () => ({
  buildUpdatedAcceleratorPortalState: buildUpdatedAcceleratorPortalStateMock,
}));

describe("dispatch founder match feedback", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    buildUpdatedAcceleratorPortalStateMock.mockReturnValue({
      vertical: "accelerator",
    });
    applyAtomicAcceleratorPortalMutationMock.mockResolvedValue({
      eventIds: ["evt-match-feedback-1"],
      jobs: [],
    });
  });

  it("persists founder match outcomes through the shared atomic portal mutation path", async () => {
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
        founderClaimed: true,
        claimantParticipantId: "participant-1",
        claimantUserId: "user-1",
        claimantEmail: "naomi@example.com",
      },
    };

    const { dispatchFounderMatchFeedback } = await import("@/lib/accelerator/portfolio/dispatch-founder-match-feedback");
    const result = await dispatchFounderMatchFeedback({
      db: {} as never,
      context: context as never,
      actorId: "user-1",
      sourcePortalId: "portal-1",
      targetPortalId: "portal-2",
      targetFounderName: "Bianca Reed",
      targetStartupName: "Beacon Care",
      outcome: "useful",
      at: "2026-05-03T12:00:00.000Z",
    });

    expect(applyAtomicAcceleratorPortalMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      engagementId: "portal-1",
      tenantId: "tenant-1",
      portalState: {
        vertical: "accelerator",
      },
      events: [
        expect.objectContaining({
          eventType: "accelerator_founder_network_outcome_recorded",
          actorId: "user-1",
          payload: expect.objectContaining({
            sourcePortalId: "portal-1",
            targetPortalId: "portal-2",
            outcome: "useful",
            feedback: expect.objectContaining({
              usefulAt: "2026-05-03T12:00:00.000Z",
              targetFounderName: "Bianca Reed",
              targetStartupName: "Beacon Care",
            }),
          }),
        }),
      ],
      backgroundJobs: [
        expect.objectContaining({
          jobType: "accelerator.analytics-health.refresh",
          payload: {
            tenantId: "tenant-1",
            portalId: "portal-1",
            reason: "accelerator_founder_network_outcome_recorded",
            triggerEventType: "accelerator_founder_network_outcome_recorded",
          },
        }),
      ],
    }));
    expect(result.feedback.usefulAt).toBe("2026-05-03T12:00:00.000Z");
    expect(result.eventId).toBe("evt-match-feedback-1");
  });
});
