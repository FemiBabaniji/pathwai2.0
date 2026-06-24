import { Context } from "@temporalio/activity";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { TenantPortalAppObjectStore } from "@/lib/accelerator/app-runtime/archive-promotion";
import { processAcceleratorDocumentContext } from "@/lib/accelerator/document-context";
import { resolvePortfolioContextSource } from "@/lib/accelerator/portfolio/resolve-context-source";
import type { AcceleratorStateEngineStore } from "@/lib/accelerator/state-engine";
import { getEngagementFileUrl } from "@/lib/engagement/storage";
import {
  buildAcceleratorProjectionStatusSet,
  buildAcceleratorPrimitiveRelease,
  createBestEffortSupabaseWorkflowRunStore,
  createProductionSupabasePrimitiveRunStore,
  getAcceleratorPrimitiveContract,
  runAcceleratorPrimitive,
} from "@/lib/accelerator/primitives";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import type {
  AcceleratorDocumentExtractionTemporalInput,
  AcceleratorDocumentIngestionTemporalInput,
} from "./contracts";
import {
  buildDeterministicTemporalRecordUuid,
  heartbeatTemporalActivity,
  loadResourceThroughPrimitiveDbContext,
  type AcceleratorTemporalContextMode,
  type AcceleratorTemporalLoadedResourceContext,
} from "./activity-context";
import { createAcceleratorPortalAppTemporalActivities } from "./portal-app-activities";
import { createAcceleratorSourceEventTemporalActivities } from "./source-event-activities";
import { createAcceleratorManagedObjectTemporalActivities } from "./managed-object-activities";
import { createAcceleratorPrimitiveFunctionTemporalActivities } from "./primitive-function-activities";
import { createAcceleratorRuntimeProposalExecutionTemporalActivities } from "./runtime-proposal-execution-activities";

export type { AcceleratorTemporalLoadedResourceContext } from "./activity-context";

export type AcceleratorTemporalPrimitiveActivityResult = {
  schema: "accelerator.temporal.primitive_activity_result";
  version: 1;
  primitiveId: "accelerator.index.document_context";
  primitiveRunId: string;
  workflowId: string;
  workflowRunId: string | null;
  status: "succeeded";
  contextId: string;
  chunkCount: number;
  contentHash: string | null;
  documentAssetId: string | null;
  sourceKind: string;
  outputHash: string;
};

export type AcceleratorTemporalBlockRunActivityResult = {
  schema: "accelerator.temporal.block_run_activity_result";
  version: 1;
  workflowRunRecordId: string;
  blockRunId: string;
  primitiveRunId: string;
  status: "succeeded";
};

export type AcceleratorTemporalProjectionActivityResult = {
  schema: "accelerator.temporal.projection_activity_result";
  version: 1;
  projectionIds: readonly string[];
  freshnessAt: string;
  status: "applied";
};

export type AcceleratorTemporalScheduleActivityResult = {
  schema: "accelerator.temporal.schedule_activity_result";
  version: 1;
  terminalState: "completed";
  nextStep: null;
};

export type AcceleratorTemporalDocumentFailureActivityResult = {
  schema: "accelerator.temporal.document_failure_activity_result";
  version: 1;
  documentAssetId: string | null;
  failureClass: string;
  status: "recorded";
};

export type AcceleratorTemporalDocumentExtractionActivityResult = {
  schema: "accelerator.temporal.document_extraction_activity_result";
  version: 1;
  extractionRunId: string;
  extractionSchemaId: string;
  documentAssetId: string;
  status: "completed" | "skipped";
  extractionRunStatus: "review_required" | "stale";
  fieldCount: number;
  extractedCount: number;
  outputHash: string;
};

export type AcceleratorTemporalDocumentExtractionFailureActivityResult = {
  schema: "accelerator.temporal.document_extraction_failure_activity_result";
  version: 1;
  extractionRunId: string;
  failureClass: string;
  status: "recorded";
};

export type AcceleratorTemporalActivities = ReturnType<typeof createAcceleratorTemporalActivities>;
type DocumentContextProcessor = typeof processAcceleratorDocumentContext;

