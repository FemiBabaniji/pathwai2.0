import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import {
  readRecord,
  requireAdminSolutionsRouteContext,
  resolvePlatformAdminWriteUserId,
} from "@/lib/accelerator/solutions/admin-route-helpers";
import { startAcceleratorDocumentExtractionRunTemporalWorkflow } from "@/lib/public-runtime/accelerator/documents/extraction-temporal";

export const runtime = "nodejs";

type ManagedObjectRow = {
  managed_object_id: string;
  tenant_id: string | null;
  tenant_uuid: string;
  member_id: string | null;
};

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const record = readRecord(body);
  const tenantSlug = readString(record?.tenantSlug);
  const recordId = readString(record?.recordId);
  const documentAssetId = readString(record?.documentAssetId);
  const routeContext = await requireAdminSolutionsRouteContext({ request, tenantSlug });
  if (!routeContext.success) return routeContext.response;
  if (!recordId || !documentAssetId) {
    return NextResponse.json({ error: "recordId and documentAssetId are required." }, { status: 400 });
  }

  const managedObject = await loadManagedObject({
    db: routeContext.context.db,
    recordId,
    tenantId: routeContext.context.tenant.id,
    tenantSlug: routeContext.context.tenant.slug,
  });
  if (!managedObject) {
    return NextResponse.json({ error: "Managed object not found for this tenant." }, { status: 404 });
  }

  const asset = await loadReadyDocumentAsset({
    db: routeContext.context.db,
    documentAssetId,
    managedObjectId: managedObject.managed_object_id,
    memberId: managedObject.member_id,
    tenantId: routeContext.context.tenant.id,
  });
  if (!asset.ok) return asset.response;

  const requestedFields = normalizeRequestedFields(record?.fields);
  if (requestedFields.length === 0) {
    return NextResponse.json({ error: "At least one extraction field is required." }, { status: 400 });
  }

  let schema: Record<string, unknown>;
  try {
    schema = await loadOrCreateSchema({
      actorId: resolvePlatformAdminWriteUserId(routeContext.context),
      db: routeContext.context.db,
      fields: requestedFields,
      managedObject,
      portalId: readString(asset.row.portal_id) as string,
      tenantId: routeContext.context.tenant.id,
    });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Failed to save extraction schema.",
    }, { status: 500 });
  }

  const now = new Date().toISOString();
  const schemaSnapshot = {
    schema: "coarray.document_extraction.schema_snapshot",
    version: 1,
    extractionSchemaId: readString(schema.extraction_schema_id),
    schemaVersion: readNumber(schema.schema_version) ?? 1,
    fields: Array.isArray(schema.requested_fields) ? schema.requested_fields : [],
  };
  const outputSchema = {
    schema: "coarray.document_extraction.output_schema",
    version: 1,
    fields: schemaSnapshot.fields,
  };
  const inputHash = buildExtractionInputHash({
    documentAssetId,
    managedObject,
    schemaId: readString(schema.extraction_schema_id) as string,
    schemaSnapshot,
    sourceEventId: readString(asset.row.source_event_id),
    tenantId: routeContext.context.tenant.id,
  });
  const runId = buildExtractionRunId({
    inputHash,
    tenantId: routeContext.context.tenant.id,
  });
  const existingRun = await loadExistingExtractionRun({
    db: routeContext.context.db,
    extractionRunId: runId,
    managedObject,
    tenantId: routeContext.context.tenant.id,
  });
  if (existingRun.ok && existingRun.row) {
    return NextResponse.json({
      duplicate: true,
      run: toExtractionRunResponse(existingRun.row),
    });
  }
  if (!existingRun.ok) return existingRun.response;

  const { data, error } = await routeContext.context.db
    .from("accelerator_document_extraction_runs")
    .insert({
      extraction_run_id: runId,
      idempotency_key: runId,
      input_hash: inputHash,
      tenant_id: routeContext.context.tenant.id,
      portal_id: readString(asset.row.portal_id),
      managed_object_id: managedObject.managed_object_id,
      member_id: managedObject.member_id,
      document_asset_id: documentAssetId,
      extraction_schema_id: readString(schema.extraction_schema_id),
      source_event_id: readString(asset.row.source_event_id),
      temporal_workflow_id: null,
      temporal_workflow_run_id: null,
      schema_snapshot: schemaSnapshot,
      output_schema: outputSchema,
      source_asset_ref: `document_asset:${documentAssetId}`,
      extracted_elements: [],
      status: "requested",
      review_status: "pending",
      error: null,
      requested_at: now,
      retry_count: 0,
      created_by_actor_id: resolvePlatformAdminWriteUserId(routeContext.context),
      created_by_actor_type: "platform_admin",
      updated_at: now,
    })
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message || "Failed to create extraction run." }, { status: 500 });
  }

  try {
    const temporal = await startAcceleratorDocumentExtractionRunTemporalWorkflow({
      actorId: resolvePlatformAdminWriteUserId(routeContext.context),
      documentAssetId,
      extractionRunId: runId,
      extractionSchemaId: readString(schema.extraction_schema_id) as string,
      fields: Array.isArray(schema.requested_fields) ? schema.requested_fields as Record<string, unknown>[] : [],
      inputHash,
      managedObjectId: managedObject.managed_object_id,
      memberId: managedObject.member_id,
      mode: "required",
      portalId: readString(asset.row.portal_id) as string,
      schemaVersion: readNumber(schema.schema_version) ?? 1,
      sourceEventId: readString(asset.row.source_event_id),
      tenantId: routeContext.context.tenant.id,
    });
    if (temporal) {
      await routeContext.context.db
        .from("accelerator_document_extraction_runs")
        .update({
          temporal_workflow_id: temporal.workflowId,
          temporal_workflow_run_id: temporal.runId,
          updated_at: new Date().toISOString(),
        })
        .eq("extraction_run_id", runId)
        .eq("tenant_id", routeContext.context.tenant.id)
        .eq("managed_object_id", managedObject.managed_object_id);
      return NextResponse.json({
        run: toExtractionRunResponse({
          ...data as Record<string, unknown>,
          temporal_workflow_id: temporal.workflowId,
          temporal_workflow_run_id: temporal.runId,
        }),
      });
    }
  } catch (temporalError) {
    const message = temporalError instanceof Error
      ? temporalError.message
      : "Document extraction workflow failed to start.";
    await routeContext.context.db
      .from("accelerator_document_extraction_runs")
      .update({
        error: message,
        failure_class: "document_extraction_temporal_start_failed",
        status: "error",
        updated_at: new Date().toISOString(),
      })
      .eq("extraction_run_id", runId)
      .eq("tenant_id", routeContext.context.tenant.id)
      .eq("managed_object_id", managedObject.managed_object_id);
    return NextResponse.json({
      error: message,
      run: toExtractionRunResponse({
        ...data as Record<string, unknown>,
        error: message,
        status: "error",
      }),
    }, { status: 503 });
  }

  return NextResponse.json({
    run: toExtractionRunResponse(data as Record<string, unknown>),
  });
}

