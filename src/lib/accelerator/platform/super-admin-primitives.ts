import type { SupabaseClient } from "@supabase/supabase-js";
import {
  toInboxWorkItem,
  type EaWorkItemRow,
  type SuperAdminInboxWorkItem,
} from "@/lib/accelerator/platform/super-admin-inbox";
import {
  listAcceleratorPrimitiveFunctionCatalog,
  type AcceleratorPrimitiveFunctionCatalog,
  type AcceleratorPrimitiveFunctionDefinition,
  type AcceleratorPrimitiveFunctionInvocation,
} from "@/lib/accelerator/platform/primitive-function-system";
import type { AcceleratorSolutionsTenantOption } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";

export type SuperAdminPrimitiveModule = {
  bindingId: string | null;
  bindingStatus: "connected" | "disabled" | "not_connected";
  capabilities: readonly string[];
  dataSources: readonly string[];
  description: string;
  domainHref: string | null;
  executionMode: "sync" | "temporal";
  group: string;
  id: string;
  inputSchema: Record<string, unknown>;
  label: string;
  lastInvocation: SuperAdminPrimitiveRun | null;
  legacySurface: string | null;
  mcpDelivery: Record<string, unknown>;
  operatorHref: string | null;
  outputSchema: Record<string, unknown>;
  primitiveIds: readonly string[];
  runCount: number;
  runtimeAdapter: string;
  status: "ready" | "blocked" | "configured";
};

export type SuperAdminPrimitiveRun = {
  action: string;
  artifactId?: string | null;
  functionId?: string | null;
  managedObjectId: string | null;
  operatorRoutePath?: string | null;
  outputRef?: string | null;
  profileCount?: number | null;
  primitiveRunId: string;
  recordedAt: string | null;
  routePath?: string | null;
  runId: string;
  status: string | null;
  temporalWorkflowId: string | null;
};

export type SuperAdminDocumentLayerRecord = {
  displayName: string;
  documents: readonly SuperAdminDocumentLayerDocument[];
  extractionRuns: readonly SuperAdminDocumentExtractionRun[];
  extractionSchema: SuperAdminDocumentExtractionSchema | null;
  fieldCount: number;
  memberId: string | null;
  objectClass: string | null;
  organizationName: string | null;
  recordId: string;
  state: string | null;
  suggestedFields: readonly SuperAdminDocumentLayerField[];
  surfaceBindings: readonly SuperAdminDocumentSurfaceBinding[];
  updatedAt: string | null;
};

export type SuperAdminDocumentLayerDocument = {
  chunkCount: number | null;
  contentHash: string | null;
  contextId: string | null;
  documentAssetId: string;
  fileRef: string | null;
  fileName: string;
  mimeType: string | null;
  processingFileRef: string | null;
  size: number | null;
  sourceEventId: string | null;
  status: string;
  storagePath: string | null;
  temporalWorkflowId: string | null;
  temporalWorkflowRunId: string | null;
  uploadedAt: string | null;
};

export type SuperAdminDocumentLayerField = {
  id?: string | null;
  label: string;
  path: string;
  required?: boolean;
  sampleValue: string | null;
  type?: string | null;
};

export type SuperAdminDocumentExtractionSchema = {
  extractionSchemaId: string;
  fields: readonly SuperAdminDocumentLayerField[];
  schemaVersion: number;
  status: string;
  updatedAt: string | null;
};

export type SuperAdminDocumentSurfaceBinding = {
  displayName: string;
  lastSyncStatus: string | null;
  requiresApprovedExtraction: boolean;
  status: string;
  surfaceBindingId: string;
  surfaceKey: string;
  surfaceKind: string;
  syncPolicy: string;
};

export type SuperAdminDocumentExtractionRun = {
  completedAt: string | null;
  documentAssetId: string | null;
  error: string | null;
  extractionRunId: string;
  extractionSchemaId: string | null;
  failureClass: string | null;
  fields: readonly SuperAdminDocumentExtractionReviewField[];
  idempotencyKey: string | null;
  inputHash: string | null;
  requestedAt: string | null;
  reviewRequiredAt: string | null;
  reviewedAt: string | null;
  reviewStatus: string | null;
  schemaVersion: number | null;
  sourceAssetRef: string | null;
  startedAt: string | null;
  status: string;
  updatedAt: string | null;
};

export type SuperAdminDocumentExtractionReviewField = {
  confidence: number | null;
  error: string | null;
  key: string;
  label: string;
  provenance: Record<string, unknown> | null;
  status: "pending" | "found" | "missing" | "low_confidence";
  value: string | null;
};

