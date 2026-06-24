import { describe, expect, it, vi } from "vitest";
import {
  createAcceleratorTemporalActivities,
  startAndAwaitAcceleratorPrimitiveFunctionExecutionTemporalWorkflow,
  startAcceleratorDocumentExtractionTemporalWorkflow,
  startAcceleratorDocumentIngestionTemporalWorkflow,
  type AcceleratorDocumentExtractionTemporalInput,
  type AcceleratorDocumentIngestionTemporalInput,
} from "@/lib/accelerator/orchestration/temporal";
import { createInMemoryTenantPortalAppObjectStore } from "@/lib/accelerator/app-runtime";
import { ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID } from "@/lib/accelerator/platform/primitive-function-system";
import { buildClientPortalSolutionDraft } from "@/lib/accelerator/solutions/client-portal-service";
import { toSolutionDesignRow } from "@/lib/accelerator/solutions/client-portal/row-codec";
import { createSupabaseMock, findQuery, findRpcCall } from "../helpers/supabase";

const input: AcceleratorDocumentIngestionTemporalInput = {
  tenantId: "11111111-1111-4111-8111-111111111111",
  portalId: "33333333-3333-4333-8333-333333333333",
  sourceEventId: "source-event-1",
  entityId: "document-1",
  fileRef: "speaker-sheet.pdf",
  documentAssetId: "document_asset_1",
  managedObjectId: "managed_object_1",
  memberId: "member_1",
  primitiveReleaseId: "accelerator-release:test",
  inputHash: "input-hash",
  actorId: "operator-1",
};

const extractionInput: AcceleratorDocumentExtractionTemporalInput = {
  tenantId: input.tenantId,
  portalId: input.portalId,
  managedObjectId: "managed_object_1",
  memberId: "member_1",
  documentAssetId: "document_asset_1",
  extractionSchemaId: "extraction_schema_1",
  extractionRunId: "extraction_run_1",
  schemaVersion: 3,
  sourceEventId: input.sourceEventId,
  inputHash: "extraction-input-hash",
  actorId: "operator-1",
};

const PRIMITIVE_FUNCTION_ROW = {
  function_id: ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
  function_slug: "directory-app-generate",
  display_name: "Generate directory app",
  description: "Builds a tenant-scoped accelerator directory app artifact.",
  function_family: "directory_app",
  runtime_adapter: "accelerator.directory_app.generator.v1",
  execution_mode: "sync",
  status: "active",
  input_schema_json: {},
  output_schema_json: {},
  mcp_delivery_json: {
    structuredResult: "accelerator.primitive_function.execution_result",
    toolName: "generate_directory_app",
  },
  required_capabilities_json: ["primitive.function.execute"],
  updated_at: "2026-05-21T00:00:00.000Z",
};