async function loadReadyDocumentAsset(args: {
  db: SupabaseClient;
  documentAssetId: string;
  managedObjectId: string;
  memberId: string | null;
  tenantId: string;
}): Promise<
  | { ok: true; row: Record<string, unknown> }
  | { ok: false; response: NextResponse }
> {
  let query = args.db
    .from("accelerator_document_assets")
    .select("document_asset_id, tenant_id, portal_id, managed_object_id, source_event_id, temporal_workflow_id, temporal_workflow_run_id, processing_status, chunk_count")
    .eq("document_asset_id", args.documentAssetId)
    .eq("tenant_id", args.tenantId)
    .eq("managed_object_id", args.managedObjectId);
  query = args.memberId ? query.eq("member_id", args.memberId) : query.is("member_id", null);
  const { data, error } = await query.maybeSingle();
  if (error) {
    return { ok: false, response: NextResponse.json({ error: error.message || "Failed to load document asset." }, { status: 500 }) };
  }
  const row = data as Record<string, unknown> | null;
  if (!row) {
    return { ok: false, response: NextResponse.json({ error: "Document asset not found." }, { status: 404 }) };
  }
  const status = readString(row.processing_status);
  const chunkCount = typeof row.chunk_count === "number" ? row.chunk_count : 0;
  if (status !== "ready" || chunkCount <= 0) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Document must be ready with indexed chunks before extraction can run." }, { status: 409 }),
    };
  }
  return { ok: true, row };
}

async function loadExistingExtractionRun(args: {
  db: SupabaseClient;
  extractionRunId: string;
  managedObject: ManagedObjectRow;
  tenantId: string;
}): Promise<
  | { ok: true; row: Record<string, unknown> | null }
  | { ok: false; response: NextResponse }
> {
  let query = args.db
    .from("accelerator_document_extraction_runs")
    .select("*")
    .eq("extraction_run_id", args.extractionRunId)
    .eq("tenant_id", args.tenantId)
    .eq("managed_object_id", args.managedObject.managed_object_id);
  query = args.managedObject.member_id ? query.eq("member_id", args.managedObject.member_id) : query.is("member_id", null);
  const { data, error } = await query.maybeSingle();
  if (error) {
    return { ok: false, response: NextResponse.json({ error: error.message || "Failed to inspect extraction run." }, { status: 500 }) };
  }
  return { ok: true, row: data as Record<string, unknown> | null };
}

