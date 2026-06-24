import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import {
  readRecord,
  requireAdminSolutionsRouteContext,
  resolvePlatformAdminWriteUserId,
} from "@/lib/accelerator/solutions/admin-route-helpers";

export const runtime = "nodejs";

type ManagedObjectRow = {
  managed_object_id: string;
  tenant_id: string | null;
  tenant_uuid: string;
  member_id: string | null;
};

type ReviewDecision = "approved" | "rejected";
type FieldReviewInput = {
  key: string;
  value: string | null;
};
type SurfaceSyncResult = {
  appliedAt: string | null;
  status: "applied" | "queued";
  surfaceBindingId: string;
  surfaceKey: string;
  surfaceKind: string;
  surfaceSyncRunId: string;
};

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const record = readRecord(body);
  const tenantSlug = readString(record?.tenantSlug);
  const recordId = readString(record?.recordId);
  const extractionRunId = readString(record?.extractionRunId);
  const decision = normalizeReviewDecision(record?.decision);
  const routeContext = await requireAdminSolutionsRouteContext({ request, tenantSlug });
  if (!routeContext.success) return routeContext.response;
  if (!recordId || !extractionRunId || !decision) {
    return NextResponse.json({ error: "recordId, extractionRunId, and a valid decision are required." }, { status: 400 });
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

  const existingRun = await loadScopedExtractionRun({
    db: routeContext.context.db,
    extractionRunId,
    managedObject,
    tenantId: routeContext.context.tenant.id,
  });
  if (!existingRun.ok) return existingRun.response;
  const currentStatus = normalizeExtractionRunStatus(existingRun.row);
  if (currentStatus === decision) {
    const surfaceSyncRuns = decision === "approved"
      ? await executeApprovedSurfaceSyncs({
        db: routeContext.context.db,
        decision,
        managedObject,
        now: new Date().toISOString(),
        reviewedByActorId: resolvePlatformAdminWriteUserId(routeContext.context),
        row: existingRun.row,
        tenantId: routeContext.context.tenant.id,
      })
      : [];
    return NextResponse.json({
      idempotent: true,
      run: toExtractionRunResponse(existingRun.row, surfaceSyncRuns),
      surfaceSyncRuns,
    });
  }
  if (currentStatus === "approved" || currentStatus === "rejected") {
    return NextResponse.json({ error: `Extraction run was already ${currentStatus}.` }, { status: 409 });
  }
  if (currentStatus !== "review_required") {
    return NextResponse.json({ error: "Extraction run is not ready for review." }, { status: 409 });
  }

  const reviewedAt = new Date().toISOString();
  const reviewedByActorId = resolvePlatformAdminWriteUserId(routeContext.context);
  const fieldReview = buildFieldReviewState({
    decision,
    requestedFields: normalizeFieldReviewInputs(record?.fields ?? record?.fieldReviews),
    reviewedAt,
    reviewedByActorId,
    row: existingRun.row,
  });
  const surfaceSyncRuns = decision === "approved"
    ? await executeApprovedSurfaceSyncs({
      db: routeContext.context.db,
      decision,
      managedObject,
      now: reviewedAt,
      reviewedByActorId,
      row: {
        ...existingRun.row,
        extracted_elements: fieldReview.extractedElements,
      },
      tenantId: routeContext.context.tenant.id,
    })
    : [];
  const reviewDecisionSnapshot = buildReviewDecisionSnapshot({
    decision,
    fields: fieldReview.fields,
    reviewedAt,
    reviewedByActorId,
    row: existingRun.row,
    surfaceSyncRuns: args.surfaceSyncRuns,
  });
  let query = routeContext.context.db
    .from("accelerator_document_extraction_runs")
    .update({
      extracted_elements: fieldReview.extractedElements,
      review_decision_snapshot: reviewDecisionSnapshot,
      review_status: decision,
      reviewed_at: reviewedAt,
      reviewed_by_actor_id: reviewedByActorId,
      status: decision,
      updated_at: reviewedAt,
    })
    .eq("extraction_run_id", extractionRunId)
    .eq("tenant_id", routeContext.context.tenant.id)
    .eq("managed_object_id", managedObject.managed_object_id);
  query = applyMemberScope(query, managedObject.member_id);
  const { data, error } = await query
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message || "Failed to save extraction review decision." }, { status: 500 });
  }

  return NextResponse.json({
    run: toExtractionRunResponse(data as Record<string, unknown>, surfaceSyncRuns),
    surfaceSyncRuns,
  });
}

