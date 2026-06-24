import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  readRecord,
  readString,
  requireAdminSolutionsRouteContext,
} from "@/lib/accelerator/solutions/admin-route-helpers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const tenantSlug = readString(request.nextUrl.searchParams.get("tenantSlug"));
  const recordId = readString(request.nextUrl.searchParams.get("recordId"));
  const includeChunks = request.nextUrl.searchParams.get("includeChunks") === "1";
  const routeContext = await requireAdminSolutionsRouteContext({ request, tenantSlug });
  if (!routeContext.success) return routeContext.response;
  if (!recordId) {
    return NextResponse.json({ error: "recordId is required." }, { status: 400 });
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

  const documents = await loadDocuments({
    db: routeContext.context.db,
    includeChunks,
    memberId: managedObject.member_id,
    recordId: managedObject.managed_object_id,
    tenantId: routeContext.context.tenant.id,
  });
  const schema = await loadSchema({
    db: routeContext.context.db,
    memberId: managedObject.member_id,
    recordId: managedObject.managed_object_id,
    tenantId: routeContext.context.tenant.id,
  });
  const surfaces = schema
    ? await loadSurfaces({
      db: routeContext.context.db,
      memberId: managedObject.member_id,
      recordId: managedObject.managed_object_id,
      schemaId: schema.extractionSchemaId,
      tenantId: routeContext.context.tenant.id,
    })
    : [];
  const runs = await loadExtractionRuns({
    db: routeContext.context.db,
    memberId: managedObject.member_id,
    recordId: managedObject.managed_object_id,
    tenantId: routeContext.context.tenant.id,
  });

  return NextResponse.json({
    context: {
      schema: "coarray.document_layer.integration_context",
      version: 1,
      integrationContract: {
        purpose: "member_scoped_document_context",
        surfaces: "source_documents, extracted_elements, connected_systems",
        scopePolicy: "tenant_and_managed_object_required",
        reviewPolicy: "extracted_values_require_review_before_surface_sync",
        ingestionAuthority: "temporal_document_ingestion",
        statusVocabulary: [
          "uploaded",
          "queued",
          "processing",
          "ready",
          "requested",
          "running",
          "review_required",
          "approved",
          "rejected",
          "stale",
          "error",
        ],
      },
      tenantId: routeContext.context.tenant.id,
      tenantSlug: routeContext.context.tenant.slug,
      managedObjectId: managedObject.managed_object_id,
      memberId: managedObject.member_id,
      ready: documents.some((document) => document.status === "ready" && (document.chunkCount ?? 0) > 0),
      documents,
      extractionSchema: schema,
      extractionRuns: runs,
      surfaces,
    },
  });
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
  const row = data as Record<string, unknown> | null;
  if (!row) return null;
  const tenantIds = new Set([args.tenantId, args.tenantSlug].filter((value): value is string => Boolean(value)));
  const tenantUuid = readString(row.tenant_uuid);
  const legacyTenantId = readString(row.tenant_id);
  if (tenantUuid !== args.tenantId && (!legacyTenantId || !tenantIds.has(legacyTenantId))) return null;
  return {
    managed_object_id: readString(row.managed_object_id) as string,
    member_id: readString(row.member_id),
  };
}

async function loadDocuments(args: {
  db: SupabaseClient;
  includeChunks: boolean;
  memberId: string | null;
  recordId: string;
  tenantId: string;
}) {
  let query = args.db
    .from("accelerator_document_assets")
    .select("document_asset_id, managed_object_id, member_id, source_event_id, temporal_workflow_id, temporal_workflow_run_id, context_id, file_name, content_type, file_size, content_hash, chunk_count, processing_status, last_error, processed_at, updated_at")
    .eq("tenant_id", args.tenantId)
    .eq("managed_object_id", args.recordId);
  query = applyMemberScope(query, args.memberId);
  const { data, error } = await query
    .order("updated_at", { ascending: false })
    .limit(100);
  if (error || !Array.isArray(data)) return [];
  const documents = data.flatMap((row) => {
    const record = readRecord(row);
    const documentAssetId = readString(record?.document_asset_id);
    if (!record || !documentAssetId) return [];
    return [{
      documentAssetId,
      managedObjectId: readString(record.managed_object_id),
      memberId: readString(record.member_id),
      sourceEventId: readString(record.source_event_id),
      temporalWorkflowId: readString(record.temporal_workflow_id),
      temporalWorkflowRunId: readString(record.temporal_workflow_run_id),
      contextId: readString(record.context_id),
      fileName: readString(record.file_name),
      mimeType: readString(record.content_type),
      size: readNumber(record.file_size),
      contentHash: readString(record.content_hash),
      chunkCount: readNumber(record.chunk_count),
      status: readString(record.processing_status) ?? "uploaded",
      lastError: readString(record.last_error),
      processedAt: readString(record.processed_at),
      updatedAt: readString(record.updated_at),
    }];
  });
  if (!args.includeChunks) return documents;
  const chunksByDocument = await loadChunks({
    assetIds: documents.map((document) => document.documentAssetId),
    db: args.db,
    memberId: args.memberId,
    recordId: args.recordId,
    tenantId: args.tenantId,
  });
  return documents.map((document) => ({
    ...document,
    chunks: chunksByDocument[document.documentAssetId] ?? [],
  }));
}

