import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  applyAtomicAcceleratorPortalMutationMock,
  buildUpdatedAcceleratorPortalStateWriteBundleMock,
} = vi.hoisted(() => ({
  applyAtomicAcceleratorPortalMutationMock: vi.fn(),
  buildUpdatedAcceleratorPortalStateWriteBundleMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/portfolio/apply-atomic-accelerator-portal-mutation", () => ({
  applyAtomicAcceleratorPortalMutation: applyAtomicAcceleratorPortalMutationMock,
}));

vi.mock("@/lib/accelerator/update-packet/service", () => ({
  buildUpdatedAcceleratorPortalStateWriteBundle: buildUpdatedAcceleratorPortalStateWriteBundleMock,
}));

describe("dispatch founder request opened", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    buildUpdatedAcceleratorPortalStateWriteBundleMock.mockReturnValue({
      portalState: {
        vertical: "accelerator",
      },
      portalStateGated: null,
    });
    applyAtomicAcceleratorPortalMutationMock.mockResolvedValue({
      eventIds: ["evt-1"],
      jobs: [],
    });
  });

  it("records a request-opened telemetry event without mutating portal state", async () => {
    const { dispatchFounderRequestOpened } = await import("@/lib/accelerator/portfolio/dispatch-founder-request-opened");
    await dispatchFounderRequestOpened({
      db: {} as never,
      context: {
        portal: {
          id: "portal-1",
          tenant_id: "tenant-1",
          name: "Sora Health",
        },
        snapshot: {
          portalState: {
            vertical: "accelerator",
          },
        },
      } as never,
      request: {
        id: "request-1",
        campaignId: "campaign-1",
        questionnaireId: "questionnaire-1",
        title: "Quarterly founder check-in",
        targetWidgetId: "venture_summary",
      } as never,
      questionnaire: {
        id: "questionnaire-1",
        title: "Quarterly founder check-in",
      } as never,
      actorId: "user-1",
      actorType: "user",
      at: "2026-05-06T12:00:00.000Z",
      metadata: {
        source: "founder_portal_request_opened",
      },
    });

    expect(applyAtomicAcceleratorPortalMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      engagementId: "portal-1",
      tenantId: "tenant-1",
      portalState: {
        vertical: "accelerator",
      },
      events: [
        expect.objectContaining({
          eventType: "founder_request_opened",
          payload: expect.objectContaining({
            requestId: "request-1",
            campaignId: "campaign-1",
            questionnaireId: "questionnaire-1",
            requestTitle: "Quarterly founder check-in",
            questionnaireTitle: "Quarterly founder check-in",
            openedAt: "2026-05-06T12:00:00.000Z",
          }),
        }),
      ],
    }));
  });
});