async function loadOrCreateSchema(args: {
  actorId: string | null;
  db: SupabaseClient;
  fields: readonly Record<string, unknown>[];
  managedObject: ManagedObjectRow;
  portalId: string;
  tenantId: string;
}) {
  const schemaId = buildExtractionSchemaId({
    managedObjectId: args.managedObject.managed_object_id,
    portalId: args.portalId,
    tenantId: args.tenantId,
  });
  const schemaVersionState = await resolveNextSchemaVersion({
    db: args.db,
    fields: args.fields,
    schemaId,
  });
  const { data, error } = await args.db
    .from("accelerator_document_extraction_schemas")
    .upsert({
      extraction_schema_id: schemaId,
      tenant_id: args.tenantId,
      portal_id: args.portalId,
      managed_object_id: args.managedObject.managed_object_id,
      member_id: args.managedObject.member_id,
      requested_fields: args.fields,
      schema_version: schemaVersionState.schemaVersion,
      status: "active",
      created_by_actor_id: args.actorId,
      created_by_actor_type: "platform_admin",
      updated_at: new Date().toISOString(),
    }, { onConflict: "extraction_schema_id" })
    .select("*")
    .single();
  if (error || !data) throw new Error(error?.message || "Failed to save extraction schema.");
  if (schemaVersionState.changed) {
    await markExistingExtractionRunsStale({
      db: args.db,
      managedObject: args.managedObject,
      now: readString((data as Record<string, unknown>).updated_at) ?? new Date().toISOString(),
      schemaId,
      tenantId: args.tenantId,
    });
  }
  return data as Record<string, unknown>;
}

async function resolveNextSchemaVersion(args: {
  db: SupabaseClient;
  fields: readonly Record<string, unknown>[];
  schemaId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_document_extraction_schemas")
    .select("schema_version, requested_fields")
    .eq("extraction_schema_id", args.schemaId)
    .maybeSingle();
  if (error) throw new Error(error.message || "Failed to load extraction schema version.");
  const row = data as Record<string, unknown> | null;
  const currentVersion = typeof row?.schema_version === "number" ? row.schema_version : 0;
  const changed = Boolean(row) && !fieldsEqual(row?.requested_fields, args.fields);
  return {
    changed,
    schemaVersion: changed ? currentVersion + 1 : Math.max(1, currentVersion),
  };
}

async function markExistingExtractionRunsStale(args: {
  db: SupabaseClient;
  managedObject: ManagedObjectRow;
  now: string;
  schemaId: string;
  tenantId: string;
}) {
  let query = args.db
    .from("accelerator_document_extraction_runs")
    .update({
      review_status: "stale",
      status: "stale",
      updated_at: args.now,
    })
    .eq("tenant_id", args.tenantId)
    .eq("managed_object_id", args.managedObject.managed_object_id)
    .eq("extraction_schema_id", args.schemaId)
    .neq("status", "stale");
  query = args.managedObject.member_id ? query.eq("member_id", args.managedObject.member_id) : query.is("member_id", null);
  await query;
}

async function loadManagedObject(args: {
  db: SupabaseClient;
  recordId: string;
  tenantId: string;
  tenantSlug: string | null;
}) {
  const { data, error } = await args.db
    .from("accelerator_managed_objects")
    .select("managed_object_id, tenant_id, tenant_uuid, member_id")
    .eq("managed_object_id", args.recordId)
    .maybeSingle();
  if (error) throw new Error(error.message || "Failed to load managed object.");
  const row = data as ManagedObjectRow | null;
  if (!row) return null;
  const tenantIds = new Set([args.tenantId, args.tenantSlug].filter((value): value is string => Boolean(value)));
  return row.tenant_uuid === args.tenantId || (row.tenant_id && tenantIds.has(row.tenant_id)) ? row : null;
}

function normalizeRequestedFields(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item, index) => {
    const record = readRecord(item);
    const label = readString(record?.label);
    const outputKey = normalizeOutputKey(readString(record?.path) ?? readString(record?.outputKey) ?? label);
    if (!label && !outputKey) return [];
    return [{
      fieldId: readString(record?.id) ?? `field_${String(index + 1).padStart(2, "0")}`,
      label: label ?? labelFromOutputKey(outputKey),
      outputKey,
      required: record?.required === true,
      type: readString(record?.type) ?? "text",
    }];
  });
}

function fieldsEqual(left: unknown, right: readonly Record<string, unknown>[]) {
  return JSON.stringify(Array.isArray(left) ? left : []) === JSON.stringify(right);
}

