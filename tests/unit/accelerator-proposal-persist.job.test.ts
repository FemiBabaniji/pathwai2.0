import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  loadAcceleratorPortalContextMock,
  loadPersistedPortfolioProposalProjectionMock,
  persistPortfolioProposalProjectionMock,
} = vi.hoisted(() => ({
  loadAcceleratorPortalContextMock: vi.fn(),
  loadPersistedPortfolioProposalProjectionMock: vi.fn(),
  persistPortfolioProposalProjectionMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/update-packet/service", () => ({
  loadAcceleratorPortalContext: loadAcceleratorPortalContextMock,
}));

vi.mock("@/lib/accelerator/background-jobs/proposal-projections", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/background-jobs/proposal-projections")>("@/lib/accelerator/background-jobs/proposal-projections");
  return {
    ...actual,
    loadPersistedPortfolioProposalProjection: loadPersistedPortfolioProposalProjectionMock,
    persistPortfolioProposalProjection: persistPortfolioProposalProjectionMock,
  };
});

describe("accelerator proposal persist job", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("persists the latest proposal lifecycle and preserves the last known source submission when stored state is trimmed", async () => {
    loadAcceleratorPortalContextMock.mockResolvedValue({
      snapshot: {
        portfolioState: {
          provenance: {},
          latestActivity: [],
          contextSubmissions: [],
          proposals: [
            {
              id: "proposal-1",
              portalId: "portal-1",
              widgetIds: ["open_to"],
              sourceSubmissionId: "submission-1",
              summary: "Open To proposal ready for review.",
              inputKind: "update",
              changes: [],
              status: "edited",
              createdAt: "2026-04-30T12:00:00.000Z",
              confirmedAt: null,
            },
          ],
        },
      },
    });
    loadPersistedPortfolioProposalProjectionMock.mockResolvedValue({
      proposalId: "proposal-1",
      tenantId: "tenant-1",
      portalId: "portal-1",
      sourceSubmissionId: "submission-1",
      proposal: {
        id: "proposal-1",
        portalId: "portal-1",
        widgetIds: ["open_to"],
        sourceSubmissionId: "submission-1",
        summary: "Open To proposal ready for review.",
        inputKind: "update",
        changes: [],
        status: "proposed",
        createdAt: "2026-04-30T12:00:00.000Z",
        confirmedAt: null,
      },
      sourceSubmission: {
        id: "submission-1",
        portalId: "portal-1",
        actorId: "user-1",
        actorType: "founder",
        kind: "update",
        widgetId: "open_to",
        text: "Please sharpen our asks.",
        fileRef: null,
        metadata: {},
        createdAt: "2026-04-30T12:00:00.000Z",
      },
      projectedAt: "2026-04-30T12:01:00.000Z",
      lastReason: "founder_ai_enrichment_proposed",
      lastTriggerEventType: "founder_ai_enrichment_proposed",
    });
    persistPortfolioProposalProjectionMock.mockResolvedValue({
      proposalId: "proposal-1",
      tenantId: "tenant-1",
      portalId: "portal-1",
      projectedAt: "2026-04-30T12:05:00.000Z",
      status: "edited",
    });

    const { acceleratorProposalPersistJob } = await import("@/jobs/accelerator-proposal-persist");
    const result = await acceleratorProposalPersistJob.handler({
      db: {} as never,
      job: {
        id: "job-1",
        jobName: "accelerator.proposal.persist",
        payload: {
          tenantId: "tenant-1",
          portalId: "portal-1",
          proposalId: "proposal-1",
          reason: "founder_ai_enrichment_edited",
          triggerEventType: "founder_ai_enrichment_edited",
        },
        tenantId: "tenant-1",
        attempts: 1,
        maxAttempts: 4,
        scheduledFor: "2026-04-30T12:05:00.000Z",
        lockedBy: "worker-1",
        idempotencyKey: "proposal:1",
        status: "processing",
        errorMessage: null,
      },
      workerId: "worker-1",
      now: new Date("2026-04-30T12:05:00.000Z"),
    });

    expect(loadPersistedPortfolioProposalProjectionMock).toHaveBeenCalledWith({
      db: {} as never,
      tenantId: "tenant-1",
      portalId: "portal-1",
      proposalId: "proposal-1",
    });
    expect(persistPortfolioProposalProjectionMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      portalId: "portal-1",
      proposal: expect.objectContaining({
        id: "proposal-1",
        status: "edited",
      }),
      sourceSubmission: expect.objectContaining({
        id: "submission-1",
        kind: "update",
      }),
      reason: "founder_ai_enrichment_edited",
      triggerEventType: "founder_ai_enrichment_edited",
    }));
    expect(result).toMatchObject({
      proposalId: "proposal-1",
      status: "edited",
      hasSourceSubmission: true,
    });
  });
});