async function loadChunks(args: {
  assetIds: readonly string[];
  db: SupabaseClient;
  memberId: string | null;
  recordId: string;
  tenantId: string;
}) {
  if (args.assetIds.length === 0) return {};
  let query = args.db
    .from("accelerator_document_context_chunks")
    .select("id, document_asset_id, managed_object_id, member_id, source_event_id, chunk_index, content, content_hash, token_count, embedding_model, embedding_dim")
    .eq("tenant_id", args.tenantId)
    .eq("managed_object_id", args.recordId)
    .in("document_asset_id", args.assetIds)
    .order("chunk_index", { ascending: true });
  query = applyMemberScope(query, args.memberId);
  const { data, error } = await query;
  if (error || !Array.isArray(data)) return {};

  const chunksByDocument: Record<string, Array<Record<string, unknown>>> = {};
  for (const row of data) {
    const record = readRecord(row);
    const documentAssetId = readString(record?.document_asset_id);
    const chunkId = readString(record?.id);
    if (!record || !documentAssetId || !chunkId) continue;
    const content = readString(record.content) ?? "";
    chunksByDocument[documentAssetId] = [
      ...(chunksByDocument[documentAssetId] ?? []),
      {
        chunkId,
        chunkIndex: readNumber(record.chunk_index) ?? 0,
        contentPreview: content.length > 240 ? `${content.slice(0, 240)}...` : content,
        contentHash: readString(record.content_hash),
        embeddingDim: readNumber(record.embedding_dim),
        embeddingModel: readString(record.embedding_model),
        managedObjectId: readString(record.managed_object_id),
        memberId: readString(record.member_id),
        sourceEventId: readString(record.source_event_id),
        tokenCount: readNumber(record.token_count),
      },
    ];
  }
  return chunksByDocument;
}

async function loadSchema(args: {
  db: SupabaseClient;
  memberId: string | null;
  recordId: string;
  tenantId: string;
}) {
  let query = args.db
    .from("accelerator_document_extraction_schemas")
    .select("extraction_schema_id, requested_fields, schema_version, status, updated_at")
    .eq("tenant_id", args.tenantId)
    .eq("managed_object_id", args.recordId)
    .eq("status", "active");
  query = applyMemberScope(query, args.memberId);
  const { data, error } = await query
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error || !data) return null;
  const record = data as Record<string, unknown>;
  return {
    extractionSchemaId: readString(record.extraction_schema_id),
    fields: Array.isArray(record.requested_fields) ? record.requested_fields : [],
    schemaVersion: readNumber(record.schema_version) ?? 1,
    status: readString(record.status) ?? "active",
    updatedAt: readString(record.updated_at),
  };
}

async function loadSurfaces(args: {
  db: SupabaseClient;
  memberId: string | null;
  recordId: string;
  schemaId: string | null;
  tenantId: string;
}) {
  if (!args.schemaId) return [];
  let query = args.db
    .from("accelerator_document_surface_bindings")
    .select("surface_binding_id, surface_kind, surface_key, display_name, status, sync_policy, last_sync_status, last_synced_at")
    .eq("tenant_id", args.tenantId)
    .eq("managed_object_id", args.recordId)
    .eq("extraction_schema_id", args.schemaId)
    .neq("status", "archived");
  query = applyMemberScope(query, args.memberId);
  const { data, error } = await query
    .order("updated_at", { ascending: false });
  if (error || !Array.isArray(data)) return [];
  return data.flatMap((row) => {
    const record = readRecord(row);
    const surfaceBindingId = readString(record?.surface_binding_id);
    if (!record || !surfaceBindingId) return [];
    return [{
      surfaceBindingId,
      surfaceKind: readString(record.surface_kind),
      surfaceKey: readString(record.surface_key),
      displayName: readString(record.display_name),
      status: readString(record.status) ?? "active",
      syncPolicy: readString(record.sync_policy) ?? "approved_extraction_only",
      lastSyncStatus: readString(record.last_sync_status),
      lastSyncedAt: readString(record.last_synced_at),
      requiresApprovedExtraction: (readString(record.sync_policy) ?? "approved_extraction_only") === "approved_extraction_only",
    }];
  });
}

