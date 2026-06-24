import { describe, expect, it } from "vitest";
import {
  applySyntheticDemoAcceleratorSeed,
  SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
  SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
} from "@/lib/accelerator/demo/synthetic-demo-accelerator";
import { createAcceleratorManagedObjectTemporalActivities } from "@/lib/accelerator/orchestration/temporal";
import { createStatefulSupabaseStateEngineDb } from "../helpers/accelerator-state-engine-supabase-memory";

describe("accelerator synthetic demo managed-object activity persistence", () => {
  it("persists one seeded founder transition through managed-object activities while blocked founders remain blocked", async () => {
    const memory = createStatefulSupabaseStateEngineDb();
    await applySyntheticDemoAcceleratorSeed({
      db: memory.db,
      generatedAt: "2026-05-20T00:00:00.000Z",
    });
    const activities = createAcceleratorManagedObjectTemporalActivities({
      db: memory.db as never,
      now: () => "2026-05-20T00:02:00.000Z",
    });
    const input = {
      tenantId: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
      managedObjectId: "managed_object_demo_founder_004",
      archetypeId: "bfn_founder_member_object",
      requestedAction: "run_ai_profile_summary",
      targetState: "enrichment_running" as const,
      actorId: "operator_demo_001",
      inputHash: "demo-temporal-runtime-input-hash",
      temporalWorkflowId: "temporal_workflow_demo_runtime_004",
    };

    const context = await activities.load_managed_object_runtime_context(input);
    const decision = await activities.derive_managed_object_action_decision(context);
    const claim = await activities.claim_managed_object_action(context, decision);
    const run = await activities.record_managed_object_run(context, claim);
    const transition = await activities.advance_managed_object_state(context, claim, run);
    const receipt = await activities.record_managed_object_receipt(context, claim, run, transition);
    await activities.complete_managed_object_run(context, run, receipt);
    const blocked = memory.rows("accelerator_managed_objects").find((row) => (
      row.managed_object_id === "managed_object_demo_founder_005"
    ));

    expect(memory.rows("accelerator_managed_objects").filter((row) => (
      row.tenant_id === SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID
      && row.archetype_id === "bfn_founder_member_object"
    ))).toHaveLength(20);
    expect(transition.toState).toBe("enrichment_running");
    expect(receipt.receiptId).toMatch(/^managed_object_receipt_/);
    expect(memory.rows("accelerator_managed_object_runs")).toHaveLength(1);
    expect(memory.rows("accelerator_managed_object_runs")[0]).toMatchObject({
      tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
      status: "completed",
    });
    expect(memory.rows("accelerator_managed_object_activity_records")).toHaveLength(4);
    expect(memory.rows("accelerator_managed_object_activity_records").every((row) => (
      row.tenant_uuid === SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID
    ))).toBe(true);
    expect(blocked).toMatchObject({
      current_state: "intake_partial",
      missing_fields_json: expect.arrayContaining(["sector"]),
    });
  });
});
