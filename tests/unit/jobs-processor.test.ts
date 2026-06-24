import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getQueueJobDefinitionMock,
  claimQueueJobMock,
  completeQueueJobMock,
  releaseStaleQueueJobsMock,
  retryOrDeadLetterQueueJobMock,
  seedQueueCronJobsMock,
} = vi.hoisted(() => ({
  getQueueJobDefinitionMock: vi.fn(),
  claimQueueJobMock: vi.fn(),
  completeQueueJobMock: vi.fn(),
  releaseStaleQueueJobsMock: vi.fn(),
  retryOrDeadLetterQueueJobMock: vi.fn(),
  seedQueueCronJobsMock: vi.fn(),
}));

vi.mock("@/jobs", () => ({
  getQueueJobDefinition: getQueueJobDefinitionMock,
  queueCronDefinitions: [],
  supportedQueueJobNames: ["accelerator.document-context.process"],
}));

vi.mock("@/lib/queue/client", () => ({
  claimQueueJob: claimQueueJobMock,
  completeQueueJob: completeQueueJobMock,
  releaseStaleQueueJobs: releaseStaleQueueJobsMock,
  retryOrDeadLetterQueueJob: retryOrDeadLetterQueueJobMock,
  seedQueueCronJobs: seedQueueCronJobsMock,
}));

describe("jobs processor", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    claimQueueJobMock
      .mockResolvedValueOnce({
        id: "job-1",
        jobName: "accelerator.document-context.process",
        payload: {
          tenantId: "tenant-1",
          portalId: "portal-1",
          fileRef: "/api/i/portal/maple/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Fpassport.pdf",
          label: "Passport",
          runtimeFamily: "immigration",
        },
        tenantId: "tenant-1",
        attempts: 1,
        maxAttempts: 4,
        scheduledFor: "2026-05-07T12:00:00.000Z",
        lockedBy: "worker-1",
        idempotencyKey: null,
        status: "processing",
        errorMessage: null,
      })
      .mockResolvedValueOnce(null);
    seedQueueCronJobsMock.mockResolvedValue(0);
    releaseStaleQueueJobsMock.mockResolvedValue(0);
    retryOrDeadLetterQueueJobMock.mockResolvedValue({
      status: "dead_lettered",
      scheduledFor: null,
    });
  });

  it("force-dead-letters non-retryable queue job failures with diagnostics", async () => {
    const { NonRetryableQueueJobError } = await import("@/lib/queue/errors");
    getQueueJobDefinitionMock.mockReturnValue({
      handler: vi.fn().mockRejectedValue(new NonRetryableQueueJobError(
        "Missing tenantId for accelerator document context processing job",
        {
          code: "missing_tenant_id",
          diagnostics: {
            portalId: "portal-1",
            runtimeFamily: "immigration",
          },
        },
      )),
    });

    const { processJobs } = await import("@/lib/jobs/processor");
    const result = await processJobs({} as never, {
      seedCrons: false,
      releaseStaleJobs: false,
      maxJobs: 1,
      workerId: "worker-1",
    });

    expect(retryOrDeadLetterQueueJobMock).toHaveBeenCalledWith(
      {} as never,
      expect.objectContaining({ id: "job-1" }),
      "Missing tenantId for accelerator document context processing job",
      {
        forceDeadLetter: true,
        errorCode: "missing_tenant_id",
        diagnostics: {
          portalId: "portal-1",
          runtimeFamily: "immigration",
        },
      },
    );
    expect(result.deadLettered).toBe(1);
    expect(result.retried).toBe(0);
  });
});
