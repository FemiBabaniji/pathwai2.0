import { describe, expect, it, vi } from "vitest";
import { startOrSignalMemberIntakeTemporalWorkflow } from "@/lib/accelerator/app-runtime/member-intake-temporal-start";
import type { AcceleratorSourceEventIngestionTemporalInput } from "@/lib/accelerator/orchestration/temporal/client";

describe("member intake Temporal start path", () => {
  it("signals the workflow after start so runtime timers are operator-controlled", async () => {
    const signal = vi.fn();
    const input = sourceInput();
    const client = {
      workflow: {
        getHandle: vi.fn(() => ({ signal, workflowId: "source-workflow" })),
        start: vi.fn(async () => ({
          firstExecutionRunId: null,
          workflowId: "source-workflow",
        })),
      },
    };

    const result = await startOrSignalMemberIntakeTemporalWorkflow({
      client,
      input,
      payload: { intakeRequestId: "request-1" },
    });

    expect(result).toMatchObject({ ok: true, workflowId: "source-workflow" });
    expect(signal).toHaveBeenCalledWith("source_event_received", { intakeRequestId: "request-1" });
  });

  it("signals an already-running workflow when the client throws duplicate start", async () => {
    const signal = vi.fn();
    const client = {
      workflow: {
        getHandle: vi.fn(() => ({ describe: async () => ({}), signal, workflowId: "source-workflow" })),
        start: vi.fn(async () => {
          throw Object.assign(new Error("workflow already started"), { name: "WorkflowExecutionAlreadyStartedError" });
        }),
      },
    };

    const result = await startOrSignalMemberIntakeTemporalWorkflow({
      client,
      input: sourceInput(),
      payload: { submissionId: "submission-1" },
    });

    expect(result.ok).toBe(true);
    expect(signal).toHaveBeenCalledWith("source_event_received", { submissionId: "submission-1" });
  });

  it("returns retryable failure when duplicate-start attach cannot signal the workflow", async () => {
    const signalError = new Error("Temporal signal transport unavailable");
    const client = {
      workflow: {
        getHandle: vi.fn(() => ({
          describe: async () => ({}),
          signal: vi.fn(async () => { throw signalError; }),
          workflowId: "source-workflow",
        })),
        start: vi.fn(async () => {
          throw Object.assign(new Error("workflow already started"), { name: "WorkflowExecutionAlreadyStartedError" });
        }),
      },
    };

    const result = await startOrSignalMemberIntakeTemporalWorkflow({
      client,
      input: sourceInput(),
      payload: { submissionId: "submission-1" },
    });

    expect(result).toEqual({ ok: false, error: signalError });
  });
});

function sourceInput(): AcceleratorSourceEventIngestionTemporalInput {
  return {
    actorId: "member-1",
    blueprintId: "blueprint-1",
    blueprintReleaseId: "release-1",
    businessFunctionIds: ["function-1"],
    contractLanguageManifestHash: "manifest-1",
    externalId: "source-event-1",
    inputHash: "input-hash-1",
    normalizedPayload: { fields: {} },
    objectClass: "member",
    occurredAt: "2026-05-16T12:00:00.000Z",
    portalId: "portal-1",
    rawPayloadRef: null,
    releaseId: "release-1",
    sourceIntake: null,
    sourceKind: "portal_form",
    tenantId: "tenant-1",
  };
}