export type SuperAdminDocumentLayerData = {
  records: readonly SuperAdminDocumentLayerRecord[];
  source: "tenant_records" | "fixture";
  tenantSlug: string | null;
};

export type SuperAdminPrimitivesPageData = {
  backendConfigured: boolean;
  documentLayer: SuperAdminDocumentLayerData;
  error: string | null;
  generatedAt: string;
  modules: readonly SuperAdminPrimitiveModule[];
  platformAdminEmail: string | null;
  platformAdminInitials: string;
  recentRuns: readonly SuperAdminPrimitiveRun[];
  selectedTenant: AcceleratorSolutionsTenantOption;
  tenantOptions: readonly AcceleratorSolutionsTenantOption[];
};

export async function buildSuperAdminPrimitivesPageData(args: {
  db: Pick<SupabaseClient, "from"> | null;
  generatedAt?: string | null;
  platformAdminEmail: string | null;
  platformAdminInitials: string;
  selectedTenant: AcceleratorSolutionsTenantOption;
  tenantOptions: readonly AcceleratorSolutionsTenantOption[];
}): Promise<SuperAdminPrimitivesPageData> {
  const generatedAt = args.generatedAt ?? new Date().toISOString();
  if (!args.db) {
    return {
      backendConfigured: false,
      documentLayer: buildFixtureDocumentLayerData(args.selectedTenant),
      error: "Database is not configured, so primitive runtime evidence cannot be read.",
      generatedAt,
      modules: [],
      platformAdminEmail: args.platformAdminEmail,
      platformAdminInitials: args.platformAdminInitials,
      recentRuns: [],
      selectedTenant: args.selectedTenant,
      tenantOptions: args.tenantOptions,
    };
  }

  try {
    const documentLayer = await buildSuperAdminDocumentLayerData({
      db: args.db,
      selectedTenant: args.selectedTenant,
    });
    const catalog = await listAcceleratorPrimitiveFunctionCatalog({
      db: args.db,
      generatedAt,
      selectedTenant: {
        tenantId: args.selectedTenant.tenantId,
        tenantName: args.selectedTenant.tenantName,
        tenantSlug: args.selectedTenant.tenantSlug,
      },
    });
    const runbookModules = buildRunbookPrimitiveModules(await listRunbookPrimitiveWorkItems({
      db: args.db,
      selectedTenant: args.selectedTenant,
    }));
    const recentRuns = catalog.invocations.map(toSuperAdminPrimitiveRun);
    return {
      backendConfigured: true,
      documentLayer,
      error: null,
      generatedAt,
      modules: appendUniqueModules(buildPrimitiveModulesFromCatalog(catalog), runbookModules),
      platformAdminEmail: args.platformAdminEmail,
      platformAdminInitials: args.platformAdminInitials,
      recentRuns,
      selectedTenant: args.selectedTenant,
      tenantOptions: args.tenantOptions,
    };
  } catch (error) {
    return {
      backendConfigured: true,
      documentLayer: buildFixtureDocumentLayerData(args.selectedTenant),
      error: error instanceof Error ? error.message : "Failed to load primitive modules.",
      generatedAt,
      modules: [],
      platformAdminEmail: args.platformAdminEmail,
      platformAdminInitials: args.platformAdminInitials,
      recentRuns: [],
      selectedTenant: args.selectedTenant,
      tenantOptions: args.tenantOptions,
    };
  }
}

async function buildSuperAdminDocumentLayerData(args: {
  db: Pick<SupabaseClient, "from">;
  selectedTenant: AcceleratorSolutionsTenantOption;
}): Promise<SuperAdminDocumentLayerData> {
  const records = await listSuperAdminDocumentLayerRecords(args);
  if (records.length > 0) {
    return {
      records,
      source: "tenant_records",
      tenantSlug: args.selectedTenant.tenantSlug,
    };
  }
  return buildFixtureDocumentLayerData(args.selectedTenant);
}

