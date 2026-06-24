import { beforeEach, describe, expect, it, vi } from "vitest";

const TEST_TIMEOUT_MS = 15_000;

const {
  processAcceleratorDocumentContextMock,
  loadAcceleratorPortalContextMock,
  buildUpdatedAcceleratorPortalStateWriteBundleMock,
  applyAtomicAcceleratorPortalMutationMock,
  applyPortfolioDocumentProcessingMutationMock,
  recordImmigrationDocumentGovernanceEventMock,
  linkAcceleratorRecordDocumentContextMock,
  getEngagementFileUrlMock,
} = vi.hoisted(() => ({
  processAcceleratorDocumentContextMock: vi.fn(),
  loadAcceleratorPortalContextMock: vi.fn(),
  buildUpdatedAcceleratorPortalStateWriteBundleMock: vi.fn(() => ({
    portalState: { id: "portal-state-1" },
    portalStateGated: { id: "portal-state-gated-1" },
  })),
  applyAtomicAcceleratorPortalMutationMock: vi.fn(),
  applyPortfolioDocumentProcessingMutationMock: vi.fn((args) => ({
    documentProcessing: {
      [String(args.fileRef).toLowerCase()]: {
        status: args.status,
        policy: null,
        chunkCount: args.chunkCount ?? null,
        contentHash: args.contentHash ?? null,
        contextId: args.contextId ?? null,
        error: args.error ?? null,
      },
    },
  })),
  recordImmigrationDocumentGovernanceEventMock: vi.fn().mockResolvedValue(undefined),
  linkAcceleratorRecordDocumentContextMock: vi.fn().mockResolvedValue(undefined),
  getEngagementFileUrlMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/document-context", () => ({
  processAcceleratorDocumentContext: processAcceleratorDocumentContextMock,
}));

vi.mock("@/lib/accelerator/portfolio/provenance", () => ({
  applyPortfolioDocumentProcessingMutation: applyPortfolioDocumentProcessingMutationMock,
  buildPortfolioDocumentProcessingKey: vi.fn((fileRef: string) => String(fileRef).toLowerCase()),
}));

vi.mock("@/lib/accelerator/update-packet/service", () => ({
  loadAcceleratorPortalContext: loadAcceleratorPortalContextMock,
  buildUpdatedAcceleratorPortalStateWriteBundle: buildUpdatedAcceleratorPortalStateWriteBundleMock,
}));

vi.mock("@/lib/accelerator/portfolio/apply-atomic-accelerator-portal-mutation", () => ({
  applyAtomicAcceleratorPortalMutation: applyAtomicAcceleratorPortalMutationMock,
}));

vi.mock("@/lib/immigration/document-audit", () => ({
  recordImmigrationDocumentGovernanceEvent: recordImmigrationDocumentGovernanceEventMock,
}));

vi.mock("@/lib/accelerator/records/service", () => ({
  linkAcceleratorRecordDocumentContext: linkAcceleratorRecordDocumentContextMock,
}));

vi.mock("@/lib/engagement/storage", () => ({
  getEngagementFileUrl: getEngagementFileUrlMock,
}));

const immigrationFileRef = "/api/i/portal/maple-pathway/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Fpassport.pdf";

function createPortalContext() {
  return {
    portal: {
      id: "portal-1",
      name: "Maple Pathway",
    },
    template: {
      productConfig: null,
    },
    snapshot: {
      template: {
        productConfig: null,
      },
      acceleratorDataPack: {
        documents: {
          deck: null,
          resources: [
            {
              href: immigrationFileRef,
              storagePath: "engagements/portal-1/documents/passport.pdf",
              label: "Passport",
            },
          ],
        },
      },
      portfolioState: null,
    },
  };
}