async function loadExtractionRuns(args: {
  db: SupabaseClient;
  memberId: string | null;
  recordId: string;
  tenantId: string;
}) {
  let query = args.db
    .from("accelerator_document_extraction_runs")
    .select("extraction_run_id, extraction_schema_id, document_asset_id, source_event_id, temporal_workflow_id, temporal_workflow_run_id, idempotency_key, input_hash, source_asset_ref, schema_snapshot, extracted_elements, review_decision_snapshot, status, review_status, error, failure_class, requested_at, started_at, completed_at, review_required_at, reviewed_at, updated_at")
    .eq("tenant_id", args.tenantId)
    .eq("managed_object_id", args.recordId);
  query = applyMemberScope(query, args.memberId);
  const { data, error } = await query
    .order("updated_at", { ascending: false })
    .limit(25);
  if (error || !Array.isArray(data)) return [];
  return data.flatMap((row) => {
    const record = readRecord(row);
    const extractionRunId = readString(record?.extraction_run_id);
    if (!record || !extractionRunId) return [];
    const reviewStatus = inferReviewStatus(record);
    const schemaVersion = readNumber(readRecord(record.schema_snapshot)?.schemaVersion) ?? readNumber(readRecord(record.schema_snapshot)?.version);
    const readyForSurfaceSync = reviewStatus === "approved";
    const fields = withFieldTrustMetadata({
      documentAssetId: readString(record.document_asset_id),
      extractionRunId,
      fields: normalizeRunReviewFields(record),
      readyForSurfaceSync,
      reviewStatus,
      schemaVersion,
    });
    return [{
      extractionRunId,
      extractionSchemaId: readString(record.extraction_schema_id),
      documentAssetId: readString(record.document_asset_id),
      sourceEventId: readString(record.source_event_id),
      temporalWorkflowId: readString(record.temporal_workflow_id),
      temporalWorkflowRunId: readString(record.temporal_workflow_run_id),
      fields,
      fieldsForSurfaceSync: readyForSurfaceSync ? fields : [],
      idempotencyKey: readString(record.idempotency_key),
      inputHash: readString(record.input_hash),
      reviewDecision: readRecord(record.review_decision_snapshot),
      schemaVersion,
      sourceAssetRef: readString(record.source_asset_ref),
      status: normalizeExtractionRunStatus(record),
      reviewStatus,
      readyForSurfaceSync,
      error: readString(record.error),
      failureClass: readString(record.failure_class),
      requestedAt: readString(record.requested_at),
      startedAt: readString(record.started_at),
      completedAt: readString(record.completed_at),
      reviewRequiredAt: readString(record.review_required_at),
      reviewedAt: readString(record.reviewed_at),
      updatedAt: readString(record.updated_at),
    }];
  });
}

function withFieldTrustMetadata(args: {
  documentAssetId: string | null;
  extractionRunId: string;
  fields: ReturnType<typeof normalizeRunReviewFields>;
  readyForSurfaceSync: boolean;
  reviewStatus: string;
  schemaVersion: number | null;
}) {
  return args.fields.map((field) => ({
    ...field,
    readyForSurfaceSync: args.readyForSurfaceSync,
    trust: {
      documentAssetId: args.documentAssetId,
      extractionRunId: args.extractionRunId,
      reviewStatus: args.reviewStatus,
      schemaVersion: args.schemaVersion,
      surfaceSafe: args.readyForSurfaceSync,
    },
  }));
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
    const label = readString(record?.label) ?? key.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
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

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readElementValue(value: unknown) {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return null;
}

function applyMemberScope<T extends {
  eq: (column: string, value: unknown) => T;
  is: (column: string, value: unknown) => T;
}>(query: T, memberId: string | null) {
  return memberId ? query.eq("member_id", memberId) : query.is("member_id", null);
}
