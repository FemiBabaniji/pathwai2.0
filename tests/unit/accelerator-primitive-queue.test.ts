import { describe, expect, it } from "vitest";
import {
  buildAcceleratorPrimitiveQueueIdempotencyKey,
  buildAcceleratorPrimitiveQueueMetadata,
  buildPrimitiveDeadLetterReplayJob,
  getAcceleratorPrimitiveContract,
} from "@/lib/accelerator/primitives";
import { buildAcceleratorPrimitiveRelease } from "@/lib/accelerator/primitives/release";

describe("accelerator primitive queue envelope", () => {
  it("builds versioned queue metadata from primitive runtime context", () => {
    const metadata = buildAcceleratorPrimitiveQueueMetadata({
      context: {
        runId: "00000000-0000-0000-0000-000000000001",
        contract: getAcceleratorPrimitiveContract("accelerator.mutate.portal_state"),
        actor: { actorId: "actor-1", actorClass: "founder", tenantId: "tenant-1", portalId: "portal-1" },
        scope: { tenantId: "tenant-1", portalId: "portal-1", requestedSurface: "portal" },
        release: buildAcceleratorPrimitiveRelease({ createdAt: "2026-05-16T00:00:00.000Z" }),
        policy: {
          decisionId: "primitive-policy:test",
          allowed: true,
          reason: null,
          redactionMode: "none",
          auditLabels: [],
          allowedCacheTags: [],
          policyVersion: "test",
          authorizationModelVersion: "accelerator-openfga-model@2026-05-16.1",
        },
        cacheTags: [],
        inputHash: "input-hash",
        idempotencyKey: "idempotency-key",
      },
      enqueuedAt: "2026-05-16T00:00:00.000Z",
    });

    expect(metadata).toMatchObject({
      schema: "accelerator.primitive_queue_payload",
      version: 1,
      primitiveId: "accelerator.mutate.portal_state",
      primitiveRunId: "00000000-0000-0000-0000-000000000001",
      releaseId: expect.stringContaining("accelerator-release"),
      inputHash: "input-hash",
      policyDecisionId: "primitive-policy:test",
    });
  });

  it("uses semantic idempotency keys and replay hashes for dead-letter jobs", () => {
    expect(buildAcceleratorPrimitiveQueueIdempotencyKey({
      primitiveId: "accelerator.ingest.document_upload",
      tenantId: "tenant-1",
      portalId: "portal-1",
      actorId: "actor-1",
      sourceEventId: "storage/object/1",
      input: { ignoredWhenSourceEventExists: true },
    })).toBe("accelerator.ingest.document_upload:tenant-1:portal-1:actor-1:storage/object/1");

    expect(buildPrimitiveDeadLetterReplayJob({
      jobId: "job-1",
      jobName: "accelerator.document-context.process",
      primitiveId: "accelerator.index.document_context",
      releaseId: "accelerator-release:test",
      workflowRunId: "workflow-1",
      inputHash: "input-hash",
      payload: { portalId: "portal-1" },
      reason: "operator-request",
    })).toMatchObject({
      replayOfJobId: "job-1",
      replayJobName: "accelerator.document-context.process",
      primitiveId: "accelerator.index.document_context",
      releaseId: "accelerator-release:test",
      workflowRunId: "workflow-1",
      inputHash: "input-hash",
      replayReason: "operator-request",
      payloadHash: expect.any(String),
      requestedAt: expect.any(String),
    });
  });
});