export function createAcceleratorTemporalActivities(args: {
  allowInputOnlyContext?: boolean;
  db?: SupabaseClient | null;
  documentContextProcessor?: DocumentContextProcessor;
  localHarness?: boolean;
  now?: () => string;
  objectStore?: TenantPortalAppObjectStore | null;
  stateEngineStore?: AcceleratorStateEngineStore | null;
} = {}) {
  const db = args.db ?? getDemoAdminClient();
  const localHarness = args.localHarness === true;
  if (!db && !localHarness) {
    throw new Error("Accelerator Temporal activities require a DB context. Pass localHarness=true only for explicit local tests.");
  }
  const now = args.now ?? (() => new Date().toISOString());
  const documentContextProcessor = args.documentContextProcessor ?? processAcceleratorDocumentContext;
  const contextMode: AcceleratorTemporalContextMode = {
    allowInputOnlyContext: args.allowInputOnlyContext,
  };
  const sourceEventActivities = createAcceleratorSourceEventTemporalActivities({
    db,
    localHarness,
    now,
    stateEngineStore: args.stateEngineStore ?? null,
  });
  const portalAppActivities = createAcceleratorPortalAppTemporalActivities({
    db,
    localHarness,
    now,
    objectStore: args.objectStore ?? null,
    stateEngineStore: args.stateEngineStore ?? null,
  });
  const managedObjectActivities = createAcceleratorManagedObjectTemporalActivities({
    db,
    now,
  });
  const runtimeProposalExecutionActivities = createAcceleratorRuntimeProposalExecutionTemporalActivities({
    db,
    now,
  });
  const primitiveFunctionActivities = createAcceleratorPrimitiveFunctionTemporalActivities({ db, now });

  return {
    load_resource_through_primitive_db_context: async (input: AcceleratorDocumentIngestionTemporalInput) => (
      loadResourceThroughPrimitiveDbContext({ db, input, mode: contextMode })
    ),
    run_accelerator_primitive: (context: AcceleratorTemporalLoadedResourceContext) => (
      runDocumentIngestionPrimitive(context, db, documentContextProcessor)
    ),
    write_workflow_block_run: (
      context: AcceleratorTemporalLoadedResourceContext,
      primitive: AcceleratorTemporalPrimitiveActivityResult,
    ) => writeWorkflowBlockRun({ context, db, now, primitive }),
    write_projection_status: (
      context: AcceleratorTemporalLoadedResourceContext,
      primitive: AcceleratorTemporalPrimitiveActivityResult,
    ) => writeProjectionStatus({ context, db, now, primitive }),
    mark_document_ingestion_failed: (
      input: AcceleratorDocumentIngestionTemporalInput,
      failureClass: string,
    ) => markDocumentIngestionFailed({ db, failureClass, input, now }),
    run_document_extraction: (
      input: AcceleratorDocumentExtractionTemporalInput,
    ) => runDocumentExtraction({ db, input, now }),
    mark_document_extraction_failed: (
      input: AcceleratorDocumentExtractionTemporalInput,
      failureClass: string,
    ) => markDocumentExtractionFailed({ db, failureClass, input, now }),
    schedule_next_step: async (
      context: AcceleratorTemporalLoadedResourceContext,
      projection: AcceleratorTemporalProjectionActivityResult,
    ) => {
      void context;
      void projection;
      return buildScheduleNextStepResult();
    },
    ...sourceEventActivities,
    ...portalAppActivities,
    ...managedObjectActivities,
    ...runtimeProposalExecutionActivities,
    ...primitiveFunctionActivities,
  };
}

