import { randomUUID } from "node:crypto";
import { Connection, Client } from "@temporalio/client";
import { NativeConnection, Worker } from "@temporalio/worker";
import { describe, expect, it } from "vitest";
import {
  applySyntheticDemoAcceleratorSeed,
  SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
  SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
} from "@/lib/accelerator/demo/synthetic-demo-accelerator";
import {
  ACCELERATOR_MANAGED_OBJECT_LIFECYCLE_TEMPORAL_WORKER_WORKFLOW,
  createAcceleratorManagedObjectTemporalActivities,
} from "@/lib/accelerator/orchestration/temporal";
import { getAcceleratorTemporalWorkflowsPath } from "@/lib/accelerator/orchestration/temporal/worker";
import { createStatefulSupabaseStateEngineDb } from "../helpers/accelerator-state-engine-supabase-memory";

describe("accelerator managed-object real Temporal worker", () => {
  it("executes the managed-object lifecycle through a real Temporal server and worker", async () => {
    const temporalAddress = process.env.TEMPORAL_ADDRESS ?? "localhost:7233";
    const namespace = process.env.TEMPORAL_NAMESPACE ?? "default";
    const taskQueue = `accelerator-managed-object-real-${randomUUID()}`;
    const workflowId = `managed-object-real-${randomUUID()}`;
    const memory = createStatefulSupabaseStateEngineDb();
    await applySyntheticDemoAcceleratorSeed({
      db: memory.db,
      generatedAt: "2026-05-20T00:00:00.000Z",
    });

    let tick = 0;
    const connection = await Connection.connect({ address: temporalAddress });
    const nativeConnection = await NativeConnection.connect({ address: temporalAddress });
    const client = new Client({ connection, namespace });
    const worker = await Worker.create({
      connection: nativeConnection,
      namespace,
      taskQueue,
      workflowsPath: getAcceleratorTemporalWorkflowsPath(),
      activities: createAcceleratorManagedObjectTemporalActivities({
        db: memory.db as never,
        now: () => `2026-05-20T00:04:${String(tick++).padStart(2, "0")}.000Z`,
      }),
    });
    const input = {
      tenantId: SYNTHETIC_DEMO_ACCELERATOR_TENANT_ID,
      managedObjectId: "managed_object_demo_founder_004",
      archetypeId: "bfn_founder_member_object",
      requestedAction: "run_ai_profile_summary",
      targetState: "enrichment_running" as const,
      actorId: "operator_demo_001",
      inputHash: "real-temporal-managed-object-input-hash",
      temporalWorkflowId: workflowId,
    };

    try {
      const result = await worker.runUntil(async () => (
        client.workflow.execute(ACCELERATOR_MANAGED_OBJECT_LIFECYCLE_TEMPORAL_WORKER_WORKFLOW, {
          args: [input],
          taskQueue,
          workflowId,
        })
      ));

      expect(result).toMatchObject({
        schema: "accelerator.temporal.managed_object_lifecycle_workflow_result",
        status: "completed",
        managedObjectId: input.managedObjectId,
        fromState: "ready_for_enrichment",
        toState: "enrichment_running",
      });
      expect(memory.rows("accelerator_managed_object_runs")).toEqual([
        expect.objectContaining({
          run_id: expect.stringMatching(/^managed_object_run_/),
          status: "completed",
          tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
          temporal_workflow_id: workflowId,
          completed_at: expect.stringMatching(/^2026-05-20T00:04:\d{2}\.000Z$/),
        }),
      ]);
      expect(memory.rows("accelerator_managed_object_state_transitions")).toEqual([
        expect.objectContaining({
          tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
          temporal_workflow_id: workflowId,
          to_state: "enrichment_running",
        }),
      ]);
      expect(memory.rows("accelerator_managed_object_receipts")).toEqual([
        expect.objectContaining({
          tenant_uuid: SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID,
          runtime_decision: "allowed",
        }),
      ]);
      expect(memory.rows("accelerator_managed_object_activity_records")).toHaveLength(4);
      expect(memory.rows("accelerator_managed_object_activity_records").every((row) => (
        row.tenant_uuid === SYNTHETIC_DEMO_ACCELERATOR_TENANT_UUID
      ))).toBe(true);
    } finally {
      await nativeConnection.close();
      await connection.close();
    }
  }, 30_000);
});