async function loadScopedExtractionRun(args: {
  db: SupabaseClient;
  extractionRunId: string;
  managedObject: ManagedObjectRow;
  tenantId: string;
}): Promise<
  | { ok: true; row: Record<string, unknown> }
  | { ok: false; response: NextResponse }
> {
  let query = args.db
    .from("accelerator_document_extraction_runs")
    .select("*")
    .eq("extraction_run_id", args.extractionRunId)
    .eq("tenant_id", args.tenantId)
    .eq("managed_object_id", args.managedObject.managed_object_id);
  query = applyMemberScope(query, args.managedObject.member_id);
  const { data, error } = await query.maybeSingle();
  if (error) {
    return { ok: false, response: NextResponse.json({ error: error.message || "Failed to load extraction run." }, { status: 500 }) };
  }
  if (!data) {
    return { ok: false, response: NextResponse.json({ error: "Extraction run not found for this member/object." }, { status: 404 }) };
  }
  return { ok: true, row: data as Record<string, unknown> };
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

function buildReviewDecisionSnapshot(args: {
  decision: ReviewDecision;
  fields: ReturnType<typeof normalizeRunReviewFields>;
  reviewedAt: string;
  reviewedByActorId: string | null;
  row: Record<string, unknown>;
  surfaceSyncRuns: readonly SurfaceSyncResult[];
}) {
  const correctedFieldKeys = args.fields
    .filter((field) => readRecord(field.provenance)?.reviewCorrection === true)
    .map((field) => field.key);
  return {
    schema: "coarray.document_extraction.review_decision",
    version: 2,
    decision: args.decision,
    reviewStatus: args.decision,
    reviewedAt: args.reviewedAt,
    reviewedByActorId: args.reviewedByActorId,
    documentAssetId: readString(args.row.document_asset_id),
    extractionRunId: readString(args.row.extraction_run_id),
    extractionSchemaId: readString(args.row.extraction_schema_id),
    fieldCount: args.fields.length,
    approvedFieldKeys: args.decision === "approved" ? args.fields.map((field) => field.key) : [],
    correctedFieldKeys,
    rejectedFieldKeys: args.decision === "rejected" ? args.fields.map((field) => field.key) : [],
    schemaVersion: readNumber(readRecord(args.row.schema_snapshot)?.schemaVersion)
      ?? readNumber(readRecord(args.row.schema_snapshot)?.version)
      ?? 1,
    sourceAssetRef: readString(args.row.source_asset_ref),
    surfaceSyncRuns,
  };
}

function toExtractionRunResponse(
  row: Record<string, unknown>,
  surfaceSyncRuns: readonly SurfaceSyncResult[] = [],
) {
  const schemaSnapshot = readRecord(row.schema_snapshot);
  return {
    completedAt: readString(row.completed_at),
    documentAssetId: readString(row.document_asset_id),
    error: readString(row.error),
    extractionRunId: readString(row.extraction_run_id),
    extractionSchemaId: readString(row.extraction_schema_id),
    failureClass: readString(row.failure_class),
    fields: normalizeRunReviewFields(row),
    idempotencyKey: readString(row.idempotency_key),
    inputHash: readString(row.input_hash),
    reviewDecision: readRecord(row.review_decision_snapshot),
    surfaceSyncRuns,
    reviewRequiredAt: readString(row.review_required_at),
    reviewedAt: readString(row.reviewed_at),
    reviewStatus: readString(row.review_status) ?? inferReviewStatus(row),
    schemaVersion: readNumber(schemaSnapshot?.schemaVersion) ?? readNumber(schemaSnapshot?.version) ?? 1,
    sourceAssetRef: readString(row.source_asset_ref),
    status: normalizeExtractionRunStatus(row),
    temporalWorkflowId: readString(row.temporal_workflow_id),
    temporalWorkflowRunId: readString(row.temporal_workflow_run_id),
    updatedAt: readString(row.updated_at),
  };
}

function buildFieldReviewState(args: {
  decision: ReviewDecision;
  requestedFields: readonly FieldReviewInput[];
  reviewedAt: string;
  reviewedByActorId: string | null;
  row: Record<string, unknown>;
}) {
  const requestedByKey = new Map(args.requestedFields.map((field) => [field.key, field]));
  const schemaSnapshot = readRecord(args.row.schema_snapshot);
  const schemaFields = Array.isArray(schemaSnapshot?.fields) ? schemaSnapshot.fields : [];
  const existingByKey = new Map(normalizeExtractedElements(args.row.extracted_elements).map((field) => [field.key, field]));
  const fields = schemaFields.flatMap((item, index) => {
    const record = readRecord(item);
    const key = readString(record?.outputKey) ?? readString(record?.path) ?? readString(record?.fieldId) ?? `field_${index + 1}`;
    const existing = existingByKey.get(key);
    const requested = requestedByKey.get(key);
    const originalValue = existing?.value ?? null;
    const reviewedValue = requested ? requested.value : originalValue;
    const corrected = requested !== undefined && reviewedValue !== originalValue;
    const provenance = {
      ...(readRecord(existing?.provenance) ?? {}),
      fieldReview: {
        decision: args.decision,
        originalValue,
        reviewedAt: args.reviewedAt,
        reviewedByActorId: args.reviewedByActorId,
        value: reviewedValue,
      },
      reviewCorrection: corrected,
    };
    return [{
      confidence: existing?.confidence ?? null,
      error: existing?.error ?? null,
      key,
      label: readString(record?.label) ?? labelFromOutputKey(key),
      provenance,
      status: reviewedValue ? "found" as const : existing?.status ?? "missing" as const,
      value: reviewedValue,
    }];
  });

  return {
    fields,
    extractedElements: {
      ...(readRecord(args.row.extracted_elements) ?? {}),
      schema: "coarray.document_extraction.extracted_elements",
      version: 2,
      fields: fields.map((field) => ({
        confidence: field.confidence,
        error: field.error,
        key: field.key,
        label: field.label,
        outputKey: field.key,
        provenance: field.provenance,
        status: field.status === "found" ? "extracted" : field.status === "low_confidence" ? "needs_review" : field.status === "missing" ? "not_found" : "pending",
        value: field.value,
      })),
    },
  };
}

async function executeApprovedSurfaceSyncs(args: {
  db: SupabaseClient;
  decision: ReviewDecision;
  managedObject: ManagedObjectRow;
  now: string;
  reviewedByActorId: string | null;
  row: Record<string, unknown>;
  tenantId: string;
}): Promise<SurfaceSyncResult[]> {
  if (args.decision !== "approved") return [];
  const extractionSchemaId = readString(args.row.extraction_schema_id);
  const extractionRunId = readString(args.row.extraction_run_id);
  const portalId = readString(args.row.portal_id);
  if (!extractionSchemaId || !extractionRunId || !portalId) return [];
  const surfaces = await loadSurfaceBindingsForSync({
    db: args.db,
    extractionSchemaId,
    managedObject: args.managedObject,
    tenantId: args.tenantId,
  });
  if (surfaces.length === 0) return [];
  const fields = normalizeRunReviewFields(args.row)
    .filter((field) => field.status === "found" && field.value !== null)
    .map((field) => ({
      confidence: field.confidence,
      key: field.key,
      label: field.label,
      provenance: field.provenance,
      value: field.value,
    }));
  const outputHash = hashAcceleratorPrimitiveValue({
    extractionRunId,
    fields,
    managedObjectId: args.managedObject.managed_object_id,
    memberId: args.managedObject.member_id,
    reviewStatus: "approved",
  });
  const results: SurfaceSyncResult[] = [];
  for (const surface of surfaces) {
    const surfaceBindingId = readString(surface.surface_binding_id);
    const surfaceKey = readString(surface.surface_key);
    const surfaceKind = readString(surface.surface_kind) ?? "internal_surface";
    if (!surfaceBindingId || !surfaceKey) continue;
    const status = resolveSurfaceSyncStatus(surfaceKind, readRecord(surface.config_json));
    const surfaceSyncRunId = buildSurfaceSyncRunId({
      extractionRunId,
      outputHash,
      surfaceBindingId,
      tenantId: args.tenantId,
    });
    const outputPayload = {
      schema: "coarray.document_surface_sync.payload",
      version: 1,
      fields,
      integration: {
        surfaceBindingId,
        surfaceKey,
        surfaceKind,
      },
      review: {
        approvedAt: args.now,
        approvedByActorId: args.reviewedByActorId,
        extractionRunId,
        outputHash,
      },
      scope: {
        managedObjectId: args.managedObject.managed_object_id,
        memberId: args.managedObject.member_id,
        portalId,
        tenantId: args.tenantId,
      },
    };
    const { error } = await args.db
      .from("accelerator_document_surface_sync_runs")
      .upsert({
        surface_sync_run_id: surfaceSyncRunId,
        tenant_id: args.tenantId,
        portal_id: portalId,
        managed_object_id: args.managedObject.managed_object_id,
        member_id: args.managedObject.member_id,
        extraction_run_id: extractionRunId,
        extraction_schema_id: extractionSchemaId,
        surface_binding_id: surfaceBindingId,
        surface_kind: surfaceKind,
        surface_key: surfaceKey,
        sync_policy: readString(surface.sync_policy) ?? "approved_extraction_only",
        idempotency_key: surfaceSyncRunId,
        input_hash: readString(args.row.input_hash),
        output_hash: outputHash,
        output_payload: outputPayload,
        status,
        requested_at: args.now,
        applied_at: status === "applied" ? args.now : null,
        updated_at: args.now,
      }, { onConflict: "surface_sync_run_id" });
    if (error) {
      throw new Error(error.message || "Failed to persist document surface sync run.");
    }
    await args.db
      .from("accelerator_document_surface_bindings")
      .update({
        last_sync_status: status,
        last_synced_at: status === "applied" ? args.now : null,
        updated_at: args.now,
      })
      .eq("tenant_id", args.tenantId)
      .eq("surface_binding_id", surfaceBindingId)
      .eq("managed_object_id", args.managedObject.managed_object_id);
    results.push({
      appliedAt: status === "applied" ? args.now : null,
      status,
      surfaceBindingId,
      surfaceKey,
      surfaceKind,
      surfaceSyncRunId,
    });
  }
  return results;
}

async function loadSurfaceBindingsForSync(args: {
  db: SupabaseClient;
  extractionSchemaId: string;
  managedObject: ManagedObjectRow;
  tenantId: string;
}) {
  let query = args.db
    .from("accelerator_document_surface_bindings")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .eq("managed_object_id", args.managedObject.managed_object_id)
    .eq("extraction_schema_id", args.extractionSchemaId)
    .neq("status", "archived");
  query = applyMemberScope(query, args.managedObject.member_id);
  const { data, error } = await query;
  if (error) throw new Error(error.message || "Failed to load surface bindings.");
  return Array.isArray(data) ? data.flatMap((item) => {
    const record = readRecord(item);
    return record ? [record] : [];
  }) : [];
}

function normalizeFieldReviewInputs(value: unknown): FieldReviewInput[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const record = readRecord(item);
    const key = readString(record?.key) ?? readString(record?.outputKey) ?? readString(record?.path);
    if (!key) return [];
    return [{
      key,
      value: readElementValue(record?.value),
    }];
  });
}

function buildSurfaceSyncRunId(args: {
  extractionRunId: string;
  outputHash: string;
  surfaceBindingId: string;
  tenantId: string;
}) {
  return `document_surface_sync:${hashAcceleratorPrimitiveValue(args).slice(0, 32)}`;
}

function resolveSurfaceSyncStatus(surfaceKind: string, config: Record<string, unknown> | null): SurfaceSyncResult["status"] {
  const executionMode = readString(config?.executionMode);
  if (executionMode === "queue" || executionMode === "outbox") return "queued";
  if (surfaceKind.includes("connector") || surfaceKind.includes("external") || surfaceKind.includes("mcp")) return "queued";
  return "applied";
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

function normalizeReviewDecision(value: unknown): ReviewDecision | null {
  const decision = readString(value);
  return decision === "approved" || decision === "rejected" ? decision : null;
}

function applyMemberScope<T extends {
  eq: (column: string, value: unknown) => T;
  is: (column: string, value: unknown) => T;
}>(query: T, memberId: string | null) {
  return memberId ? query.eq("member_id", memberId) : query.is("member_id", null);
}

function readElementValue(value: unknown) {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return null;
}

function labelFromOutputKey(value: string) {
  return value.replace(/[_-]/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}