async function runDocumentExtraction(args: {
  db: SupabaseClient | null;
  input: AcceleratorDocumentExtractionTemporalInput;
  now: () => string;
}) {
  heartbeatTemporalActivity({
    extractionRunId: args.input.extractionRunId,
    step: "run_document_extraction",
    workflowId: args.input.extractionRunId,
  });
  if (!args.db) {
    throw new Error("Document extraction requires a service-role DB context.");
  }
  const temporalInfo = readTemporalActivityWorkflowInfo();
  const existingRun = await loadScopedExtractionRun(args.db, args.input);
  if (isIdempotentExtractionTerminal(existingRun, args.input.inputHash)) {
    return buildExistingExtractionActivityResult(existingRun, args.input);
  }
  await updateExtractionRun(args.db, args.input, {
    error: null,
    completed_at: null,
    input_hash: args.input.inputHash,
    review_required_at: null,
    review_status: "pending",
    status: "running",
    started_at: args.now(),
    temporal_workflow_id: temporalInfo.workflowId,
    temporal_workflow_run_id: temporalInfo.workflowRunId,
    updated_at: args.now(),
  });

  const [schema, asset, chunks] = await Promise.all([
    loadScopedExtractionSchema(args.db, args.input),
    loadScopedExtractionAsset(args.db, args.input),
    loadScopedDocumentChunks(args.db, args.input),
  ]);
  const fields = normalizeExtractionSchemaFields(schema.requested_fields);
  if (fields.length === 0) {
    throw new Error("Document extraction schema has no requested fields.");
  }
  if (chunks.length === 0 || readNumber(asset.chunk_count) === 0) {
    throw new Error("Document extraction cannot run without scoped indexed chunks.");
  }

  const extractedElements = buildCitedExtractionElements({
    chunks,
    documentAssetId: args.input.documentAssetId,
    extractionRunId: args.input.extractionRunId,
    extractionSchemaId: args.input.extractionSchemaId,
    fields,
    managedObjectId: args.input.managedObjectId,
    memberId: args.input.memberId,
    schemaVersion: args.input.schemaVersion,
  });
  const outputHash = hashAcceleratorPrimitiveValue(extractedElements);
  await updateExtractionRun(args.db, args.input, {
    completed_at: args.now(),
    error: null,
    extracted_elements: extractedElements,
    input_hash: args.input.inputHash,
    review_required_at: args.now(),
    review_status: "review_required",
    status: "review_required",
    temporal_workflow_id: temporalInfo.workflowId,
    temporal_workflow_run_id: temporalInfo.workflowRunId,
    updated_at: args.now(),
  });

  return {
    schema: "accelerator.temporal.document_extraction_activity_result",
    version: 1,
    extractionRunId: args.input.extractionRunId,
    extractionSchemaId: args.input.extractionSchemaId,
    documentAssetId: args.input.documentAssetId,
    status: "completed",
    extractionRunStatus: "review_required",
    fieldCount: fields.length,
    extractedCount: extractedElements.fields.filter((field) => field.status === "extracted").length,
    outputHash,
  } satisfies AcceleratorTemporalDocumentExtractionActivityResult;
}

async function markDocumentExtractionFailed(args: {
  db: SupabaseClient | null;
  failureClass: string;
  input: AcceleratorDocumentExtractionTemporalInput;
  now: () => string;
}) {
  heartbeatTemporalActivity({
    extractionRunId: args.input.extractionRunId,
    step: "mark_document_extraction_failed",
    workflowId: args.input.extractionRunId,
  });
  if (args.db) {
    await updateExtractionRun(args.db, args.input, {
      error: args.failureClass,
      failure_class: args.failureClass,
      review_status: "pending",
      status: "error",
      updated_at: args.now(),
    });
  }
  return {
    schema: "accelerator.temporal.document_extraction_failure_activity_result",
    version: 1,
    extractionRunId: args.input.extractionRunId,
    failureClass: args.failureClass,
    status: "recorded",
  } satisfies AcceleratorTemporalDocumentExtractionFailureActivityResult;
}

function isIdempotentExtractionTerminal(
  run: Record<string, unknown>,
  inputHash: string,
) {
  if (readString(run.input_hash) !== inputHash) return false;
  const status = readString(run.status);
  const reviewStatus = readString(run.review_status);
  return status === "review_required"
    || status === "completed"
    || status === "complete"
    || status === "approved"
    || status === "rejected"
    || status === "stale"
    || reviewStatus === "review_required"
    || reviewStatus === "approved"
    || reviewStatus === "rejected"
    || reviewStatus === "stale";
}

