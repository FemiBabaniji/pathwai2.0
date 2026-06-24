import { describe, expect, it } from "vitest";
import {
  buildAcceleratorManagedObjectLifecycleTemporalPlan,
  createAcceleratorManagedObjectTemporalActivities,
  startAcceleratorManagedObjectLifecycleTemporalWorkflow,
} from "@/lib/accelerator/orchestration/temporal";
import {
  applySyntheticDemoAcceleratorSeed,
  SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
  SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
} from "@/lib/accelerator/demo/synthetic-demo-accelerator";
import type { AcceleratorTemporalWorkflowStartOptions } from "@/lib/accelerator/orchestration/temporal/workflow-start";
import { createStatefulSupabaseStateEngineDb } from "../helpers/accelerator-state-engine-supabase-memory";

const input = {
  tenantId: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
  managedObjectId: "managed_object_demo_founder_004",
  archetypeId: "bfn_founder_member_object",
  requestedAction: "run_ai_profile_summary",
  targetState: "enrichment_running" as const,
  actorId: "operator_demo_001",
  inputHash: "managed-object-input-hash",
  temporalWorkflowId: "temporal_workflow_managed_object_demo_004",
};

function createRecordingTemporalClient() {
  const starts: { workflowType: string; options: AcceleratorTemporalWorkflowStartOptions }[] = [];
  return {
    starts,
    client: {
      workflow: {
        start: async (workflowType: string, options: AcceleratorTemporalWorkflowStartOptions) => {
          starts.push({ workflowType, options });
          return {
            workflowId: "workflow-managed-object-1",
            firstExecutionRunId: "run-managed-object-1",
          };
        },
      },
    },
  };
}

