import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  ACCELERATOR_DOCUMENT_INGESTION_TEMPORAL_WORKFLOW,
  ACCELERATOR_DOCUMENT_INGESTION_TEMPORAL_WORKER_WORKFLOW,
  ACCELERATOR_SOURCE_EVENT_INGESTION_TEMPORAL_WORKFLOW,
  ACCELERATOR_SOURCE_EVENT_INGESTION_TEMPORAL_WORKER_WORKFLOW,
  assertAcceleratorTemporalRetryIdentity,
  buildAcceleratorDocumentIngestionTemporalPlan,
  buildAcceleratorSourceEventIngestionTemporalPlan,
  buildAcceleratorTemporalActivityIdempotencyKeys,
  createAcceleratorTemporalActivities,
  signalAcceleratorSourceEventIngestionTemporalWorkflow,
  startAcceleratorDocumentIngestionTemporalWorkflow,
  startAcceleratorSourceEventIngestionTemporalWorkflow,
  type AcceleratorDocumentIngestionTemporalInput,
  type AcceleratorSourceEventIngestionTemporalInput,
} from "@/lib/accelerator/orchestration";
import { createInMemoryAcceleratorStateEngineStore } from "@/lib/accelerator/state-engine";

const input: AcceleratorDocumentIngestionTemporalInput = {
  tenantId: "tenant-1",
  portalId: "portal-1",
  sourceEventId: "document-upload:event-1",
  entityId: "document-1",
  fileRef: "deck.pdf",
  primitiveReleaseId: "accelerator-release:test",
  inputHash: "input-hash",
  actorId: "founder-1",
};

const sourceInput: AcceleratorSourceEventIngestionTemporalInput = {
  tenantId: "tenant-1",
  portalId: "portal-1",
  releaseId: "release-1",
  sourceKind: "airtable",
  objectClass: "member",
  externalId: "rec-member-1",
  rawPayloadRef: null,
  normalizedPayload: {
    email: "founder@example.com",
    name: "Founder Example",
  },
  businessFunctionIds: ["function.member.compute_readiness"],
  inputHash: "source-input-hash",
  actorId: "operator-1",
  occurredAt: "2026-05-16T12:00:00.000Z",
};