function buildExistingExtractionActivityResult(
  run: Record<string, unknown>,
  input: AcceleratorDocumentExtractionTemporalInput,
) {
  const extractedElements = readRecord(run.extracted_elements);
  const fields = Array.isArray(extractedElements?.fields) ? extractedElements.fields : [];
  return {
    schema: "accelerator.temporal.document_extraction_activity_result",
    version: 1,
    extractionRunId: input.extractionRunId,
    extractionSchemaId: input.extractionSchemaId,
    documentAssetId: input.documentAssetId,
    status: readString(run.status) === "stale" || readString(run.review_status) === "stale" ? "skipped" : "completed",
    extractionRunStatus: readString(run.status) === "stale" || readString(run.review_status) === "stale" ? "stale" : "review_required",
    fieldCount: fields.length,
    extractedCount: fields.filter((field) => readString(readRecord(field)?.status) === "extracted").length,
    outputHash: hashAcceleratorPrimitiveValue(extractedElements ?? {}),
  } satisfies AcceleratorTemporalDocumentExtractionActivityResult;
}

async function loadScopedExtractionRun(
  db: SupabaseClient,
  input: AcceleratorDocumentExtractionTemporalInput,
) {
  let query = db
    .from("accelerator_document_extraction_runs")
    .select("extraction_run_id, tenant_id, portal_id, managed_object_id, member_id, document_asset_id, extraction_schema_id, input_hash, extracted_elements, status, review_status")
    .eq("extraction_run_id", input.extractionRunId)
    .eq("tenant_id", input.tenantId)
    .eq("portal_id", input.portalId)
    .eq("managed_object_id", input.managedObjectId)
    .eq("document_asset_id", input.documentAssetId)
    .eq("extraction_schema_id", input.extractionSchemaId);
  query = applyMemberScope(query, input.memberId);
  return readRequiredQueryRow(query.maybeSingle(), "extraction run", input.extractionRunId);
}

async function loadScopedExtractionSchema(
  db: SupabaseClient,
  input: AcceleratorDocumentExtractionTemporalInput,
) {
  let query = db
    .from("accelerator_document_extraction_schemas")
    .select("extraction_schema_id, tenant_id, portal_id, managed_object_id, member_id, requested_fields, schema_version, status")
    .eq("extraction_schema_id", input.extractionSchemaId)
    .eq("tenant_id", input.tenantId)
    .eq("portal_id", input.portalId)
    .eq("managed_object_id", input.managedObjectId)
    .eq("status", "active");
  query = applyMemberScope(query, input.memberId);
  const schema = await readRequiredQueryRow(query.maybeSingle(), "extraction schema", input.extractionSchemaId);
  const schemaVersion = readNumber(schema.schema_version) ?? 0;
  if (schemaVersion !== input.schemaVersion) {
    throw new Error("Document extraction schema version is stale.");
  }
  return schema;
}

async function loadScopedExtractionAsset(
  db: SupabaseClient,
  input: AcceleratorDocumentExtractionTemporalInput,
) {
  let query = db
    .from("accelerator_document_assets")
    .select("document_asset_id, tenant_id, portal_id, managed_object_id, member_id, processing_status, chunk_count")
    .eq("document_asset_id", input.documentAssetId)
    .eq("tenant_id", input.tenantId)
    .eq("portal_id", input.portalId)
    .eq("managed_object_id", input.managedObjectId)
    .eq("processing_status", "ready");
  query = applyMemberScope(query, input.memberId);
  return readRequiredQueryRow(query.maybeSingle(), "ready document asset", input.documentAssetId);
}

async function loadScopedDocumentChunks(
  db: SupabaseClient,
  input: AcceleratorDocumentExtractionTemporalInput,
) {
  let query = db
    .from("accelerator_document_context_chunks")
    .select("id, document_asset_id, managed_object_id, member_id, source_event_id, chunk_index, content, content_hash, token_count")
    .eq("tenant_id", input.tenantId)
    .eq("portal_id", input.portalId)
    .eq("document_asset_id", input.documentAssetId)
    .eq("managed_object_id", input.managedObjectId)
    .order("chunk_index", { ascending: true });
  query = applyMemberScope(query, input.memberId);
  const { data, error } = await query;
  if (error) throw new Error(`Failed to load scoped document chunks: ${readErrorMessage(error)}`);
  return Array.isArray(data)
    ? data.flatMap((row) => {
      const record = readRecord(row);
      return record ? [record] : [];
    })
    : [];
}

