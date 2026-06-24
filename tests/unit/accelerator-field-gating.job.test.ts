import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, findRpcCall } from "../helpers/supabase";

const {
  applyAcceleratorFieldAccessGateMock,
  revokeAcceleratorFieldAccessGateMock,
} = vi.hoisted(() => ({
  applyAcceleratorFieldAccessGateMock: vi.fn(),
  revokeAcceleratorFieldAccessGateMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/records/service", () => ({
  applyAcceleratorFieldAccessGate: applyAcceleratorFieldAccessGateMock,
  revokeAcceleratorFieldAccessGate: revokeAcceleratorFieldAccessGateMock,
}));

describe("accelerator field gating jobs", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("runs the apply job through the records service with the queue payload", async () => {
    const db = {} as never;
    applyAcceleratorFieldAccessGateMock.mockResolvedValue({
      tenantId: "tenant-1",
      fieldPath: "venture.oneLiner",
      aggregateOwner: "venture",
      processedCount: 4,
      gatedCount: 3,
      skippedCount: 1,
      operations: [],
    });

    const { acceleratorFieldGatingApplyJob } = await import("@/jobs/accelerator-field-gating-apply");
    const result = await acceleratorFieldGatingApplyJob.handler({
      db,
      job: {
        id: "job-1",
        jobName: "accelerator.field-gating.apply",
        payload: {
          tenantId: "tenant-1",
          fieldPath: "venture.oneLiner",
          reason: "policy tightened",
          actorId: "system-migration",
          actorType: "system",
          maxRecords: 25,
        },
        tenantId: "tenant-1",
        attempts: 1,
        maxAttempts: 4,
        scheduledFor: "2026-05-13T12:00:00.000Z",
        lockedBy: "worker-1",
        idempotencyKey: "field-gate:1",
        status: "processing",
        errorMessage: null,
      },
      workerId: "worker-1",
      now: new Date("2026-05-13T12:00:00.000Z"),
    });

    expect(applyAcceleratorFieldAccessGateMock).toHaveBeenCalledWith({
      db,
      tenantId: "tenant-1",
      fieldPath: "venture.oneLiner",
      portalId: null,
      actorId: "system-migration",
      actorType: "system",
      reason: "policy tightened",
      maxRecords: 25,
    });
    expect(result).toMatchObject({
      processedCount: 4,
      gatedCount: 3,
      skippedCount: 1,
    });
  });

  it("runs the revoke job and records field_ungated engagement events for each restored portal", async () => {
    revokeAcceleratorFieldAccessGateMock.mockResolvedValue({
      tenantId: "tenant-1",
      fieldPath: "venture.oneLiner",
      processedCount: 1,
      revokedCount: 1,
      skippedCount: 0,
      operations: [{
        portalId: "portal-1",
        founderId: "founder-1",
        ventureId: "venture-1",
        accessGateId: "gate-1",
        restored: true,
      }],
    });
    const db = createSupabaseMock(
      () => ({ data: null, error: null }),
      () => ({ data: "event-1", error: null }),
    );

    const { acceleratorFieldGatingRevokeJob } = await import("@/jobs/accelerator-field-gating-revoke");
    const result = await acceleratorFieldGatingRevokeJob.handler({
      db: db as never,
      job: {
        id: "job-2",
        jobName: "accelerator.field-gating.revoke",
        payload: {
          tenantId: "tenant-1",
          fieldPath: "venture.oneLiner",
          portalId: "portal-1",
          reason: "founder approved publication",
          actorId: "operator-1",
          actorType: "operator",
        },
        tenantId: "tenant-1",
        attempts: 1,
        maxAttempts: 4,
        scheduledFor: "2026-05-13T12:10:00.000Z",
        lockedBy: "worker-1",
        idempotencyKey: "field-ungate:1",
        status: "processing",
        errorMessage: null,
      },
      workerId: "worker-1",
      now: new Date("2026-05-13T12:10:00.000Z"),
    });

    expect(revokeAcceleratorFieldAccessGateMock).toHaveBeenCalledWith({
      db: db,
      tenantId: "tenant-1",
      fieldPath: "venture.oneLiner",
      portalId: "portal-1",
      actorId: "operator-1",
      actorType: "operator",
      reason: "founder approved publication",
      maxRecords: null,
    });
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "field_ungated"
      && (call.args as Record<string, unknown>).p_engagement_id === "portal-1"
    ))).toBeTruthy();
    expect(result).toMatchObject({
      revokedCount: 1,
      eventCount: 1,
    });
  });
});