async function listSuperAdminDocumentLayerRecords(args: {
  db: Pick<SupabaseClient, "from">;
  selectedTenant: AcceleratorSolutionsTenantOption;
}): Promise<SuperAdminDocumentLayerRecord[]> {
  const { data, error } = await args.db
    .from("accelerator_managed_objects")
    .select("managed_object_id, member_id, object_class, current_state, canonical_fields_json, derived_fields_json, updated_at")
    .in("tenant_id", tenantLookupIds(args.selectedTenant))
    .order("updated_at", { ascending: false })
    .limit(200);
  if (error || !Array.isArray(data)) return [];
  const records = data
    .map(toDocumentLayerRecord)
    .filter((record): record is SuperAdminDocumentLayerRecord => Boolean(record));
  const withAssets = await attachDocumentLayerAssets({
    db: args.db,
    records,
    selectedTenant: args.selectedTenant,
  });
  return attachDocumentLayerContracts({
    db: args.db,
    records: withAssets,
    selectedTenant: args.selectedTenant,
  });
}

function toDocumentLayerRecord(value: unknown): SuperAdminDocumentLayerRecord | null {
  const row = readRecord(value);
  if (!row) return null;
  const recordId = readString(row.managed_object_id);
  if (!recordId) return null;
  const canonicalFields = readRecord(row.canonical_fields_json) ?? {};
  const derivedFields = readRecord(row.derived_fields_json) ?? {};
  const fieldRecords = [canonicalFields, derivedFields];
  const memberId = readString(row.member_id);
  const displayName = firstStringField(fieldRecords, [
    "display_name",
    "client_name",
    "customer_name",
    "full_name",
    "founder_name",
    "name",
    "subject.name",
  ]) ?? memberId ?? recordId;
  const organizationName = firstStringField(fieldRecords, [
    "company_name",
    "company",
    "organization",
    "account_name",
    "startup_name",
    "subject.company",
  ]);
  const suggestedFields = buildSuggestedDocumentFields(fieldRecords);
  return {
    displayName,
    documents: [],
    extractionRuns: [],
    extractionSchema: null,
    fieldCount: new Set([...Object.keys(canonicalFields), ...Object.keys(derivedFields)]).size,
    memberId,
    objectClass: readString(row.object_class),
    organizationName,
    recordId,
    state: readString(row.current_state),
    suggestedFields,
    surfaceBindings: [],
    updatedAt: readString(row.updated_at),
  };
}

async function attachDocumentLayerAssets(args: {
  db: Pick<SupabaseClient, "from">;
  records: SuperAdminDocumentLayerRecord[];
  selectedTenant: AcceleratorSolutionsTenantOption;
}) {
  if (args.records.length === 0) return args.records;
  const recordIds = args.records.map((record) => record.recordId);
  const { data, error } = await args.db
    .from("accelerator_document_assets")
    .select("document_asset_id, managed_object_id, file_ref, file_name, content_type, file_size, storage_path, processing_file_ref, content_hash, source_event_id, temporal_workflow_id, temporal_workflow_run_id, context_id, chunk_count, processing_status, uploaded_at")
    .eq("tenant_id", args.selectedTenant.tenantId)
    .in("managed_object_id", recordIds)
    .order("uploaded_at", { ascending: false })
    .limit(500);
  if (error || !Array.isArray(data)) return args.records;
  const byManagedObject = new Map<string, SuperAdminDocumentLayerDocument[]>();
  for (const row of data) {
    const record = readRecord(row);
    const managedObjectId = readString(record?.managed_object_id);
    const document = toDocumentLayerDocument(record, args.selectedTenant.tenantSlug);
    if (!managedObjectId || !document) continue;
    byManagedObject.set(managedObjectId, [...(byManagedObject.get(managedObjectId) ?? []), document]);
  }
  return args.records.map((record) => ({
    ...record,
    documents: byManagedObject.get(record.recordId) ?? [],
  }));
}