async function updateExtractionRun(
  db: SupabaseClient,
  input: AcceleratorDocumentExtractionTemporalInput,
  values: Record<string, unknown>,
) {
  let query = db
    .from("accelerator_document_extraction_runs")
    .update(values)
    .eq("extraction_run_id", input.extractionRunId)
    .eq("tenant_id", input.tenantId)
    .eq("portal_id", input.portalId)
    .eq("managed_object_id", input.managedObjectId)
    .eq("document_asset_id", input.documentAssetId)
    .eq("extraction_schema_id", input.extractionSchemaId);
  query = applyMemberScope(query, input.memberId);
  const { error } = await query;
  if (error) throw new Error(`Failed to update extraction run: ${readErrorMessage(error)}`);
}

function buildCitedExtractionElements(args: {
  chunks: readonly Record<string, unknown>[];
  documentAssetId: string;
  extractionRunId: string;
  extractionSchemaId: string;
  fields: readonly ExtractionSchemaField[];
  managedObjectId: string;
  memberId: string | null;
  schemaVersion: number;
}) {
  return {
    schema: "coarray.document_extraction.extracted_elements",
    version: 1,
    documentAssetId: args.documentAssetId,
    extractionRunId: args.extractionRunId,
    extractionSchemaId: args.extractionSchemaId,
    managedObjectId: args.managedObjectId,
    memberId: args.memberId,
    schemaVersion: args.schemaVersion,
    fields: args.fields.map((field) => {
      const cited = findBestCitedChunk(field, args.chunks);
      const value = cited ? extractValueForField(field, readString(cited.content) ?? "") : null;
      return {
        fieldId: field.fieldId,
        label: field.label,
        outputKey: field.outputKey,
        required: field.required,
        type: field.type,
        status: value ? "extracted" : cited ? "needs_review" : "not_found",
        value,
        confidence: value ? 0.62 : cited ? 0.34 : 0,
        citations: cited ? [buildChunkCitation(cited)] : [],
      };
    }),
  };
}

type ExtractionSchemaField = {
  fieldId: string;
  label: string;
  outputKey: string;
  required: boolean;
  type: string;
};

function normalizeExtractionSchemaFields(value: unknown): ExtractionSchemaField[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item, index) => {
    const record = readRecord(item);
    const label = readString(record?.label);
    const outputKey = normalizeOutputKey(readString(record?.outputKey) ?? readString(record?.path) ?? label);
    if (!label && !outputKey) return [];
    return [{
      fieldId: readString(record?.fieldId) ?? readString(record?.id) ?? `field_${String(index + 1).padStart(2, "0")}`,
      label: label ?? labelFromOutputKey(outputKey),
      outputKey,
      required: record?.required === true,
      type: readString(record?.type) ?? "text",
    }];
  });
}

function findBestCitedChunk(
  field: ExtractionSchemaField,
  chunks: readonly Record<string, unknown>[],
) {
  const needles = [
    field.label,
    field.outputKey.replace(/_/g, " "),
  ].map((value) => value.trim().toLowerCase()).filter(Boolean);
  return chunks.find((chunk) => {
    const content = (readString(chunk.content) ?? "").toLowerCase();
    return needles.some((needle) => content.includes(needle));
  }) ?? null;
}

function extractValueForField(field: ExtractionSchemaField, content: string) {
  const labels = [field.label, field.outputKey.replace(/_/g, " ")];
  for (const label of labels) {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(`^\\s*${escaped}\\s*[:\\-–]\\s*(.+)$`, "im");
    const match = content.match(pattern);
    const value = readString(match?.[1]);
    if (value) return value.slice(0, 240);
  }
  return null;
}

function buildChunkCitation(chunk: Record<string, unknown>) {
  const content = readString(chunk.content) ?? "";
  return {
    chunkId: readString(chunk.id),
    chunkIndex: readNumber(chunk.chunk_index) ?? 0,
    contentHash: readString(chunk.content_hash),
    contentPreview: content.length > 240 ? `${content.slice(0, 240)}...` : content,
    documentAssetId: readString(chunk.document_asset_id),
    managedObjectId: readString(chunk.managed_object_id),
    memberId: readString(chunk.member_id),
    sourceEventId: readString(chunk.source_event_id),
    tokenCount: readNumber(chunk.token_count),
  };
}