function toExtractionRunResponse(row: Record<string, unknown>) {
  const schemaSnapshot = readRecord(row.schema_snapshot);
  return {
    documentAssetId: readString(row.document_asset_id),
    extractionRunId: readString(row.extraction_run_id),
    extractionSchemaId: readString(row.extraction_schema_id),
    error: readString(row.error),
    fields: normalizeRunReviewFields(row),
    idempotencyKey: readString(row.idempotency_key),
    inputHash: readString(row.input_hash),
    schemaVersion: readNumber(schemaSnapshot?.schemaVersion) ?? readNumber(schemaSnapshot?.version) ?? 1,
    sourceAssetRef: readString(row.source_asset_ref),
    status: normalizeExtractionRunStatus(row),
    reviewStatus: readString(row.review_status) ?? inferReviewStatus(row),
    temporalWorkflowId: readString(row.temporal_workflow_id),
    temporalWorkflowRunId: readString(row.temporal_workflow_run_id),
    completedAt: readString(row.completed_at),
    reviewRequiredAt: readString(row.review_required_at),
    reviewedAt: readString(row.reviewed_at),
    updatedAt: readString(row.updated_at),
  };
}

function normalizeExtractionRunStatus(row: Record<string, unknown>) {
  const status = readString(row.status) ?? "requested";
  const reviewStatus = readString(row.review_status);
  if (reviewStatus === "approved" || reviewStatus === "rejected") return reviewStatus;
  if (status === "completed" && reviewStatus !== "approved" && reviewStatus !== "not_required") {
    return "review_required";
  }
  return status;
}

function inferReviewStatus(row: Record<string, unknown>) {
  const reviewStatus = readString(row.review_status);
  if (reviewStatus) return reviewStatus;
  const status = readString(row.status);
  if (status === "approved") return "approved";
  if (status === "rejected") return "rejected";
  if (status === "review_required" || status === "completed") return "review_required";
  if (status === "stale") return "stale";
  return "pending";
}

function normalizeRunReviewFields(row: Record<string, unknown>) {
  const schemaSnapshot = readRecord(row.schema_snapshot);
  const fields = Array.isArray(schemaSnapshot?.fields) ? schemaSnapshot.fields : [];
  const extractedByKey = new Map(
    normalizeExtractedElements(row.extracted_elements).map((element) => [element.key, element]),
  );
  return fields.flatMap((item, index) => {
    const record = readRecord(item);
    const key = readString(record?.outputKey) ?? readString(record?.path) ?? readString(record?.fieldId) ?? `field_${index + 1}`;
    const label = readString(record?.label) ?? labelFromOutputKey(key);
    const extracted = extractedByKey.get(key);
    return [{
      confidence: extracted?.confidence ?? null,
      error: extracted?.error ?? null,
      key,
      label,
      provenance: extracted?.provenance ?? null,
      status: extracted?.status ?? "pending",
      value: extracted?.value ?? null,
    }];
  });
}

function normalizeExtractedElements(value: unknown) {
  const recordValue = readRecord(value);
  const rawElements = Array.isArray(value)
    ? value
    : Array.isArray(recordValue?.fields)
      ? recordValue.fields
      : [];
  return rawElements.flatMap((item) => {
    const record = readRecord(item);
    const key = readString(record?.key) ?? readString(record?.outputKey);
    if (!record || !key) return [];
    const status = readString(record.status);
    const confidence = typeof record.confidence === "number" && Number.isFinite(record.confidence)
      ? record.confidence
      : null;
    return [{
      confidence,
      error: readString(record.error),
      key,
      provenance: readRecord(record.provenance) ?? { citations: Array.isArray(record.citations) ? record.citations : [] },
      status: normalizeReviewFieldStatus(status),
      value: readElementValue(record.value),
    }];
  });
}

function normalizeReviewFieldStatus(value: string | null) {
  if (value === "found" || value === "missing" || value === "low_confidence" || value === "pending") return value;
  if (value === "extracted") return "found";
  if (value === "not_found") return "missing";
  if (value === "needs_review") return "low_confidence";
  return "pending";
}

function buildExtractionSchemaId(args: { tenantId: string; portalId: string; managedObjectId: string }) {
  return `document_extraction_schema:${hashAcceleratorPrimitiveValue(args).slice(0, 32)}`;
}

function buildExtractionRunId(args: { tenantId: string; inputHash: string }) {
  return `document_extraction_run:${hashAcceleratorPrimitiveValue(args).slice(0, 32)}`;
}

function buildExtractionInputHash(args: {
  documentAssetId: string;
  managedObject: ManagedObjectRow;
  schemaId: string;
  schemaSnapshot: Record<string, unknown>;
  sourceEventId: string | null;
  tenantId: string;
}) {
  return hashAcceleratorPrimitiveValue({
    documentAssetId: args.documentAssetId,
    managedObjectId: args.managedObject.managed_object_id,
    memberId: args.managedObject.member_id,
    schemaId: args.schemaId,
    schemaSnapshot: args.schemaSnapshot,
    sourceEventId: args.sourceEventId,
    tenantId: args.tenantId,
  });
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

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readElementValue(value: unknown) {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return null;
}