async function attachDocumentLayerContracts(args: {
  db: Pick<SupabaseClient, "from">;
  records: SuperAdminDocumentLayerRecord[];
  selectedTenant: AcceleratorSolutionsTenantOption;
}) {
  if (args.records.length === 0) return args.records;
  const recordIds = args.records.map((record) => record.recordId);
  const schemaRows = await args.db
    .from("accelerator_document_extraction_schemas")
    .select("extraction_schema_id, managed_object_id, schema_version, requested_fields, status, updated_at")
    .eq("tenant_id", args.selectedTenant.tenantId)
    .in("managed_object_id", recordIds)
    .eq("status", "active")
    .order("updated_at", { ascending: false })
    .limit(500);
  if (schemaRows.error || !Array.isArray(schemaRows.data)) return args.records;

  const schemasByObject = new Map<string, SuperAdminDocumentExtractionSchema>();
  const schemaIdsByObject = new Map<string, string>();
  for (const row of schemaRows.data) {
    const record = readRecord(row);
    const managedObjectId = readString(record?.managed_object_id);
    const schema = toDocumentExtractionSchema(record);
    if (!managedObjectId || !schema || schemasByObject.has(managedObjectId)) continue;
    schemasByObject.set(managedObjectId, schema);
    schemaIdsByObject.set(managedObjectId, schema.extractionSchemaId);
  }

  const schemaIds = [...schemaIdsByObject.values()];
  const surfaceRows = schemaIds.length > 0
    ? await args.db
      .from("accelerator_document_surface_bindings")
      .select("surface_binding_id, extraction_schema_id, managed_object_id, surface_kind, surface_key, display_name, status, sync_policy, last_sync_status")
      .eq("tenant_id", args.selectedTenant.tenantId)
      .in("extraction_schema_id", schemaIds)
      .neq("status", "archived")
    : { data: [], error: null };
  const surfacesByObject = new Map<string, SuperAdminDocumentSurfaceBinding[]>();
  if (!surfaceRows.error && Array.isArray(surfaceRows.data)) {
    for (const row of surfaceRows.data) {
      const record = readRecord(row);
      const managedObjectId = readString(record?.managed_object_id);
      const surface = toDocumentSurfaceBinding(record);
      if (!managedObjectId || !surface) continue;
      surfacesByObject.set(managedObjectId, [...(surfacesByObject.get(managedObjectId) ?? []), surface]);
    }
  }

  const runRows = await args.db
    .from("accelerator_document_extraction_runs")
    .select("extraction_run_id, extraction_schema_id, document_asset_id, managed_object_id, idempotency_key, input_hash, source_asset_ref, schema_snapshot, extracted_elements, status, review_status, error, failure_class, requested_at, started_at, completed_at, review_required_at, reviewed_at, updated_at")
    .eq("tenant_id", args.selectedTenant.tenantId)
    .in("managed_object_id", recordIds)
    .order("updated_at", { ascending: false })
    .limit(500);
  const runsByObject = new Map<string, SuperAdminDocumentExtractionRun[]>();
  if (!runRows.error && Array.isArray(runRows.data)) {
    for (const row of runRows.data) {
      const record = readRecord(row);
      const managedObjectId = readString(record?.managed_object_id);
      const run = toDocumentExtractionRun(record);
      if (!managedObjectId || !run) continue;
      runsByObject.set(managedObjectId, [...(runsByObject.get(managedObjectId) ?? []), run]);
    }
  }

  return args.records.map((record) => ({
    ...record,
    extractionRuns: runsByObject.get(record.recordId) ?? [],
    extractionSchema: schemasByObject.get(record.recordId) ?? null,
    surfaceBindings: surfacesByObject.get(record.recordId) ?? [],
  }));
}

function toDocumentLayerDocument(
  row: Record<string, unknown> | null,
  tenantSlug: string | null,
): SuperAdminDocumentLayerDocument | null {
  if (!row) return null;
  const documentAssetId = readString(row.document_asset_id);
  const fileName = readString(row.file_name);
  if (!documentAssetId || !fileName) return null;
  const fileRef = normalizeDocumentFileRef(readString(row.file_ref), {
    documentAssetId,
    recordId: readString(row.managed_object_id),
    tenantSlug,
  });
  return {
    chunkCount: readNumber(row.chunk_count),
    contentHash: readString(row.content_hash),
    contextId: readString(row.context_id),
    documentAssetId,
    fileRef,
    fileName,
    mimeType: readString(row.content_type),
    processingFileRef: fileRef,
    size: readNumber(row.file_size),
    sourceEventId: readString(row.source_event_id),
    status: readString(row.processing_status) ?? "uploaded",
    storagePath: readString(row.storage_path),
    temporalWorkflowId: readString(row.temporal_workflow_id),
    temporalWorkflowRunId: readString(row.temporal_workflow_run_id),
    uploadedAt: readString(row.uploaded_at),
  };
}

function toDocumentExtractionSchema(row: Record<string, unknown> | null): SuperAdminDocumentExtractionSchema | null {
  if (!row) return null;
  const extractionSchemaId = readString(row.extraction_schema_id);
  if (!extractionSchemaId) return null;
  return {
    extractionSchemaId,
    fields: normalizeExtractionFields(row.requested_fields),
    schemaVersion: readNumber(row.schema_version) ?? 1,
    status: readString(row.status) ?? "active",
    updatedAt: readString(row.updated_at),
  };
}