describe("accelerator Temporal orchestration", () => {
  it("declares the TypeScript SDK dependency for the pilot worker layer", () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(process.cwd(), "package.json"), "utf8")) as {
      dependencies?: Record<string, string>;
    };

    expect(pkg.dependencies).toMatchObject({
      "@temporalio/client": "^1.15.0",
      "@temporalio/worker": "^1.15.0",
      "@temporalio/workflow": "^1.15.0",
      "@temporalio/activity": "^1.15.0",
    });
  });

  it("builds deterministic document ingestion workflow identity, signals, queries, and timers", () => {
    const plan = buildAcceleratorDocumentIngestionTemporalPlan(input);
    const retry = buildAcceleratorDocumentIngestionTemporalPlan(input);

    expect(plan.workflowType).toBe(ACCELERATOR_DOCUMENT_INGESTION_TEMPORAL_WORKFLOW);
    expect(plan.workflowId).toBe(retry.workflowId);
    expect(plan.workflowId).toContain("tenant-1:portal-1");
    expect(plan.activities).toEqual([
      "load_resource_through_primitive_db_context",
      "run_accelerator_primitive",
      "write_workflow_block_run",
      "write_projection_status",
      "schedule_next_step",
    ]);
    expect(plan.signals).toEqual(["document_uploaded", "answer_edited", "portal_published", "reindex_requested"]);
    expect(plan.queries).toEqual(["current_orchestration_state", "projection_freshness"]);
    expect(plan.timers).toEqual(["freshness_deadline", "reindex_delay", "stale_projection_timeout", "retention_deadline"]);
    expect(plan.failureRecordTargets).toEqual(expect.arrayContaining([
      "accelerator_primitive_runs",
      "accelerator_workflow_block_runs",
      "accelerator_projection_statuses",
    ]));
  });

  it("keeps retry idempotency stable for block tokens, chunks, and vectors", () => {
    const previous = buildAcceleratorDocumentIngestionTemporalPlan(input);
    const next = buildAcceleratorDocumentIngestionTemporalPlan(input);
    const changed = buildAcceleratorDocumentIngestionTemporalPlan({
      ...input,
      inputHash: "changed-input-hash",
    });

    expect(assertAcceleratorTemporalRetryIdentity({ previous, next })).toEqual({
      allowed: true,
      reason: null,
    });
    expect(assertAcceleratorTemporalRetryIdentity({ previous, next: changed })).toEqual({
      allowed: false,
      reason: "input_hash_mismatch",
    });
    expect(buildAcceleratorTemporalActivityIdempotencyKeys(previous)).toEqual(
      buildAcceleratorTemporalActivityIdempotencyKeys(next),
    );
    expect(buildAcceleratorTemporalActivityIdempotencyKeys(previous).vectorRows)
      .not.toBe(buildAcceleratorTemporalActivityIdempotencyKeys(changed).vectorRows);
  });

  it("starts the pilot workflow through a Temporal-compatible client seam", async () => {
    const start = vi.fn().mockResolvedValue({
      workflowId: "workflow-1",
      firstExecutionRunId: "run-1",
    });
    const result = await startAcceleratorDocumentIngestionTemporalWorkflow({
      client: { workflow: { start } },
      input,
    });

    expect(start).toHaveBeenCalledWith(ACCELERATOR_DOCUMENT_INGESTION_TEMPORAL_WORKER_WORKFLOW, expect.objectContaining({
      taskQueue: "accelerator-primitives",
      workflowId: expect.stringContaining("document-upload:event-1"),
      args: [input],
      memo: expect.objectContaining({
        tenantId: "tenant-1",
        primitiveReleaseId: "accelerator-release:test",
        workflowType: ACCELERATOR_DOCUMENT_INGESTION_TEMPORAL_WORKFLOW,
      }),
      searchAttributes: expect.objectContaining({
        tenantId: ["tenant-1"],
        portalId: ["portal-1"],
        sourceEventId: ["document-upload:event-1"],
        failureClass: ["none"],
      }),
      workflowIdReusePolicy: "REJECT_DUPLICATE",
    }));
    expect(result).toMatchObject({
      workflowId: "workflow-1",
      runId: "run-1",
    });
  });

  it("builds deterministic source-event ingestion workflow identity over state-engine activities", () => {
    const plan = buildAcceleratorSourceEventIngestionTemporalPlan(sourceInput);
    const retry = buildAcceleratorSourceEventIngestionTemporalPlan(sourceInput);
    const changedRelease = buildAcceleratorSourceEventIngestionTemporalPlan({
      ...sourceInput,
      releaseId: "release-2",
    });

    expect(plan.workflowType).toBe(ACCELERATOR_SOURCE_EVENT_INGESTION_TEMPORAL_WORKFLOW);
    expect(plan.workflowId).toBe(retry.workflowId);
    expect(plan.workflowId).not.toBe(changedRelease.workflowId);
    expect(plan.workflowId).toContain("tenant-1:portal-1");
    expect(plan.activities).toEqual([
      "load_state_engine_runtime_context",
      "ingest_portal_source_event",
      "advance_portal_object_state",
      "run_portal_business_functions",
      "materialize_projection_outbox",
      "read_runtime_snapshot",
      "write_metric_snapshot",
      "mark_member_intake_workflow_failed",
    ]);
    expect(plan.failureRecordTargets).toEqual(expect.arrayContaining([
      "accelerator_source_events",
      "accelerator_portal_objects",
      "accelerator_projection_outbox",
      "accelerator_object_projections",
      "solution_metric_contracts",
    ]));
  });

  it("wires declared signal and timer contracts into workflow waits", () => {
    const source = fs.readFileSync(
      path.join(process.cwd(), "src/lib/accelerator/orchestration/temporal/workflows.ts"),
      "utf8",
    );

    expect(source).toContain("sourceEventId: [input.sourceEventId]");
    expect(source).toContain("objectId: [input.managedObjectId ?? input.memberId ?? input.entityId]");
    expect(source).toContain('waitForSignalOrTimer("await_source_event_signal", "10 seconds")');
    expect(source).toContain('waitForSignalOrTimer("await_mipad_source_event_signal", "10 seconds")');
    expect(source).toContain("backoffForSignals(SOURCE_EVENT_SIGNAL_BACKOFFS)");
    expect(source).toContain("upsertSearchAttributes({ objectId:");
    expect(source).toContain("upsertSearchAttributes({ appId:");
    expect(source).toContain("classifyTemporalFailure(error");
  });

  it("starts source-event ingestion through a Temporal-compatible client seam", async () => {
    const start = vi.fn().mockResolvedValue({
      workflowId: "workflow-source-1",
      firstExecutionRunId: "run-source-1",
    });
    const result = await startAcceleratorSourceEventIngestionTemporalWorkflow({
      client: { workflow: { start } },
      input: sourceInput,
    });

    expect(start).toHaveBeenCalledWith(ACCELERATOR_SOURCE_EVENT_INGESTION_TEMPORAL_WORKER_WORKFLOW, expect.objectContaining({
      taskQueue: "accelerator-primitives",
      workflowId: expect.stringContaining("rec-member-1"),
      args: [sourceInput],
      memo: expect.objectContaining({
        releaseId: "release-1",
        sourceKind: "airtable",
        objectClass: "member",
        workflowType: ACCELERATOR_SOURCE_EVENT_INGESTION_TEMPORAL_WORKFLOW,
      }),
      searchAttributes: expect.objectContaining({
        tenantId: ["tenant-1"],
        portalId: ["portal-1"],
        releaseId: ["release-1"],
        sourceEventId: ["rec-member-1"],
        failureClass: ["none"],
      }),
      workflowIdReusePolicy: "REJECT_DUPLICATE",
    }));
    expect(result).toMatchObject({
      workflowId: "workflow-source-1",
      runId: "run-source-1",
    });
  });

  it("returns the existing source-event workflow handle on duplicate starts", async () => {
    const start = vi.fn().mockRejectedValue(Object.assign(
      new Error("Workflow execution already started"),
      { name: "WorkflowExecutionAlreadyStartedError" },
    ));
    const result = await startAcceleratorSourceEventIngestionTemporalWorkflow({
      client: {
        workflow: {
          start,
          getHandle: (workflowId) => ({
            workflowId,
            firstExecutionRunId: "existing-run",
            describe: async () => ({ workflowId, runId: "existing-run" }),
          }),
        },
      },
      input: sourceInput,
    });

    expect(start).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({
      runId: "existing-run",
      started: false,
      attached: true,
      attachedExecution: { workflowId: expect.any(String), runId: "existing-run" },
    });
  });

  it("fails closed instead of fabricating an existing workflow handle", async () => {
    const start = vi.fn().mockRejectedValue(Object.assign(
      new Error("Workflow execution already started"),
      { name: "WorkflowExecutionAlreadyStartedError" },
    ));

    await expect(startAcceleratorSourceEventIngestionTemporalWorkflow({
      client: { workflow: { start } },
      input: sourceInput,
    })).rejects.toThrow("workflow.getHandle");
  });

  it("sends operational source-event signals to the running Temporal workflow handle", async () => {
    const signal = vi.fn().mockResolvedValue(undefined);
    const result = await signalAcceleratorSourceEventIngestionTemporalWorkflow({
      client: {
        workflow: {
          start: vi.fn(),
          getHandle: (workflowId) => ({ workflowId, signal }),
        },
      },
      input: sourceInput,
      payload: { rotatedAt: "2026-05-16T12:00:01.000Z" },
      signalName: "connector_credentials_rotated",
    });

    expect(signal).toHaveBeenCalledWith("connector_credentials_rotated", {
      rotatedAt: "2026-05-16T12:00:01.000Z",
    });
    expect(result.workflowId).toContain("rec-member-1");
  });

  it("runs source-event ingestion activities through the headless state engine", async () => {
    const stateEngineStore = createInMemoryAcceleratorStateEngineStore();
    const activities = createAcceleratorTemporalActivities({
      db: null,
      localHarness: true,
      stateEngineStore,
      now: () => "2026-05-16T12:00:00.000Z",
    });
    const context = await activities.load_state_engine_runtime_context(sourceInput);
    const sourceEvent = await activities.ingest_portal_source_event(context, sourceInput);
    const object = await activities.advance_portal_object_state(context, sourceEvent.sourceEventId, sourceInput);
    const functions = await activities.run_portal_business_functions(
      context,
      sourceEvent.sourceEventId,
      object.objectId,
      sourceInput,
    );
    const projection = await activities.materialize_projection_outbox(context);
    const snapshot = await activities.read_runtime_snapshot(context);
    const metrics = await activities.write_metric_snapshot(context, sourceInput, projection, snapshot);

    expect(functions.primitiveRunIds).toHaveLength(1);
    expect(functions.outboxItemIds.length).toBeGreaterThan(0);
    expect(projection.projectionIds.length).toBeGreaterThan(0);
    expect(metrics.schema).toBe("accelerator.temporal.metric_snapshot_activity_result");
    expect(snapshot).toMatchObject({
      sourceEventCount: 1,
      objectCount: 1,
      projectionCount: projection.projectionIds.length,
    });
  });

  it("throws typed non-retryable activity failures for stale source-event state", async () => {
    const stateEngineStore = createInMemoryAcceleratorStateEngineStore();
    const activities = createAcceleratorTemporalActivities({
      db: null,
      localHarness: true,
      stateEngineStore,
      now: () => "2026-05-16T12:00:00.000Z",
    });
    const context = await activities.load_state_engine_runtime_context(sourceInput);

    await expect(activities.advance_portal_object_state(
      context,
      "missing-source-event",
      sourceInput,
    )).rejects.toMatchObject({
      type: "StaleContract",
    });
  });

});