describe("accelerator managed object Temporal workflow", () => {
  it("builds deterministic workflow identity, activities, signals, and durable failure targets", () => {
    const plan = buildAcceleratorManagedObjectLifecycleTemporalPlan(input);
    const retry = buildAcceleratorManagedObjectLifecycleTemporalPlan(input);

    expect(plan.workflowType).toBe("accelerator.workflow.managed_object_lifecycle");
    expect(plan.workerWorkflowType).toBe("acceleratorWorkflowManagedObjectLifecycle");
    expect(plan.workflowId).toBe(retry.workflowId);
    expect(plan.activities).toEqual([
      "load_managed_object_runtime_context",
      "derive_managed_object_action_decision",
      "claim_managed_object_action",
      "record_managed_object_run",
      "advance_managed_object_state",
      "record_managed_object_receipt",
      "complete_managed_object_run",
      "fail_managed_object_run",
    ]);
    expect(plan.failureRecordTargets).toEqual([
      "accelerator_managed_objects",
      "accelerator_managed_object_state_transitions",
      "accelerator_managed_object_receipts",
    ]);
  });

  it("starts through the Temporal client path without direct execution fallback", async () => {
    const temporal = createRecordingTemporalClient();
    const result = await startAcceleratorManagedObjectLifecycleTemporalWorkflow({
      client: temporal.client,
      input,
    });

    expect(temporal.starts).toHaveLength(1);
    expect(temporal.starts[0]).toMatchObject({
      workflowType: "acceleratorWorkflowManagedObjectLifecycle",
      options: {
        taskQueue: "accelerator-primitives",
        workflowId: expect.stringContaining("managed_object_demo_founder_004"),
        args: [input],
        workflowIdReusePolicy: "REJECT_DUPLICATE",
      },
    });
    expect(result).toMatchObject({
      workflowId: "workflow-managed-object-1",
      runId: "run-managed-object-1",
      started: true,
      attached: false,
    });
  });

  it("fails closed when managed-object activities are registered without a backend DB", async () => {
    const activities = createAcceleratorManagedObjectTemporalActivities({ db: null });

    await expect(activities.load_managed_object_runtime_context(input)).rejects.toThrow(
      "no local direct-execution fallback",
    );
  });

  it("runs activities against backend seeded managed-object rows and writes transition receipts", async () => {
    const memory = createStatefulSupabaseStateEngineDb();
    await applySyntheticDemoAcceleratorSeed({
      db: memory.db,
      generatedAt: "2026-05-20T00:00:00.000Z",
    });
    const activities = createAcceleratorManagedObjectTemporalActivities({
      db: memory.db as never,
      now: () => "2026-05-20T00:01:00.000Z",
    });

    const context = await activities.load_managed_object_runtime_context(input);
    const decision = await activities.derive_managed_object_action_decision(context);
    const claim = await activities.claim_managed_object_action(context, decision);
    const run = await activities.record_managed_object_run(context, claim);
    const transition = await activities.advance_managed_object_state(context, claim, run);
    const receipt = await activities.record_managed_object_receipt(context, claim, run, transition);
    const completion = await activities.complete_managed_object_run(context, run, receipt);

    expect(decision.allowed).toBe(true);
    expect(transition).toMatchObject({
      fromState: "ready_for_enrichment",
      toState: "enrichment_running",
      action: "run_ai_profile_summary",
    });
    expect(receipt.runtimeDecision).toBe("allowed");
    expect(completion).toMatchObject({
      runId: run.runId,
      receiptId: receipt.receiptId,
      status: "completed",
    });
    expect(memory.rows("accelerator_managed_object_state_transitions")).toHaveLength(1);
    expect(memory.rows("accelerator_managed_object_receipts")).toHaveLength(1);
    expect(memory.rows("accelerator_managed_object_runs")).toHaveLength(1);
    expect(memory.rows("accelerator_managed_object_activity_records")).toHaveLength(4);
    expect(memory.rows("accelerator_managed_object_runs")[0]).toMatchObject({
      tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
      status: "completed",
      completed_at: "2026-05-20T00:01:00.000Z",
    });
    expect([
      ...memory.rows("accelerator_managed_object_state_transitions"),
      ...memory.rows("accelerator_managed_object_receipts"),
      ...memory.rows("accelerator_managed_object_activity_records"),
    ].every((row) => row.tenant_uuid === SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID)).toBe(true);
    expect(memory.rows("accelerator_managed_objects").find((row) => (
      row.managed_object_id === input.managedObjectId
    ))).toMatchObject({
      current_state: "enrichment_running",
      canonical_fields_json: expect.objectContaining({
        active_temporal_workflow_id: "temporal_workflow_managed_object_demo_004",
        primitive_runs: [run.primitiveRunId],
      }),
    });
  });

  it("marks a recorded managed-object run failed and writes a failed activity record", async () => {
    const memory = createStatefulSupabaseStateEngineDb();
    await applySyntheticDemoAcceleratorSeed({
      db: memory.db,
      generatedAt: "2026-05-20T00:00:00.000Z",
    });
    const activities = createAcceleratorManagedObjectTemporalActivities({
      db: memory.db as never,
      now: () => "2026-05-20T00:03:00.000Z",
    });

    const context = await activities.load_managed_object_runtime_context(input);
    const decision = await activities.derive_managed_object_action_decision(context);
    const claim = await activities.claim_managed_object_action(context, decision);
    const run = await activities.record_managed_object_run(context, claim);
    const failure = await activities.fail_managed_object_run(context, run, "synthetic post-run failure");

    expect(failure).toMatchObject({
      runId: run.runId,
      status: "failed",
      failedAt: "2026-05-20T00:03:00.000Z",
    });
    expect(memory.rows("accelerator_managed_object_runs")[0]).toMatchObject({
      tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
      status: "failed",
      failed_at: "2026-05-20T00:03:00.000Z",
      failure_json: { errorMessage: "synthetic post-run failure" },
    });
    expect(memory.rows("accelerator_managed_object_activity_records")).toEqual([
      expect.objectContaining({
        activity_name: "record_managed_object_run",
        status: "succeeded",
        tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
      }),
      expect.objectContaining({
        activity_name: "fail_managed_object_run",
        status: "failed",
        tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
      }),
    ]);
  });
});