function toDocumentSurfaceBinding(row: Record<string, unknown> | null): SuperAdminDocumentSurfaceBinding | null {
  if (!row) return null;
  const surfaceBindingId = readString(row.surface_binding_id);
  const surfaceKey = readString(row.surface_key);
  if (!surfaceBindingId || !surfaceKey) return null;
  return {
    displayName: readString(row.display_name) ?? labelFromPath(surfaceKey),
    lastSyncStatus: readString(row.last_sync_status),
    requiresApprovedExtraction: (readString(row.sync_policy) ?? "approved_extraction_only") === "approved_extraction_only",
    status: readString(row.status) ?? "active",
    surfaceBindingId,
    surfaceKey,
    surfaceKind: readString(row.surface_kind) ?? "internal_surface",
    syncPolicy: readString(row.sync_policy) ?? "approved_extraction_only",
  };
}

function toDocumentExtractionRun(row: Record<string, unknown> | null): SuperAdminDocumentExtractionRun | null {
  if (!row) return null;
  const extractionRunId = readString(row.extraction_run_id);
  const schemaSnapshot = readRecord(row.schema_snapshot);
  if (!extractionRunId) return null;
  return {
    completedAt: readString(row.completed_at),
    documentAssetId: readString(row.document_asset_id),
    error: readString(row.error),
    extractionRunId,
    extractionSchemaId: readString(row.extraction_schema_id),
    failureClass: readString(row.failure_class),
    fields: normalizeExtractionReviewFields(row),
    idempotencyKey: readString(row.idempotency_key),
    inputHash: readString(row.input_hash),
    requestedAt: readString(row.requested_at),
    reviewRequiredAt: readString(row.review_required_at),
    reviewedAt: readString(row.reviewed_at),
    reviewStatus: readString(row.review_status) ?? inferExtractionReviewStatus(row),
    schemaVersion: readNumber(schemaSnapshot?.schemaVersion) ?? readNumber(schemaSnapshot?.version),
    sourceAssetRef: readString(row.source_asset_ref),
    startedAt: readString(row.started_at),
    status: normalizeExtractionRunStatus(row),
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

function inferExtractionReviewStatus(row: Record<string, unknown>) {
  const status = readString(row.status);
  if (status === "approved") return "approved";
  if (status === "rejected") return "rejected";
  if (status === "review_required" || status === "completed") return "review_required";
  if (status === "stale") return "stale";
  return "pending";
}

function normalizeExtractionReviewFields(row: Record<string, unknown>): SuperAdminDocumentExtractionReviewField[] {
  const schemaSnapshot = readRecord(row.schema_snapshot);
  const fields = Array.isArray(schemaSnapshot?.fields) ? schemaSnapshot.fields : [];
  const extractedByKey = new Map(
    normalizeExtractedElements(row.extracted_elements).map((element) => [element.key, element]),
  );
  return fields.flatMap((item, index) => {
    const record = readRecord(item);
    const key = readString(record?.outputKey) ?? readString(record?.path) ?? readString(record?.fieldId) ?? `field_${index + 1}`;
    const label = readString(record?.label) ?? labelFromPath(key);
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

function normalizeExtractedElements(value: unknown): SuperAdminDocumentExtractionReviewField[] {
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
    const normalizedStatus: SuperAdminDocumentExtractionReviewField["status"] =
      status === "found" || status === "missing" || status === "low_confidence"
        ? status
        : status === "extracted"
          ? "found"
          : status === "not_found"
            ? "missing"
            : status === "needs_review"
              ? "low_confidence"
        : "pending";
    const confidence = typeof record.confidence === "number" && Number.isFinite(record.confidence)
      ? record.confidence
      : null;
    return [{
      confidence,
      error: readString(record.error),
      key,
      label: readString(record.label) ?? labelFromPath(key),
      provenance: readRecord(record.provenance) ?? { citations: Array.isArray(record.citations) ? record.citations : [] },
      status: normalizedStatus,
      value: readElementValue(record.value),
    }];
  });
}

function normalizeExtractionFields(value: unknown): SuperAdminDocumentLayerField[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const record = readRecord(item);
    const path = readString(record?.outputKey) ?? readString(record?.path);
    const label = readString(record?.label) ?? (path ? labelFromPath(path) : null);
    if (!label || !path) return [];
    return [{
      id: readString(record?.fieldId) ?? readString(record?.id),
      label,
      path,
      required: record?.required === true,
      sampleValue: readString(record?.sampleValue),
      type: readString(record?.type) ?? "text",
    }];
  });
}

function buildDocumentFileRef(args: {
  documentAssetId: string;
  recordId: string | null;
  tenantSlug: string | null;
}) {
  const params = new URLSearchParams();
  if (args.tenantSlug) params.set("tenantSlug", args.tenantSlug);
  if (args.recordId) params.set("recordId", args.recordId);
  return `/api/admin/accelerator/primitives/document-layer/documents/${encodeURIComponent(args.documentAssetId)}/file${params.size > 0 ? `?${params.toString()}` : ""}`;
}

function normalizeDocumentFileRef(
  value: string | null,
  fallback: { documentAssetId: string; recordId: string | null; tenantSlug: string | null },
) {
  return value?.startsWith("/api/admin/accelerator/primitives/document-layer/documents/") && value.includes("recordId=")
    ? value
    : buildDocumentFileRef(fallback);
}

function buildFixtureDocumentLayerData(
  selectedTenant: AcceleratorSolutionsTenantOption,
): SuperAdminDocumentLayerData {
  const tenantPrefix = selectedTenant.tenantSlug || "tenant";
  return {
    records: [{
      displayName: "Accounts Payable Ops",
      documents: [],
      extractionRuns: [],
      extractionSchema: null,
      fieldCount: 11,
      memberId: `${tenantPrefix}_client_ap`,
      objectClass: "client/account",
      organizationName: "Northstar Foods",
      recordId: `${tenantPrefix}_document_layer_record_1`,
      state: "ready_for_documents",
      suggestedFields: [{
        label: "Vendor",
        path: "vendor.name",
        sampleValue: "Aster Supply Co.",
      }, {
        label: "Invoice number",
        path: "invoice.number",
        sampleValue: "INV-2048",
      }, {
        label: "Total amount",
        path: "invoice.total_amount",
        sampleValue: "$18,420.00",
      }],
      surfaceBindings: [],
      updatedAt: null,
    }, {
      displayName: "Maya Chen",
      documents: [],
      extractionRuns: [],
      extractionSchema: null,
      fieldCount: 8,
      memberId: `${tenantPrefix}_client_healthcare`,
      objectClass: "client/person",
      organizationName: "Harbor Clinic",
      recordId: `${tenantPrefix}_document_layer_record_2`,
      state: "intake_open",
      suggestedFields: [{
        label: "Client name",
        path: "client.name",
        sampleValue: "Maya Chen",
      }, {
        label: "Effective date",
        path: "document.effective_date",
        sampleValue: "May 21, 2026",
      }, {
        label: "Plan ID",
        path: "coverage.plan_id",
        sampleValue: "PLN-39201",
      }],
      surfaceBindings: [],
      updatedAt: null,
    }, {
      displayName: "Claims Desk",
      documents: [],
      extractionRuns: [],
      extractionSchema: null,
      fieldCount: 6,
      memberId: `${tenantPrefix}_client_claims`,
      objectClass: "client/case",
      organizationName: "Keystone Mutual",
      recordId: `${tenantPrefix}_document_layer_record_3`,
      state: "needs_review",
      suggestedFields: [{
        label: "Claim number",
        path: "claim.number",
        sampleValue: "CLM-92841",
      }, {
        label: "Incident date",
        path: "incident.date",
        sampleValue: "May 8, 2026",
      }, {
        label: "Loss amount",
        path: "claim.loss_amount",
        sampleValue: "$42,300.00",
      }],
      surfaceBindings: [],
      updatedAt: null,
    }],
    source: "fixture",
    tenantSlug: selectedTenant.tenantSlug,
  };
}

function buildPrimitiveModulesFromCatalog(catalog: AcceleratorPrimitiveFunctionCatalog): SuperAdminPrimitiveModule[] {
  const bindingsByFunctionId = new Map(catalog.bindings.map((binding) => [binding.functionId, binding]));
  const runsByFunctionId = groupRunsByFunctionId(catalog.invocations);
  return catalog.functions.map((definition) => {
    const binding = bindingsByFunctionId.get(definition.functionId) ?? null;
    const runs = runsByFunctionId.get(definition.functionId) ?? [];
    const lastRun = runs[0] ? toSuperAdminPrimitiveRun(runs[0]) : null;
    return toSuperAdminPrimitiveModule({ binding, definition, lastRun, runCount: runs.length });
  });
}

function appendUniqueModules(
  catalogModules: readonly SuperAdminPrimitiveModule[],
  runbookModules: readonly SuperAdminPrimitiveModule[],
) {
  const seen = new Set(catalogModules.map((module) => module.id));
  return [
    ...catalogModules,
    ...runbookModules.filter((module) => {
      if (seen.has(module.id)) return false;
      seen.add(module.id);
      return true;
    }),
  ];
}

function buildRunbookPrimitiveModules(items: readonly SuperAdminInboxWorkItem[]): SuperAdminPrimitiveModule[] {
  return items.map(toRunbookPrimitiveModule);
}

async function listRunbookPrimitiveWorkItems(args: {
  db: Pick<SupabaseClient, "from">;
  selectedTenant: AcceleratorSolutionsTenantOption;
}) {
  const { data, error } = await args.db
    .from("accelerator_ea_work_items")
    .select("id, tenant_id, managed_object_id, member_id, title, source_kind, source_excerpt, requested_outcome, status, priority, owner_email, repeatability_score, automation_stage, source_refs_json, artifact_refs_json, triage_fields_json, runbook_candidate_json, runbook_artifact_json, handoff_plan_json, created_at, updated_at")
    .in("tenant_id", tenantLookupIds(args.selectedTenant))
    .not("runbook_artifact_json", "is", null)
    .order("updated_at", { ascending: false })
    .limit(50);
  if (error) return [];
  return Array.isArray(data)
    ? data.map((row) => toInboxWorkItem(row as EaWorkItemRow, null)).filter((item) => Boolean(item.runbookArtifact))
    : [];
}

function toRunbookPrimitiveModule(item: SuperAdminInboxWorkItem): SuperAdminPrimitiveModule {
  const artifact = readRecord(item.runbookArtifact) ?? {};
  const runbookId = readString(artifact.runbookId) ?? item.id;
  const workflowName = readString(artifact.workflowName) ?? item.title;
  const promptFunction = readRecord(artifact.promptFunction);
  const promptModule = readRecord(artifact.reusablePromptModule);
  const promptModuleId = readString(promptModule?.moduleId) ?? `${runbookId}.prompt.v1`;
  const connected = Boolean(promptFunction?.aiConnectionLabel || promptModule?.moduleId);
  return {
    bindingId: `runbook_binding_${item.id}`,
    bindingStatus: connected ? "connected" : "not_connected",
    capabilities: readStringArray(artifact.toolsConnectorsNeeded),
    dataSources: ["accelerator_ea_work_items"],
    description: item.requestedOutcome || "Generated runbook primitive.",
    domainHref: null,
    executionMode: "sync",
    group: "runbook",
    id: `function.${runbookId}`,
    inputSchema: runbookInputSchema(artifact),
    label: workflowName,
    lastInvocation: null,
    legacySurface: null,
    mcpDelivery: {
      kind: "structured_mcp_tool",
      source: "accelerator_ea_work_items.runbook_artifact_json",
      workItemId: item.id,
    },
    operatorHref: null,
    outputSchema: runbookOutputSchema(item),
    primitiveIds: [`function.${runbookId}`, promptModuleId],
    runCount: 0,
    runtimeAdapter: "accelerator.external_ai.prompt_runner.v1",
    status: connected ? "ready" : "configured",
  };
}

function toSuperAdminPrimitiveModule(args: {
  binding: AcceleratorPrimitiveFunctionCatalog["bindings"][number] | null;
  definition: AcceleratorPrimitiveFunctionDefinition;
  lastRun: SuperAdminPrimitiveRun | null;
  runCount: number;
}): SuperAdminPrimitiveModule {
  const { binding, definition, lastRun } = args;
  return {
    bindingId: binding?.bindingId ?? null,
    bindingStatus: binding?.status ?? "not_connected",
    capabilities: definition.requiredCapabilities,
    dataSources: dataSourcesForFunction(definition),
    description: definition.description,
    domainHref: lastRun?.routePath ?? null,
    executionMode: definition.executionMode,
    group: definition.functionFamily,
    id: definition.functionId,
    inputSchema: definition.inputSchema,
    label: definition.displayName,
    lastInvocation: lastRun,
    legacySurface: null,
    mcpDelivery: definition.mcpDelivery,
    operatorHref: lastRun?.operatorRoutePath ?? null,
    outputSchema: definition.outputSchema,
    primitiveIds: [definition.functionId, definition.runtimeAdapter],
    runCount: args.runCount,
    runtimeAdapter: definition.runtimeAdapter,
    status: statusForFunction({ bindingStatus: binding?.status ?? null, definition }),
  };
}

function toSuperAdminPrimitiveRun(run: AcceleratorPrimitiveFunctionInvocation): SuperAdminPrimitiveRun {
  return {
    action: run.functionId,
    artifactId: run.artifactId,
    functionId: run.functionId,
    managedObjectId: null,
    operatorRoutePath: run.operatorRoutePath,
    outputRef: run.outputRef,
    profileCount: run.profileCount,
    primitiveRunId: run.invocationId,
    recordedAt: run.startedAt,
    routePath: run.routePath,
    runId: run.invocationId,
    status: run.status,
    temporalWorkflowId: null,
  };
}

function runbookInputSchema(artifact: Record<string, unknown>) {
  const requiredInputs = readStringArray(artifact.requiredInputs);
  const properties = Object.fromEntries(
    requiredInputs.map((input) => [
      slugifyField(input),
      {
        description: input,
        type: "string",
      },
    ]),
  );
  return {
    properties: Object.keys(properties).length > 0 ? properties : {
      request: {
        description: "Runtime request, selected source refs, and member context.",
        type: "string",
      },
    },
    required: Object.keys(properties).length > 0 ? Object.keys(properties) : ["request"],
    type: "object",
  };
}

function runbookOutputSchema(item: SuperAdminInboxWorkItem) {
  return {
    properties: {
      approval: {
        description: "Review state and approval receipt.",
        type: "object",
      },
      artifact: {
        description: item.triage.expectedArtifact ?? "Generated runbook output artifact.",
        type: "object",
      },
    },
    required: ["artifact", "approval"],
    type: "object",
  };
}

function groupRunsByFunctionId(runs: readonly AcceleratorPrimitiveFunctionInvocation[]) {
  const byFunctionId = new Map<string, AcceleratorPrimitiveFunctionInvocation[]>();
  for (const run of runs) {
    byFunctionId.set(run.functionId, [
      ...(byFunctionId.get(run.functionId) ?? []),
      run,
    ]);
  }
  return byFunctionId;
}

function statusForFunction(args: {
  bindingStatus: "connected" | "disabled" | null;
  definition: AcceleratorPrimitiveFunctionDefinition;
}): SuperAdminPrimitiveModule["status"] {
  if (args.definition.status !== "active" || args.bindingStatus === "disabled") return "blocked";
  if (args.bindingStatus === "connected") return "ready";
  return "configured";
}

function dataSourcesForFunction(definition: AcceleratorPrimitiveFunctionDefinition) {
  if (definition.runtimeAdapter === "accelerator.directory_app.generator.v1") {
    return ["accelerator_primitive_functions", "accelerator_tenant_primitive_function_bindings", "accelerator_managed_objects", "accelerator_directory_app_artifacts"];
  }
  return ["accelerator_primitive_functions"];
}

function tenantLookupIds(tenant: AcceleratorSolutionsTenantOption) {
  return [...new Set([tenant.tenantId, tenant.tenantSlug].filter((value): value is string => Boolean(value)))];
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readElementValue(value: unknown) {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return null;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

function buildSuggestedDocumentFields(records: readonly Record<string, unknown>[]) {
  const fields: SuperAdminDocumentLayerField[] = [];
  for (const path of [
    "client.name",
    "company_name",
    "organization",
    "document.effective_date",
    "invoice.number",
    "invoice.total_amount",
    "claim.number",
  ]) {
    const value = firstStringField(records, [path]);
    if (value) {
      fields.push({
        label: labelFromPath(path),
        path: normalizeFieldPath(path),
        sampleValue: value,
      });
    }
  }
  return fields.slice(0, 5);
}

function firstStringField(records: readonly Record<string, unknown>[], paths: readonly string[]) {
  for (const record of records) {
    for (const path of paths) {
      const value = readPath(record, path);
      if (typeof value === "string" && value.trim().length > 0) return value.trim();
      if (typeof value === "number" && Number.isFinite(value)) return String(value);
    }
  }
  return null;
}

function readPath(record: Record<string, unknown>, path: string) {
  if (Object.prototype.hasOwnProperty.call(record, path)) return record[path];
  return path.split(".").reduce<unknown>((current, segment) => {
    if (!current || typeof current !== "object" || Array.isArray(current)) return undefined;
    return (current as Record<string, unknown>)[segment];
  }, record);
}

function labelFromPath(path: string) {
  const segment = path.split(".").filter(Boolean).pop() ?? path;
  return segment.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function normalizeFieldPath(path: string) {
  return path.replace(/[^a-zA-Z0-9_.]/g, "_").replace(/_+/g, "_").replace(/^_+|_+$/g, "");
}

function slugifyField(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    || "input";
}