async function readRequiredQueryRow(
  query: PromiseLike<{ data?: unknown; error?: unknown }>,
  label: string,
  id: string,
) {
  const { data, error } = await query;
  if (error) throw new Error(`Failed to load ${label}: ${readErrorMessage(error)}`);
  const record = readRecord(data);
  if (!record) throw new Error(`Document extraction cannot run without scoped ${label}: ${id}`);
  return record;
}

function applyMemberScope<T extends {
  eq: (column: string, value: unknown) => T;
  is: (column: string, value: unknown) => T;
}>(query: T, memberId: string | null) {
  return memberId ? query.eq("member_id", memberId) : query.is("member_id", null);
}

function readTemporalActivityWorkflowInfo() {
  try {
    const info = Context.current().info;
    return {
      workflowId: info.workflowExecution.workflowId,
      workflowRunId: info.workflowExecution.runId,
    };
  } catch {
    return {
      workflowId: "activity-direct:document-extraction",
      workflowRunId: null,
    };
  }
}

async function markDocumentIngestionFailed(args: {
  db: SupabaseClient | null;
  failureClass: string;
  input: AcceleratorDocumentIngestionTemporalInput;
  now: () => string;
}) {
  heartbeatTemporalActivity({
    step: "mark_document_ingestion_failed",
    workflowId: args.input.sourceEventId,
  });
  if (args.db && args.input.documentAssetId) {
    await args.db.from("accelerator_document_assets").update({
      last_error: args.failureClass,
      processing_status: "error",
      updated_at: args.now(),
    }).eq("document_asset_id", args.input.documentAssetId);
  }
  return {
    schema: "accelerator.temporal.document_failure_activity_result",
    version: 1,
    documentAssetId: args.input.documentAssetId ?? null,
    failureClass: args.failureClass,
    status: "recorded",
  } satisfies AcceleratorTemporalDocumentFailureActivityResult;
}

async function runDocumentIngestionPrimitive(
  context: AcceleratorTemporalLoadedResourceContext,
  db: SupabaseClient | null,
  documentContextProcessor: DocumentContextProcessor,
) {
  heartbeatTemporalActivity({ step: "run_accelerator_primitive", workflowId: context.workflowId });
  if (!db) {
    throw new Error("Document ingestion primitive requires a service-role DB context.");
  }
  const primitiveRunId = buildDeterministicTemporalRecordUuid({
    kind: "accelerator_temporal_primitive_run",
    workflowId: context.workflowId,
    inputHash: context.inputHash,
  });
  const output = await runAcceleratorPrimitive({
    primitiveId: "accelerator.index.document_context",
    actor: {
      actorId: context.workerActor.actorId,
      actorClass: "worker",
      tenantId: context.tenantId,
      portalId: context.portalId,
    },
    scope: {
      tenantId: context.tenantId,
      portalId: context.portalId,
      requestedSurface: "worker",
      sourceEventId: context.sourceEventId,
    },
    input: buildPrimitiveActivityInput(context),
    release: buildAcceleratorPrimitiveRelease({
      releaseId: context.primitiveReleaseId,
      runtimeFamily: "accelerator",
    }),
    idempotencyKey: `${context.workflowId}:${context.inputHash}:run_accelerator_primitive`,
    runId: primitiveRunId,
    store: db ? createProductionSupabasePrimitiveRunStore(db) : null,
    recordingMode: db ? "required" : "best_effort",
    metadata: buildPrimitiveActivityMetadata(context),
    handler: async () => {
      const processingFileRef = context.storagePath
        ? await getEngagementFileUrl(db, context.storagePath)
        : context.processingFileRef ?? null;
      const resolvedSource = processingFileRef && processingFileRef !== context.fileRef
        ? await resolvePortfolioContextSource(processingFileRef)
        : null;
      return documentContextProcessor({
        db,
        tenantId: context.tenantId,
        portalId: context.portalId,
        sourceDocumentId: context.sourceDocumentId ?? null,
        fileRef: context.fileRef,
        label: context.label ?? context.storagePath ?? context.entityId,
        contentType: context.contentType ?? null,
        contentHash: context.contentHash ?? null,
        documentAssetId: context.documentAssetId ?? null,
        managedObjectId: context.managedObjectId ?? null,
        memberId: context.memberId ?? null,
        sourceEventId: context.sourceEventId,
        temporalWorkflowId: context.workflowId,
        temporalWorkflowRunId: context.workflowRunId,
        accessPolicySnapshot: context.accessPolicySnapshot ?? null,
        contentOrigin: "upload",
        actorType: "platform_admin",
        resolvedSource,
      });
    },
  });
  if (context.documentAssetId) {
    await db.from("accelerator_document_assets").update({
      context_id: output.contextId,
      chunk_count: output.chunkCount,
      content_hash: output.contentHash,
      processing_status: output.status,
      processed_at: new Date().toISOString(),
      temporal_workflow_id: context.workflowId,
      temporal_workflow_run_id: context.workflowRunId,
      last_error: null,
      updated_at: new Date().toISOString(),
    }).eq("document_asset_id", context.documentAssetId);
  }

  return {
    schema: "accelerator.temporal.primitive_activity_result",
    version: 1,
    primitiveId: "accelerator.index.document_context",
    primitiveRunId,
    workflowId: context.workflowId,
    workflowRunId: context.workflowRunId,
    status: "succeeded",
    contextId: output.contextId,
    chunkCount: output.chunkCount,
    contentHash: output.contentHash,
    documentAssetId: context.documentAssetId ?? null,
    sourceKind: output.sourceKind,
    outputHash: hashAcceleratorPrimitiveValue(output),
  } satisfies AcceleratorTemporalPrimitiveActivityResult;
}

