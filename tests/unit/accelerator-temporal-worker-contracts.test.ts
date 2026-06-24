import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  ACCELERATOR_DOCUMENT_INGESTION_TEMPORAL_WORKFLOW,
  ACCELERATOR_PORTAL_APP_PROVISIONING_TEMPORAL_WORKFLOW,
  ACCELERATOR_PRIMITIVE_FUNCTION_EXECUTION_TEMPORAL_WORKFLOW,
  ACCELERATOR_SOURCE_EVENT_INGESTION_TEMPORAL_WORKFLOW,
  buildAcceleratorDocumentIngestionTemporalPlan,
  buildAcceleratorPrimitiveFunctionExecutionTemporalPlan,
  buildAcceleratorSourceEventIngestionTemporalPlan,
  buildAcceleratorTemporalWorkerHealth,
  createAcceleratorTemporalActivities,
} from "@/lib/accelerator/orchestration/temporal";
import {
  assertAcceleratorTemporalWorkerConfig,
  loadAcceleratorTemporalConfig,
} from "@/lib/accelerator/orchestration/temporal/config";
import {
  createAcceleratorTemporalWorker,
  getAcceleratorTemporalWorkflowsPath,
} from "@/lib/accelerator/orchestration/temporal/worker";

describe("accelerator Temporal worker contracts", () => {
  it("loads local defaults while failing closed for missing production side-effect credentials", () => {
    const config = loadAcceleratorTemporalConfig({
      TEMPORAL_WORKER_IDENTITY: "worker-1",
    });

    expect(config).toMatchObject({
      address: "localhost:7233",
      namespace: "default",
      taskQueue: "accelerator-primitives",
      workerIdentity: "worker-1",
      supabaseUrl: null,
      hasSupabaseServiceRoleKey: false,
    });
    expect(() => assertAcceleratorTemporalWorkerConfig(config)).toThrow("NEXT_PUBLIC_SUPABASE_URL");
  });

  it("creates a worker with workflow bundle path, activity registrations, and configured identity", async () => {
    const workerFactory = vi.fn().mockResolvedValue({
      run: vi.fn(),
    });
    const config = loadAcceleratorTemporalConfig({
      NEXT_PUBLIC_SUPABASE_URL: "https://supabase.test",
      SUPABASE_SERVICE_ROLE_KEY: "service-role",
      ACCELERATOR_PORTAL_APP_OBJECT_STORE_DIR: "/tmp/coarray-test-artifacts",
      TEMPORAL_ADDRESS: "temporal.test:7233",
      TEMPORAL_NAMESPACE: "accelerator",
      TEMPORAL_TASK_QUEUE: "accelerator-primitives",
      TEMPORAL_WORKER_IDENTITY: "worker-1",
    });

    const handle = await createAcceleratorTemporalWorker({
      activities: createAcceleratorTemporalActivities({ localHarness: true }),
      config,
      connection: {} as never,
      workerFactory: workerFactory as never,
    });

    expect(workerFactory).toHaveBeenCalledWith(expect.objectContaining({
      connection: {},
      namespace: "accelerator",
      taskQueue: "accelerator-primitives",
      identity: "worker-1",
      workflowsPath: expect.stringContaining("workflows.ts"),
      activities: expect.objectContaining({
        load_resource_through_primitive_db_context: expect.any(Function),
        run_accelerator_primitive: expect.any(Function),
        run_document_extraction: expect.any(Function),
        write_workflow_block_run: expect.any(Function),
        write_projection_status: expect.any(Function),
        schedule_next_step: expect.any(Function),
        load_state_engine_runtime_context: expect.any(Function),
        mark_document_extraction_failed: expect.any(Function),
        ingest_portal_source_event: expect.any(Function),
        advance_portal_object_state: expect.any(Function),
        run_portal_business_functions: expect.any(Function),
        materialize_projection_outbox: expect.any(Function),
        read_runtime_snapshot: expect.any(Function),
        write_metric_snapshot: expect.any(Function),
        instantiate_portal_app_runtime: expect.any(Function),
        materialize_portal_app_hierarchy: expect.any(Function),
        build_portal_app_package: expect.any(Function),
        promote_portal_app_archive_to_object_store: expect.any(Function),
        verify_portal_app_archive_from_object_store: expect.any(Function),
        persist_portal_app_artifact: expect.any(Function),
        activate_portal_member_access: expect.any(Function),
        queue_portal_member_setup: expect.any(Function),
        validate_portal_app_negation_audit: expect.any(Function),
        queue_shared_widget_sync: expect.any(Function),
        execute_primitive_function_from_registry: expect.any(Function),
      }),
    }));
    expect(handle.config).toBe(config);
  });

  it("keeps workflow code deterministic and side-effect free by module boundary", () => {
    const workflowsPath = getAcceleratorTemporalWorkflowsPath();
    const workflowSource = fs.readFileSync(workflowsPath, "utf8");
    const temporalDir = path.dirname(workflowsPath);

    expect(buildAcceleratorDocumentIngestionTemporalPlan({
      tenantId: "tenant-1",
      portalId: "portal-1",
      sourceEventId: "source-event-1",
      entityId: "document-1",
      fileRef: "deck.pdf",
      primitiveReleaseId: "accelerator-release:test",
      inputHash: "input-hash",
      actorId: "operator-1",
    }).workflowType).toBe(ACCELERATOR_DOCUMENT_INGESTION_TEMPORAL_WORKFLOW);
    expect(buildAcceleratorSourceEventIngestionTemporalPlan({
      tenantId: "tenant-1",
      portalId: "portal-1",
      releaseId: "release-1",
      sourceKind: "airtable",
      objectClass: "member",
      externalId: "rec-1",
      rawPayloadRef: null,
      normalizedPayload: { email: "founder@example.com" },
      businessFunctionIds: ["function.member.compute_readiness"],
      inputHash: "input-hash",
      actorId: "operator-1",
    }).workflowType).toBe(ACCELERATOR_SOURCE_EVENT_INGESTION_TEMPORAL_WORKFLOW);
    expect(buildAcceleratorPrimitiveFunctionExecutionTemporalPlan({
      actorId: "operator-1",
      appSlug: "directory",
      functionId: "accelerator.directory_app.generate",
      inputHash: "input-hash",
      tenantId: "tenant-1",
      tenantName: "Tenant 1",
      tenantSlug: "tenant-1",
    }).workflowType).toBe(ACCELERATOR_PRIMITIVE_FUNCTION_EXECUTION_TEMPORAL_WORKFLOW);
    expect(workflowSource).toContain("acceleratorWorkflowPortalAppProvisioning");
    expect(workflowSource).toContain("acceleratorWorkflowMipadPortalObject");
    expect(workflowSource).toContain("acceleratorWorkflowPrimitiveFunctionExecution");
    expect(workflowSource).toContain(ACCELERATOR_PORTAL_APP_PROVISIONING_TEMPORAL_WORKFLOW);
    expect(workflowSource).toContain("production_negation_audit");
    expect(workflowSource).toContain("portal_app_archive_promotion");
    expect(workflowSource).toContain("portal_app_durable_outputs");
    expect(workflowSource).not.toMatch(/supabase|react|next\/|node:/i);
    expect(["workflows.ts", "managed-object-workflows.ts", "primitive-function-workflows.ts"].every((file) => {
      const lineCount = fs.readFileSync(path.join(temporalDir, file), "utf8").split("\n").length;
      return lineCount <= 400;
    })).toBe(true);
  });

  it("builds operator-visible worker health without leaking secrets", () => {
    const config = loadAcceleratorTemporalConfig({
      NEXT_PUBLIC_SUPABASE_URL: "https://supabase.test",
      SUPABASE_SERVICE_ROLE_KEY: "service-role",
      TEMPORAL_ADDRESS: "temporal.test:7233",
      TEMPORAL_NAMESPACE: "accelerator",
      TEMPORAL_WORKER_IDENTITY: "worker-1",
    });

    expect(buildAcceleratorTemporalWorkerHealth({
      config,
      status: "ready",
      checkedAt: "2026-05-16T00:00:00.000Z",
    })).toEqual(expect.objectContaining({
      status: "ready",
      namespace: "accelerator",
      taskQueue: "accelerator-primitives",
      workerIdentity: "worker-1",
      address: "temporal.test:7233",
    }));
    expect(JSON.stringify(buildAcceleratorTemporalWorkerHealth({ config, status: "ready" }))).not.toContain("service-role");
  });
});