describe("accelerator document context process job", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    loadAcceleratorPortalContextMock.mockResolvedValue(createPortalContext());
    applyAtomicAcceleratorPortalMutationMock.mockResolvedValue({
      eventIds: [],
      jobs: [],
    });
    getEngagementFileUrlMock.mockResolvedValue("https://signed.example.com/fresh-passport.pdf");
  });

  it("persists processing and ready states and records immigration diagnostics for immigration jobs", async () => {
    processAcceleratorDocumentContextMock.mockResolvedValue({
      contextId: "context-1",
      status: "ready",
      chunkCount: 3,
      contentHash: "hash-1",
      sourceKind: "pdf",
    });

    const { acceleratorDocumentContextProcessJob } = await import("@/jobs/accelerator-document-context-process");
    const result = await acceleratorDocumentContextProcessJob.handler({
      db: {} as never,
      job: {
        id: "job-1",
        jobName: "accelerator.document-context.process",
        payload: {
          tenantId: "tenant-1",
          portalId: "portal-1",
          fileRef: immigrationFileRef,
          label: "Passport",
          contentType: "application/pdf",
          documentClassification: "passport",
          portalGroup: "reference",
          contentOrigin: "upload",
          runtimeFamily: "immigration",
        },
        tenantId: "tenant-1",
        attempts: 1,
        maxAttempts: 4,
        scheduledFor: "2026-05-04T12:00:00.000Z",
        lockedBy: "worker-1",
        idempotencyKey: null,
        status: "processing",
        errorMessage: null,
      },
      workerId: "worker-1",
      now: new Date("2026-05-04T12:00:00.000Z"),
    });

    expect(processAcceleratorDocumentContextMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      portalId: "portal-1",
      fileRef: immigrationFileRef,
      label: "Passport",
    }));
    expect(applyPortfolioDocumentProcessingMutationMock).toHaveBeenNthCalledWith(1, expect.objectContaining({
      fileRef: immigrationFileRef,
      status: "processing",
    }));
    expect(applyPortfolioDocumentProcessingMutationMock).toHaveBeenNthCalledWith(2, expect.objectContaining({
      fileRef: immigrationFileRef,
      status: "ready",
      chunkCount: 3,
      contentHash: "hash-1",
      contextId: "context-1",
    }));
    expect(applyAtomicAcceleratorPortalMutationMock).toHaveBeenCalledTimes(2);
    expect(recordImmigrationDocumentGovernanceEventMock).toHaveBeenCalledWith(expect.objectContaining({
      eventKind: "process_completed",
      tenantId: "tenant-1",
      portalId: "portal-1",
      resourceId: immigrationFileRef,
      extra: expect.objectContaining({
        operation: "processing",
        jobId: "job-1",
        resultStatus: "ready",
      }),
    }));
    expect(result).toMatchObject({
      jobId: "job-1",
      tenantId: "tenant-1",
      portalId: "portal-1",
      fileRef: immigrationFileRef,
      runtimeFamily: "immigration",
      status: "ready",
      chunkCount: 3,
      contextId: "context-1",
      budgetStatus: "within_budget",
    });
  }, TEST_TIMEOUT_MS);

  it("persists an error state and records an immigration failure event when processing fails", async () => {
    processAcceleratorDocumentContextMock.mockRejectedValue(new Error("Embedding generation failed."));

    const { acceleratorDocumentContextProcessJob } = await import("@/jobs/accelerator-document-context-process");

    await expect(acceleratorDocumentContextProcessJob.handler({
      db: {} as never,
      job: {
        id: "job-2",
        jobName: "accelerator.document-context.process",
        payload: {
          tenantId: "tenant-1",
          portalId: "portal-1",
          fileRef: immigrationFileRef,
          label: "Passport",
          contentType: "application/pdf",
          runtimeFamily: "immigration",
        },
        tenantId: "tenant-1",
        attempts: 1,
        maxAttempts: 4,
        scheduledFor: "2026-05-04T12:00:00.000Z",
        lockedBy: "worker-1",
        idempotencyKey: "job-key-1",
        status: "processing",
        errorMessage: null,
      },
      workerId: "worker-1",
      now: new Date("2026-05-04T12:00:00.000Z"),
    })).rejects.toThrow("Embedding generation failed.");

    expect(applyPortfolioDocumentProcessingMutationMock).toHaveBeenNthCalledWith(1, expect.objectContaining({
      status: "processing",
    }));
    expect(applyPortfolioDocumentProcessingMutationMock).toHaveBeenNthCalledWith(2, expect.objectContaining({
      status: "error",
      error: "Embedding generation failed.",
    }));
    expect(recordImmigrationDocumentGovernanceEventMock).toHaveBeenCalledWith(expect.objectContaining({
      eventKind: "process_failed",
      reason: "Embedding generation failed.",
      extra: expect.objectContaining({
        operation: "processing",
        jobId: "job-2",
        idempotencyKey: "job-key-1",
      }),
    }));
  }, TEST_TIMEOUT_MS);

  it("refreshes queued upload signed URLs before processing", async () => {
    processAcceleratorDocumentContextMock.mockResolvedValue({
      contextId: "context-2",
      status: "ready",
      chunkCount: 7,
      contentHash: "hash-2",
      sourceKind: "pdf",
    });

    const { acceleratorDocumentContextProcessJob } = await import("@/jobs/accelerator-document-context-process");
    await acceleratorDocumentContextProcessJob.handler({
      db: {} as never,
      job: {
        id: "job-queued-upload",
        jobName: "accelerator.document-context.process",
        payload: {
          tenantId: "tenant-1",
          portalId: "portal-1",
          fileRef: immigrationFileRef,
          processingFileRef: "https://signed.example.com/stale-passport.pdf",
          label: "Passport",
          contentType: "application/pdf",
          runtimeFamily: "immigration",
        },
        tenantId: "tenant-1",
        attempts: 1,
        maxAttempts: 4,
        scheduledFor: "2026-05-04T12:00:00.000Z",
        lockedBy: "worker-1",
        idempotencyKey: null,
        status: "processing",
        errorMessage: null,
      },
      workerId: "worker-1",
      now: new Date("2026-05-04T12:00:00.000Z"),
    });

    expect(getEngagementFileUrlMock).toHaveBeenCalledWith(
      {},
      "engagements/portal-1/documents/passport.pdf",
    );
    expect(processAcceleratorDocumentContextMock).toHaveBeenCalledWith(expect.objectContaining({
      fileRef: "https://signed.example.com/fresh-passport.pdf",
    }));
  }, TEST_TIMEOUT_MS);

  it("fails closed with a non-retryable queue error when tenant identity is missing", async () => {
    const { acceleratorDocumentContextProcessJob } = await import("@/jobs/accelerator-document-context-process");
    const { NonRetryableQueueJobError } = await import("@/lib/queue/errors");

    await expect(acceleratorDocumentContextProcessJob.handler({
      db: {} as never,
      job: {
        id: "job-3",
        jobName: "accelerator.document-context.process",
        payload: {
          portalId: "portal-1",
          fileRef: immigrationFileRef,
          label: "Passport",
          runtimeFamily: "immigration",
        },
        tenantId: null,
        attempts: 1,
        maxAttempts: 4,
        scheduledFor: "2026-05-04T12:00:00.000Z",
        lockedBy: "worker-1",
        idempotencyKey: null,
        status: "processing",
        errorMessage: null,
      },
      workerId: "worker-1",
      now: new Date("2026-05-04T12:00:00.000Z"),
    })).rejects.toBeInstanceOf(NonRetryableQueueJobError);
  }, TEST_TIMEOUT_MS);
});
