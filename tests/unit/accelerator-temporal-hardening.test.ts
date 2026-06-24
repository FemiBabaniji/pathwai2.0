import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ACCELERATOR_ACTIVITY_RETRY_POLICIES } from "@/lib/accelerator/orchestration/temporal/activity-retry-policies";
import { classifyTemporalFailure } from "@/lib/accelerator/orchestration/temporal/workflow-failure-class";
import {
  resolveWorkflowSignalWaitOutcome,
  shouldBackoffForSignal,
} from "@/lib/accelerator/orchestration/temporal/workflow-signal-state";
import {
  createAcceleratorPortalAppTemporalActivities,
  createAcceleratorSourceEventTemporalActivities,
  createAcceleratorTemporalActivities,
} from "@/lib/accelerator/orchestration/temporal";

const temporalDir = "src/lib/accelerator/orchestration/temporal";

describe("accelerator Temporal production hardening", () => {
  it("uses per-activity retry ownership instead of one broad workflow proxy", () => {
    const workflows = read("workflows.ts");
    const proxies = read("workflow-activity-proxies.ts");
    const policies = ACCELERATOR_ACTIVITY_RETRY_POLICIES;

    expect(workflows).not.toContain("proxyActivities<AcceleratorTemporalActivities>");
    expect(proxies).toContain("const loadResourceContext = activityProxy");
    expect(proxies).toContain("const ingestSourceEvent = activityProxy");
    expect(proxies).toContain("const materializeProjectionOutbox = activityProxy");
    expect(proxies).toContain("const promoteArchive = activityProxy");
    expect(proxies).toContain("const verifyArchive = activityProxy");
    expect(proxies).not.toContain("idempotentStateWriteRetry");
    expect(proxies).not.toContain("export const projectionActivities = activityProxy<");
    expect(proxies).not.toContain("export const computeActivities = activityProxy<");
    expect(new Set(Object.values(policies)).size).toBe(Object.keys(policies).length);
    expect(policies.materialize_projection_outbox.maximumAttempts)
      .toBeGreaterThan(policies.advance_portal_object_state.maximumAttempts);
    expect(policies.promote_portal_app_archive_to_object_store.maximumInterval).toBe("2 minutes");
    expect(policies.verify_portal_app_archive_from_object_store.nonRetryableErrorTypes)
      .toEqual(expect.arrayContaining(["ValidationFailed"]));
    expect(policies.schedule_next_step.maximumAttempts).toBe(2);
    expect(policies.ingest_portal_source_event.nonRetryableErrorTypes)
      .toEqual(expect.arrayContaining(["OperatorReviewRequired", "StaleContract"]));
    expect(policies.activate_portal_member_access.nonRetryableErrorTypes)
      .toEqual(expect.arrayContaining(["AuthorizationFailed"]));
    expect(policies.promote_portal_app_archive_to_object_store.nonRetryableErrorTypes)
      .toBeUndefined();
  });

  it("models signal-driven timers as workflow state transitions", () => {
    const controls = read("workflow-runtime-controls.ts");
    const workflows = read("workflows.ts");

    expect(resolveWorkflowSignalWaitOutcome({
      lastSignal: "source_event_received",
      timerStep: "await_source_event_signal",
    })).toEqual({ currentStep: "signal:source_event_received", signaled: true });
    expect(resolveWorkflowSignalWaitOutcome({
      lastSignal: null,
      timerStep: "await_source_event_signal",
    })).toEqual({ currentStep: "await_source_event_signal:timeout", signaled: false });
    expect(shouldBackoffForSignal({
      signalName: "replay_requested",
      signals: new Set(["replay_requested"]),
    })).toBe(true);
    expect(controls).toContain("condition(() => received.size > 0");
    expect(controls).toContain("state.currentStep = timerStep");
    expect(controls).toContain("async backoffIfSignal");
    expect(controls).toContain("await sleep(duration)");
    expect(controls).not.toContain("1 millisecond");
    expect(workflows).toContain("sourceEventId: [input.sourceEventId]");
    expect(workflows).toContain("objectId: [input.managedObjectId ?? input.memberId ?? input.entityId]");
    expect(workflows).toContain('waitForSignalOrTimer("await_source_event_signal", "10 seconds")');
    expect(workflows).toContain("DOCUMENT_SIGNAL_BACKOFFS");
    expect(workflows).toContain("SOURCE_EVENT_SIGNAL_BACKOFFS");
    expect(workflows).toContain("backoffForSignals(SOURCE_EVENT_SIGNAL_BACKOFFS)");
  });

  it("classifies source-event workflow failures before reopening member intake", () => {
    expect(classifyTemporalFailure(
      new Error("Source event abc requires operator review before business functions can run."),
      "source_event_ingestion_failed",
    )).toBe("operator_review_required");
    expect(classifyTemporalFailure(
      new Error("Projection outbox claim missed expected pending items."),
      "source_event_ingestion_failed",
    )).toBe("projection_claim_conflict");
    expect(classifyTemporalFailure(
      new Error("Relationship tuple denied permission for app membership."),
      "source_event_ingestion_failed",
    )).toBe("authorization_failed");
    expect(classifyTemporalFailure(
      new Error("database write failed"),
      "source_event_ingestion_failed",
      "run_portal_business_functions",
    )).toBe("business_function_failed");
    expect(classifyTemporalFailure(
      new Error("archive object store failed"),
      "portal_app_provisioning_failed",
      "promote_portal_app_archive_to_object_store",
    )).toBe("portal_archive_promotion_failed");

    const workflows = read("workflows.ts");
    expect(workflows).toContain("const failureClass = classifyTemporalFailure");
    expect(workflows).toContain("state.currentStep");
    expect(workflows).toContain("mark_member_intake_workflow_failed(input, failureClass)");
    expect(workflows).toContain('failureClass: ["member_intake_failure_reopen_failed"]');
    expect(workflows).toContain('classifyTemporalFailure(error, "portal_app_provisioning_failed"');
  });

  it("keeps in-memory Temporal activity stores behind explicit local harness mode", () => {
    expect(() => createAcceleratorTemporalActivities({ db: null }))
      .toThrow("localHarness=true");
    expect(() => createAcceleratorSourceEventTemporalActivities({ db: null }))
      .toThrow("localHarness=true");
    expect(() => createAcceleratorPortalAppTemporalActivities({ db: null }))
      .toThrow("localHarness=true");
    expect(() => createAcceleratorSourceEventTemporalActivities({ db: null, localHarness: true }))
      .not.toThrow();
  });
});

function read(fileName: string) {
  return fs.readFileSync(path.join(process.cwd(), temporalDir, fileName), "utf8");
}