describe("accelerator Temporal worker integration seam", () => {
  it("runs document ingestion activities through primitive, workflow, block, and projection stores", async () => {
    const db = createSupabaseMock((query) => {
      if (query.action === "select" && query.table === "tenants") {
        return { data: { id: input.tenantId, slug: "mipad", status: "active" }, error: null };
      }
      if (query.action === "select" && query.table === "engagements") {
        return { data: { id: input.portalId, tenant_id: input.tenantId, slug: "honoree-portfolio" }, error: null };
      }
      if (query.action === "select" && query.table === "accelerator_source_events") {
        return { data: { source_event_id: input.sourceEventId, payload_hash: input.inputHash }, error: null };
      }
      if (query.action === "upsert" && query.table === "accelerator_document_contexts") {
        return {
          data: {
            ...(query.values as Record<string, unknown>),
            id: "document-context-1",
          },
          error: null,
        };
      }
      if (query.table === "accelerator_document_context_chunks") {
        return { data: [], error: null };
      }
      return { data: null, error: null };
    });
    const documentContextProcessor = vi.fn().mockResolvedValue({
      contextId: "document-context-1",
      status: "ready",
      chunkCount: 3,
      contentHash: "content-hash-1",
      id: "document-context-run-1",
      sourceKind: "pdf",
    });
    const activities = createAcceleratorTemporalActivities({
      db: db as never,
      documentContextProcessor,
      now: () => "2026-05-16T00:00:00.000Z",
      objectStore: createInMemoryTenantPortalAppObjectStore({ now: () => "2026-05-16T00:00:00.000Z" }),
    });

    const context = await activities.load_resource_through_primitive_db_context(input);
    const primitive = await activities.run_accelerator_primitive(context);
    const block = await activities.write_workflow_block_run(context, primitive);
    const projection = await activities.write_projection_status(context, primitive);
    const scheduled = await activities.schedule_next_step(context, projection);

    expect(context).toMatchObject({
      tenantId: input.tenantId,
      portalId: input.portalId,
      authoritative: true,
      sourcePayloadHash: input.inputHash,
      workerActor: { actorClass: "worker", requestedSurface: "worker" },
      documentAssetId: input.documentAssetId,
      managedObjectId: input.managedObjectId,
      memberId: input.memberId,
    });
    expect(primitive).toMatchObject({
      primitiveId: "accelerator.index.document_context",
      status: "succeeded",
      workflowId: context.workflowId,
      contextId: "document-context-1",
      chunkCount: 3,
    });
    expect(documentContextProcessor).toHaveBeenCalledWith(expect.objectContaining({
      documentAssetId: input.documentAssetId,
      managedObjectId: input.managedObjectId,
      memberId: input.memberId,
      sourceEventId: input.sourceEventId,
      temporalWorkflowId: context.workflowId,
    }));
    expect(block).toMatchObject({
      workflowRunRecordId: context.workflowRunRecordId,
      primitiveRunId: primitive.primitiveRunId,
      status: "succeeded",
    });
    expect(projection.status).toBe("applied");
    expect(projection.projectionIds).toHaveLength(5);
    expect(scheduled).toEqual(expect.objectContaining({ terminalState: "completed" }));
    expect(findQuery(db.queries, "accelerator_primitive_runs", "upsert", (query) => (
      (query.values as Record<string, unknown>).status === "succeeded"
      && JSON.stringify(query.values).includes(context.workflowId)
    ))).toBeTruthy();
    expect(findQuery(db.queries, "accelerator_workflow_runs", "upsert", (query) => (
      (query.values as Record<string, unknown>).id === context.workflowRunRecordId
    ))).toBeTruthy();
    expect(findQuery(db.queries, "accelerator_workflow_block_runs", "upsert", (query) => (
      (query.values as Record<string, unknown>).workflow_run_id === context.workflowRunRecordId
    ))).toBeTruthy();
    expect(findQuery(db.queries, "accelerator_projection_statuses", "upsert", (query) => (
      JSON.stringify(query.values).includes(context.workflowId)
    ))).toBeTruthy();
    expect(findQuery(db.queries, "accelerator_projection_statuses", "upsert", (query) => (
      (query.values as Record<string, unknown>).projection_kind === "mcp"
    ))).toBeTruthy();
  });

  it("fails closed when source-event context cannot be reloaded from the worker DB", async () => {
    const db = createSupabaseMock((query) => {
      if (query.action === "select" && query.table === "tenants") {
        return { data: { id: input.tenantId, slug: "mipad", status: "active" }, error: null };
      }
      if (query.action === "select" && query.table === "engagements") {
        return { data: { id: input.portalId, tenant_id: input.tenantId, slug: "honoree-portfolio" }, error: null };
      }
      return { data: null, error: null };
    });
    const activities = createAcceleratorTemporalActivities({
      db: db as never,
      objectStore: createInMemoryTenantPortalAppObjectStore(),
    });

    await expect(activities.load_resource_through_primitive_db_context(input))
      .rejects.toThrow("authoritative source event");
  });

  it("starts the Temporal workflow idempotently through the client seam", async () => {
    const start = vi.fn().mockResolvedValue({
      workflowId: "workflow-1",
      firstExecutionRunId: "run-1",
    });
    const result = await startAcceleratorDocumentIngestionTemporalWorkflow({
      client: { workflow: { start } },
      input,
    });

    expect(start).toHaveBeenCalledWith("acceleratorWorkflowDocumentIngestion", expect.objectContaining({
      taskQueue: "accelerator-primitives",
      workflowId: expect.stringContaining("source-event-1"),
      args: [input],
      memo: expect.objectContaining({
        tenantId: input.tenantId,
        portalId: input.portalId,
        sourceEventId: input.sourceEventId,
      }),
    }));
    expect(result).toMatchObject({
      workflowId: "workflow-1",
      runId: "run-1",
    });
  });

  it("starts the document extraction workflow idempotently through the client seam", async () => {
    const start = vi.fn().mockResolvedValue({
      workflowId: "document-extraction-workflow-1",
      firstExecutionRunId: "document-extraction-run-1",
    });
    const result = await startAcceleratorDocumentExtractionTemporalWorkflow({
      client: { workflow: { start } },
      input: extractionInput,
    });

    expect(start).toHaveBeenCalledWith("acceleratorWorkflowDocumentExtraction", expect.objectContaining({
      taskQueue: "accelerator-primitives",
      workflowId: expect.stringContaining("extraction_run_1"),
      args: [extractionInput],
      memo: expect.objectContaining({
        documentAssetId: extractionInput.documentAssetId,
        extractionRunId: extractionInput.extractionRunId,
        managedObjectId: extractionInput.managedObjectId,
        memberId: extractionInput.memberId,
      }),
    }));
    expect(result).toMatchObject({
      workflowId: "document-extraction-workflow-1",
      runId: "document-extraction-run-1",
    });
  });

  it("runs document extraction against scoped chunks and persists cited elements", async () => {
    const db = createSupabaseMock((query) => {
      if (query.action === "select" && query.table === "accelerator_document_extraction_runs") {
        return {
          data: {
            document_asset_id: extractionInput.documentAssetId,
            extraction_run_id: extractionInput.extractionRunId,
            extraction_schema_id: extractionInput.extractionSchemaId,
            managed_object_id: extractionInput.managedObjectId,
            member_id: extractionInput.memberId,
            portal_id: extractionInput.portalId,
            status: "requested",
            tenant_id: extractionInput.tenantId,
          },
          error: null,
        };
      }
      if (query.action === "select" && query.table === "accelerator_document_extraction_schemas") {
        return {
          data: {
            extraction_schema_id: extractionInput.extractionSchemaId,
            managed_object_id: extractionInput.managedObjectId,
            member_id: extractionInput.memberId,
            portal_id: extractionInput.portalId,
            requested_fields: [{
              fieldId: "company_name",
              label: "Company Name",
              outputKey: "company_name",
              type: "text",
            }],
            schema_version: extractionInput.schemaVersion,
            status: "active",
            tenant_id: extractionInput.tenantId,
          },
          error: null,
        };
      }
      if (query.action === "select" && query.table === "accelerator_document_assets") {
        return {
          data: {
            chunk_count: 1,
            document_asset_id: extractionInput.documentAssetId,
            managed_object_id: extractionInput.managedObjectId,
            member_id: extractionInput.memberId,
            portal_id: extractionInput.portalId,
            processing_status: "ready",
            tenant_id: extractionInput.tenantId,
          },
          error: null,
        };
      }
      if (query.action === "select" && query.table === "accelerator_document_context_chunks") {
        return {
          data: [{
            chunk_index: 0,
            content: "Company Name: Northstar Materials\nPrimary contact: Aisha Rahman",
            content_hash: "chunk-hash-1",
            document_asset_id: extractionInput.documentAssetId,
            id: "chunk-1",
            managed_object_id: extractionInput.managedObjectId,
            member_id: extractionInput.memberId,
            source_event_id: extractionInput.sourceEventId,
            token_count: 12,
          }],
          error: null,
        };
      }
      return { data: null, error: null };
    });
    const activities = createAcceleratorTemporalActivities({
      db: db as never,
      now: () => "2026-05-22T00:00:00.000Z",
      objectStore: createInMemoryTenantPortalAppObjectStore(),
    });

    const result = await activities.run_document_extraction(extractionInput);
    const reviewUpdate = findQuery(db.queries, "accelerator_document_extraction_runs", "update", (query) => (
      (query.values as Record<string, unknown>).status === "review_required"
    ));
    const extracted = reviewUpdate?.values as Record<string, unknown>;

    expect(result).toMatchObject({
      extractionRunId: extractionInput.extractionRunId,
      status: "completed",
      extractionRunStatus: "review_required",
      extractedCount: 1,
    });
    expect(findQuery(db.queries, "accelerator_document_context_chunks", "select")?.filters)
      .toEqual(expect.arrayContaining([
        { column: "managed_object_id", op: "eq", value: extractionInput.managedObjectId },
        { column: "member_id", op: "eq", value: extractionInput.memberId },
      ]));
    expect(extracted.extracted_elements).toMatchObject({
      schema: "coarray.document_extraction.extracted_elements",
      fields: [expect.objectContaining({
        outputKey: "company_name",
        status: "extracted",
        value: "Northstar Materials",
        citations: [expect.objectContaining({ chunkId: "chunk-1" })],
      })],
    });
  });

  it("returns existing review-required extraction output without regressing duplicate Temporal runs", async () => {
    const db = createSupabaseMock((query) => {
      if (query.action === "select" && query.table === "accelerator_document_extraction_runs") {
        return {
          data: {
            document_asset_id: extractionInput.documentAssetId,
            extracted_elements: {
              fields: [{
                outputKey: "company_name",
                status: "extracted",
                value: "Northstar Materials",
              }],
            },
            extraction_run_id: extractionInput.extractionRunId,
            extraction_schema_id: extractionInput.extractionSchemaId,
            input_hash: extractionInput.inputHash,
            managed_object_id: extractionInput.managedObjectId,
            member_id: extractionInput.memberId,
            portal_id: extractionInput.portalId,
            review_status: "review_required",
            status: "review_required",
            tenant_id: extractionInput.tenantId,
          },
          error: null,
        };
      }
      return { data: null, error: null };
    });
    const activities = createAcceleratorTemporalActivities({
      db: db as never,
      now: () => "2026-05-22T00:00:00.000Z",
      objectStore: createInMemoryTenantPortalAppObjectStore(),
    });

    const result = await activities.run_document_extraction(extractionInput);

    expect(result).toMatchObject({
      extractionRunId: extractionInput.extractionRunId,
      extractionRunStatus: "review_required",
      extractedCount: 1,
    });
    expect(findQuery(db.queries, "accelerator_document_extraction_runs", "update")).toBeUndefined();
    expect(findQuery(db.queries, "accelerator_document_extraction_schemas", "select")).toBeUndefined();
    expect(findQuery(db.queries, "accelerator_document_context_chunks", "select")).toBeUndefined();
  });

  it("does not resurrect stale extraction runs after schema changes", async () => {
    const db = createSupabaseMock((query) => {
      if (query.action === "select" && query.table === "accelerator_document_extraction_runs") {
        return {
          data: {
            document_asset_id: extractionInput.documentAssetId,
            extracted_elements: {
              fields: [{
                outputKey: "company_name",
                status: "extracted",
                value: "Northstar Materials",
              }],
            },
            extraction_run_id: extractionInput.extractionRunId,
            extraction_schema_id: extractionInput.extractionSchemaId,
            input_hash: extractionInput.inputHash,
            managed_object_id: extractionInput.managedObjectId,
            member_id: extractionInput.memberId,
            portal_id: extractionInput.portalId,
            review_status: "stale",
            status: "stale",
            tenant_id: extractionInput.tenantId,
          },
          error: null,
        };
      }
      return { data: null, error: null };
    });
    const activities = createAcceleratorTemporalActivities({
      db: db as never,
      now: () => "2026-05-22T00:00:00.000Z",
      objectStore: createInMemoryTenantPortalAppObjectStore(),
    });

    const result = await activities.run_document_extraction(extractionInput);

    expect(result).toMatchObject({
      extractionRunId: extractionInput.extractionRunId,
      extractionRunStatus: "stale",
      status: "skipped",
    });
    expect(findQuery(db.queries, "accelerator_document_extraction_runs", "update")).toBeUndefined();
    expect(findQuery(db.queries, "accelerator_document_extraction_schemas", "select")).toBeUndefined();
    expect(findQuery(db.queries, "accelerator_document_context_chunks", "select")).toBeUndefined();
  });

  it("executes a database primitive through the Temporal activity and persists workflow lineage", async () => {
    const primitiveInput = {
      actorId: "operator-1",
      appSlug: "directory",
      functionId: ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
      generatedAt: "2026-05-21T16:50:00.000Z",
      idempotencyKey: "temporal-directory-execution",
      inputHash: "input-hash",
      managedObjectId: "managed_object_003",
      memberId: "member_003",
      primitiveRunId: null,
      tenantId: "tenant-directory-lab",
      tenantName: "Primitive Directory Lab",
      tenantSlug: "primitive-directory-lab",
      temporalWorkflowId: "accelerator.workflow.primitive_function_execution:tenant-directory-lab:workflow",
      toolName: "generate_directory_app",
    };
    const db = createSupabaseMock((query) => {
      if (query.action === "select" && query.table === "accelerator_primitive_functions") {
        return { data: PRIMITIVE_FUNCTION_ROW, error: null };
      }
      if (query.action === "select" && query.table === "accelerator_managed_objects") {
        return {
          data: [{
            canonical_fields_json: {
              company_name: "Northwind SaaS",
              founder_name: "Ankit Rao",
              role: "COO",
              stage: "Series B",
            },
            current_state: "ready_for_draft",
            derived_fields_json: { tags: ["finance"] },
            managed_object_id: "managed_object_003",
            member_id: "member_003",
            object_class: "founder/member",
            source_refs_json: [],
            tenant_id: primitiveInput.tenantId,
            updated_at: "2026-05-21T00:00:00.000Z",
          }],
          error: null,
        };
      }
      if (query.action === "select" && query.table === "accelerator_solution_design_sessions") {
        return { data: [buildDirectoryPortalSolutionSessionRow(primitiveInput.tenantId)], error: null };
      }
      return { data: null, error: null };
    }, (rpc) => {
      if (rpc.fn === "record_accelerator_directory_app_generation") {
        const args = rpc.args as Record<string, unknown>;
        return {
          data: {
            artifactId: args.p_artifact_id,
            bindingId: args.p_binding_id,
            invocationId: args.p_invocation_id,
            outputRef: args.p_output_ref,
            profileCount: args.p_profile_count,
            routePath: args.p_route_path,
          },
          error: null,
        };
      }
      return { data: null, error: null };
    });
    const activities = createAcceleratorTemporalActivities({
      db: db as never,
      now: () => primitiveInput.generatedAt,
      objectStore: createInMemoryTenantPortalAppObjectStore(),
    });

    const result = await activities.execute_primitive_function_from_registry(primitiveInput);

    expect(result).toMatchObject({
      functionId: ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
      invocationId: expect.stringContaining("primitive_fn_invocation"),
      managedObjectId: "managed_object_003",
      profileCount: 1,
      routePath: "/primitive-directory-lab/directory",
      temporalWorkflowId: primitiveInput.temporalWorkflowId,
    });
    expect(findRpcCall(db.rpcCalls, "record_accelerator_directory_app_generation", (call) => (
      (call.args as Record<string, unknown>).p_invocation_id === result.invocationId
    ))).toBeTruthy();
    expect(findQuery(db.queries, "accelerator_primitive_function_invocations", "update", (query) => (
      (query.values as Record<string, unknown>).temporal_workflow_id === primitiveInput.temporalWorkflowId
    ))).toBeTruthy();
  });

  it("starts and awaits primitive function workflows for MCP-callable execution", async () => {
    const workflowResult = {
      schema: "accelerator.temporal.primitive_function_execution_workflow_result",
      version: 1,
      status: "completed",
      workflowType: "accelerator.workflow.primitive_function_execution",
      artifactId: "directory_app_artifact_1",
      functionId: ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
      invocationId: "primitive_fn_invocation_1",
      outputRef: "accelerator_directory_app_artifact://directory_app_artifact_1",
      tenantId: "tenant-directory-lab",
      tenantSlug: "primitive-directory-lab",
      temporalWorkflowId: "workflow-primitive",
      execution: {
        schema: "accelerator.primitive_function.execution_result",
        version: 1,
        status: "succeeded",
        artifactId: "directory_app_artifact_1",
        bindingId: "primitive_fn_binding_1",
        functionId: ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
        invocationId: "primitive_fn_invocation_1",
        mcpDelivery: {},
        outputRef: "accelerator_directory_app_artifact://directory_app_artifact_1",
        tenantId: "tenant-directory-lab",
        tenantSlug: "primitive-directory-lab",
        temporalWorkflowId: "workflow-primitive",
      },
    };
    const resultHandle = vi.fn().mockResolvedValue(workflowResult);
    const start = vi.fn().mockResolvedValue({
      workflowId: "workflow-primitive",
      firstExecutionRunId: "run-primitive",
      result: resultHandle,
    });

    const result = await startAndAwaitAcceleratorPrimitiveFunctionExecutionTemporalWorkflow({
      client: { workflow: { start } },
      input: {
        actorId: "operator-1",
        appSlug: "directory",
        functionId: ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
        inputHash: "primitive-input-hash",
        tenantId: "tenant-directory-lab",
        tenantName: "Primitive Directory Lab",
        tenantSlug: "primitive-directory-lab",
        toolName: "generate_directory_app",
      },
    });

    expect(start).toHaveBeenCalledWith("acceleratorWorkflowPrimitiveFunctionExecution", expect.objectContaining({
      taskQueue: "accelerator-primitives",
      args: [expect.objectContaining({
        functionId: ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
        temporalWorkflowId: expect.stringContaining("accelerator.workflow.primitive_function_execution"),
      })],
      memo: expect.objectContaining({
        functionId: ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
        tenantSlug: "primitive-directory-lab",
      }),
    }));
    expect(result).toMatchObject({
      workflowId: "workflow-primitive",
      runId: "run-primitive",
      result: {
        execution: {
          invocationId: "primitive_fn_invocation_1",
        },
        temporalWorkflowId: "workflow-primitive",
      },
    });
  });
});

function buildDirectoryPortalSolutionSessionRow(tenantId: string) {
  return toSolutionDesignRow(buildClientPortalSolutionDraft({
    actorUserId: "operator-1",
    generatedAt: "2026-05-21T00:00:00.000Z",
    objectClass: "member",
    solutionSlug: "directory-portal",
    solutionType: "member_portal",
    tenantId,
    title: "Directory portal",
  }));
}