async function writeWorkflowBlockRun(args: {
  context: AcceleratorTemporalLoadedResourceContext;
  db: SupabaseClient | null;
  now: () => string;
  primitive: AcceleratorTemporalPrimitiveActivityResult;
}) {
  heartbeatTemporalActivity({ step: "write_workflow_block_run", workflowId: args.context.workflowId });
  const blockRunId = buildDeterministicTemporalRecordUuid({
    kind: "accelerator_temporal_block_run",
    workflowRunRecordId: args.context.workflowRunRecordId,
    primitiveRunId: args.primitive.primitiveRunId,
  });
  if (args.db) {
    const store = createBestEffortSupabaseWorkflowRunStore(args.db);
    const workflowRun = buildWorkflowRunRecord(args.context, args.now);
    await store.recordWorkflowRun(workflowRun);
    await store.recordBlockRun({
      workflowRunId: workflowRun.workflowRunId,
      blockRunId,
      blockType: "document_ingestion.index_context",
      primitiveId: getAcceleratorPrimitiveContract("accelerator.index.document_context").primitiveId,
      inputHash: args.context.inputHash,
      outputHash: args.primitive.outputHash,
      startedAt: args.now(),
      completedAt: args.now(),
      occurredAt: args.now(),
      status: "succeeded",
      error: null,
      parentBlockRunIds: [],
      parentPocketRef: `portal/${args.context.portalId}/documents`,
      metadata: buildTemporalRecordMetadata(args.context),
    });
  }

  return {
    schema: "accelerator.temporal.block_run_activity_result",
    version: 1,
    workflowRunRecordId: args.context.workflowRunRecordId,
    blockRunId,
    primitiveRunId: args.primitive.primitiveRunId,
    status: "succeeded",
  } satisfies AcceleratorTemporalBlockRunActivityResult;
}

async function writeProjectionStatus(args: {
  context: AcceleratorTemporalLoadedResourceContext;
  db: SupabaseClient | null;
  now: () => string;
  primitive: AcceleratorTemporalPrimitiveActivityResult;
}) {
  heartbeatTemporalActivity({ step: "write_projection_status", workflowId: args.context.workflowId });
  const freshnessAt = args.now();
  const projections = buildProjectionStatuses(args.context, args.primitive, freshnessAt);
  if (args.db) {
    for (const projection of projections) {
      await args.db.from("accelerator_projection_statuses").upsert({
        tenant_id: projection.tenantId,
        portal_id: projection.portalId,
        source_primitive_run_id: projection.sourcePrimitiveRunId,
        source_workflow_run_id: projection.sourceWorkflowRunId,
        source_event_id: projection.sourceEventId,
        release_id: projection.releaseId,
        projection_kind: projection.projectionKind,
        projection_key: projection.projectionId,
        resource_id: projection.resourceId,
        input_hash: projection.inputHash,
        output_hash: projection.outputHash,
        occurred_at: projection.occurredAt,
        accepted_at: projection.acceptedAt,
        status: "applied",
        indexed_at: freshnessAt,
        advertised_at: freshnessAt,
        metadata: buildTemporalRecordMetadata(args.context),
      });
    }
  }
  return {
    schema: "accelerator.temporal.projection_activity_result",
    version: 1,
    projectionIds: projections.map((projection) => projection.projectionId),
    freshnessAt,
    status: "applied",
  } satisfies AcceleratorTemporalProjectionActivityResult;
}

function buildPrimitiveActivityInput(context: AcceleratorTemporalLoadedResourceContext) {
  return {
    sourceEventId: context.sourceEventId,
    entityId: context.entityId,
    fileRef: context.fileRef,
    processingFileRef: context.processingFileRef ?? null,
    label: context.label ?? null,
    contentType: context.contentType ?? null,
    contentHash: context.contentHash ?? null,
    documentAssetId: context.documentAssetId ?? null,
    managedObjectId: context.managedObjectId ?? null,
    memberId: context.memberId ?? null,
    storagePath: context.storagePath ?? null,
    workflowId: context.workflowId,
  };
}

function buildPrimitiveActivityMetadata(context: AcceleratorTemporalLoadedResourceContext) {
  return {
    ...buildTemporalRecordMetadata(context),
    authoritative: context.authoritative,
    sourcePayloadHash: context.sourcePayloadHash,
  };
}

function buildTemporalRecordMetadata(context: AcceleratorTemporalLoadedResourceContext) {
  return {
    temporalWorkflowId: context.workflowId,
    temporalWorkflowRunId: context.workflowRunId,
    temporalWorkflowRunRecordId: context.workflowRunRecordId,
    sourceEventId: context.sourceEventId,
    accessPolicyVersion: context.securityContext.accessPolicyVersion,
    relationshipModelVersion: context.securityContext.relationshipModelVersion,
    requestedSurface: context.securityContext.requestedSurface,
    documentAssetId: context.documentAssetId ?? null,
    managedObjectId: context.managedObjectId ?? null,
    memberId: context.memberId ?? null,
  };
}

function buildWorkflowRunRecord(
  context: AcceleratorTemporalLoadedResourceContext,
  now: () => string,
) {
  return {
    workflowDefinitionId: "accelerator.workflow.document_ingestion",
    workflowReleaseId: context.primitiveReleaseId,
    workflowRunId: context.workflowRunRecordId,
    tenantId: context.tenantId,
    portalId: context.portalId,
    actorId: context.actorId,
    actorClass: "worker",
    sourceEventId: context.sourceEventId,
    occurredAt: now(),
    acceptedAt: now(),
    status: "succeeded" as const,
    error: null,
    metadata: buildTemporalRecordMetadata(context),
  };
}

function buildProjectionStatuses(
  context: AcceleratorTemporalLoadedResourceContext,
  primitive: AcceleratorTemporalPrimitiveActivityResult,
  freshnessAt: string,
) {
  return buildAcceleratorProjectionStatusSet({
    tenantId: context.tenantId,
    portalId: context.portalId,
    sourcePrimitiveRunId: primitive.primitiveRunId,
    sourceWorkflowRunId: context.workflowRunRecordId,
    sourceEventId: context.sourceEventId,
    releaseId: context.primitiveReleaseId,
    inputHash: context.inputHash,
    occurredAt: freshnessAt,
    acceptedAt: freshnessAt,
  });
}

function buildScheduleNextStepResult() {
  return {
    schema: "accelerator.temporal.schedule_activity_result",
    version: 1,
    terminalState: "completed",
    nextStep: null,
  } satisfies AcceleratorTemporalScheduleActivityResult;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function normalizeOutputKey(value: string | null) {
  return (value ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    || "element";
}

function labelFromOutputKey(value: string) {
  return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function readErrorMessage(error: unknown) {
  return error && typeof error === "object" && "message" in error && typeof error.message === "string"
    ? error.message
    : "unknown Supabase error";
}
