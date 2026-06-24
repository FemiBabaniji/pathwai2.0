import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const { requireAdminSolutionsRouteContextMock } = vi.hoisted(() => ({
  requireAdminSolutionsRouteContextMock: vi.fn(),
}));
const { startExtractionTemporalMock } = vi.hoisted(() => ({
  startExtractionTemporalMock: vi.fn(),
}));
const { getEngagementFileUrlMock } = vi.hoisted(() => ({
  getEngagementFileUrlMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/solutions/admin-route-helpers", () => ({
  readRecord: (value: unknown) => (
    value && typeof value === "object" && !Array.isArray(value)
      ? value as Record<string, unknown>
      : null
  ),
  readString: (value: unknown) => (
    typeof value === "string" && value.trim().length > 0 ? value.trim() : null
  ),
  requireAdminSolutionsRouteContext: requireAdminSolutionsRouteContextMock,
  resolvePlatformAdminWriteUserId: () => "platform-admin-1",
}));

vi.mock("@/lib/public-runtime/accelerator/documents/extraction-temporal", () => ({
  startAcceleratorDocumentExtractionRunTemporalWorkflow: startExtractionTemporalMock,
}));

vi.mock("@/lib/engagement/storage", () => ({
  getEngagementFileUrl: getEngagementFileUrlMock,
}));

const tenantId = "00000000-0000-4000-8000-000000000020";
const tenantSlug = "primitive-directory-lab";
const portalId = "11111111-1111-4111-8111-111111111111";
const recordId = "managed-object-1";
const memberId = "member-1";

describe("admin accelerator Document Layer API", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    startExtractionTemporalMock.mockResolvedValue({
      runId: "extraction-temporal-run-1",
      workflowId: "document-extraction-workflow-1",
    });
    getEngagementFileUrlMock.mockResolvedValue("https://files.example.test/document.pdf");
  });

  it("saves extraction schema without deleting surface bindings when surfaces are omitted", async () => {
    const existingFields = [{
      fieldId: "field_01",
      label: "Company Name",
      outputKey: "company_name",
      required: false,
      type: "text",
    }];
    const db = createSupabaseMock((query) => {
      if (query.action === "select" && query.table === "accelerator_managed_objects") {
        return { data: managedObjectRow(), error: null };
      }
      if (query.action === "select" && query.table === "engagements") {
        return { data: { id: portalId }, error: null };
      }
      if (query.action === "select" && query.table === "accelerator_document_extraction_schemas") {
        return { data: { schema_version: 2, requested_fields: existingFields }, error: null };
      }
      if (query.action === "upsert" && query.table === "accelerator_document_extraction_schemas") {
        return { data: query.values, error: null };
      }
      if (query.action === "select" && query.table === "accelerator_document_surface_bindings") {
        return {
          data: [{
            display_name: "Founder profile",
            status: "active",
            surface_binding_id: "surface-binding-1",
            surface_key: "founder_profile",
            surface_kind: "internal_surface",
          }],
          error: null,
        };
      }
      return { data: null, error: null };
    });
    mockRouteContext(db);

    const { POST } = await import("@/app/api/admin/accelerator/primitives/document-layer/schema/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/primitives/document-layer/schema", {
      body: JSON.stringify({
        fields: [{ id: "field_01", label: "Company Name", path: "company.name" }],
        recordId,
        tenantSlug,
      }),
      method: "POST",
    }));
    const json = await response.json();

    expect(response.status, JSON.stringify(json)).toBe(200);
    expect(findQuery(db.queries, "accelerator_document_surface_bindings", "delete")).toBeUndefined();
    expect(findQuery(db.queries, "accelerator_document_extraction_schemas", "upsert")?.values)
      .toMatchObject({ schema_version: 2, requested_fields: existingFields });
    expect(json.schema.surfaceBindings).toEqual([expect.objectContaining({
      surfaceBindingId: "surface-binding-1",
      surfaceKey: "founder_profile",
    })]);
  });

  it("stales existing extraction runs when schema fields change", async () => {
    const db = createSupabaseMock((query) => {
      if (query.action === "select" && query.table === "accelerator_managed_objects") {
        return { data: managedObjectRow(), error: null };
      }
      if (query.action === "select" && query.table === "engagements") {
        return { data: { id: portalId }, error: null };
      }
      if (query.action === "select" && query.table === "accelerator_document_extraction_schemas") {
        return {
          data: {
            requested_fields: [{
              fieldId: "field_01",
              label: "Legal Name",
              outputKey: "legal_name",
              required: false,
              type: "text",
            }],
            schema_version: 2,
          },
          error: null,
        };
      }
      if (query.action === "upsert" && query.table === "accelerator_document_extraction_schemas") {
        return { data: query.values, error: null };
      }
      if (query.action === "update" && query.table === "accelerator_document_extraction_runs") {
        return { data: [], error: null };
      }
      if (query.action === "select" && query.table === "accelerator_document_surface_bindings") {
        return { data: [], error: null };
      }
      return { data: null, error: null };
    });
    mockRouteContext(db);

    const { POST } = await import("@/app/api/admin/accelerator/primitives/document-layer/schema/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/primitives/document-layer/schema", {
      body: JSON.stringify({
        fields: [{ id: "field_01", label: "Company Name", path: "company.name" }],
        recordId,
        tenantSlug,
      }),
      method: "POST",
    }));
    const json = await response.json();
    const staleQuery = findQuery(db.queries, "accelerator_document_extraction_runs", "update");

    expect(response.status, JSON.stringify(json)).toBe(200);
    expect(json.schema.schemaVersion).toBe(3);
    expect(staleQuery?.values).toMatchObject({
      review_status: "stale",
      status: "stale",
    });
    expect(staleQuery?.filters).toEqual(expect.arrayContaining([
      { column: "extraction_schema_id", op: "eq", value: expect.stringContaining("document_extraction_schema:") },
      { column: "managed_object_id", op: "eq", value: recordId },
      { column: "member_id", op: "eq", value: memberId },
      { column: "tenant_id", op: "eq", value: tenantId },
    ]));
  });

  it("requires an explicit portal when saving schema for tenants with multiple portals", async () => {
    const db = createSupabaseMock((query) => {
      if (query.action === "select" && query.table === "accelerator_managed_objects") {
        return { data: managedObjectRow(), error: null };
      }
      if (query.action === "select" && query.table === "engagements") {
        return {
          data: [{ id: portalId }, { id: "22222222-2222-4222-8222-222222222222" }],
          error: null,
        };
      }
      return { data: null, error: null };
    });
    mockRouteContext(db);

    const { POST } = await import("@/app/api/admin/accelerator/primitives/document-layer/schema/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/primitives/document-layer/schema", {
      body: JSON.stringify({
        fields: [{ id: "field_01", label: "Company Name", path: "company.name" }],
        recordId,
        tenantSlug,
      }),
      method: "POST",
    }));
    const json = await response.json();

    expect(response.status, JSON.stringify(json)).toBe(409);
    expect(json.error).toBe("portalId is required when a tenant has multiple portals.");
    expect(findQuery(db.queries, "accelerator_document_extraction_schemas", "upsert")).toBeUndefined();
  });

  it("creates extraction runs only against the selected member scoped ready asset", async () => {
    const db = createSupabaseMock((query) => {
      if (query.action === "select" && query.table === "accelerator_managed_objects") {
        return { data: managedObjectRow(), error: null };
      }
      if (query.action === "select" && query.table === "accelerator_document_assets") {
        return {
          data: {
            chunk_count: 4,
            document_asset_id: "document-asset-1",
            managed_object_id: recordId,
            portal_id: portalId,
            processing_status: "ready",
            source_event_id: "source-event-1",
            temporal_workflow_id: "workflow-1",
            temporal_workflow_run_id: "run-1",
            tenant_id: tenantId,
          },
          error: null,
        };
      }
      if (query.action === "select" && query.table === "accelerator_document_extraction_schemas") {
        return { data: null, error: null };
      }
      if (query.action === "upsert" && query.table === "accelerator_document_extraction_schemas") {
        return { data: query.values, error: null };
      }
      if (query.action === "select" && query.table === "accelerator_document_extraction_runs") {
        return { data: null, error: null };
      }
      if (query.action === "insert" && query.table === "accelerator_document_extraction_runs") {
        return { data: query.values, error: null };
      }
      return { data: null, error: null };
    });
    mockRouteContext(db);

    const { POST } = await import("@/app/api/admin/accelerator/primitives/document-layer/split/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/primitives/document-layer/split", {
      body: JSON.stringify({
        documentAssetId: "document-asset-1",
        fields: [{ label: "Company Name", path: "company.name" }],
        recordId,
        tenantSlug,
      }),
      method: "POST",
    }));
    const json = await response.json();
    const assetQuery = findQuery(db.queries, "accelerator_document_assets", "select");

    expect(response.status, JSON.stringify(json)).toBe(200);
    expect(assetQuery?.filters).toEqual(expect.arrayContaining([
      { column: "managed_object_id", op: "eq", value: recordId },
      { column: "member_id", op: "eq", value: memberId },
      { column: "tenant_id", op: "eq", value: tenantId },
    ]));
    expect(findQuery(db.queries, "accelerator_document_extraction_runs", "insert")?.values)
      .toMatchObject({
        document_asset_id: "document-asset-1",
        idempotency_key: expect.stringContaining("document_extraction_run:"),
        input_hash: expect.any(String),
        managed_object_id: recordId,
        member_id: memberId,
        review_status: "pending",
        source_asset_ref: "document_asset:document-asset-1",
        status: "requested",
      });
    expect(startExtractionTemporalMock).toHaveBeenCalledWith(expect.objectContaining({
      documentAssetId: "document-asset-1",
      managedObjectId: recordId,
      memberId,
      mode: "required",
      tenantId,
      inputHash: expect.any(String),
    }));
    expect(findQuery(db.queries, "accelerator_document_extraction_runs", "update")?.values)
      .toMatchObject({
        temporal_workflow_id: "document-extraction-workflow-1",
        temporal_workflow_run_id: "extraction-temporal-run-1",
      });
  });

  it("returns an existing extraction run without clearing review output on duplicate split", async () => {
    const existingRun = {
      completed_at: "2026-05-22T01:00:00.000Z",
      document_asset_id: "document-asset-1",
      extracted_elements: {
        fields: [{
          confidence: 0.92,
          outputKey: "company_name",
          status: "extracted",
          value: "Northstar Materials",
        }],
      },
      extraction_run_id: "document_extraction_run:existing",
      extraction_schema_id: "document_extraction_schema:existing",
      idempotency_key: "document_extraction_run:existing",
      input_hash: "hash-existing",
      managed_object_id: recordId,
      schema_snapshot: {
        schemaVersion: 1,
        fields: [{
          fieldId: "field_01",
          label: "Company Name",
          outputKey: "company_name",
        }],
      },
      source_asset_ref: "document_asset:document-asset-1",
      status: "completed",
      updated_at: "2026-05-22T01:00:00.000Z",
    };
    const db = createSupabaseMock((query) => {
      if (query.action === "select" && query.table === "accelerator_managed_objects") {
        return { data: managedObjectRow(), error: null };
      }
      if (query.action === "select" && query.table === "accelerator_document_assets") {
        return {
          data: {
            chunk_count: 4,
            document_asset_id: "document-asset-1",
            managed_object_id: recordId,
            portal_id: portalId,
            processing_status: "ready",
            source_event_id: "source-event-1",
            tenant_id: tenantId,
          },
          error: null,
        };
      }
      if (query.action === "select" && query.table === "accelerator_document_extraction_schemas") {
        return { data: null, error: null };
      }
      if (query.action === "upsert" && query.table === "accelerator_document_extraction_schemas") {
        return { data: query.values, error: null };
      }
      if (query.action === "select" && query.table === "accelerator_document_extraction_runs") {
        return { data: existingRun, error: null };
      }
      return { data: null, error: null };
    });
    mockRouteContext(db);

    const { POST } = await import("@/app/api/admin/accelerator/primitives/document-layer/split/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/primitives/document-layer/split", {
      body: JSON.stringify({
        documentAssetId: "document-asset-1",
        fields: [{ label: "Company Name", path: "company.name" }],
        recordId,
        tenantSlug,
      }),
      method: "POST",
    }));
    const json = await response.json();

    expect(response.status, JSON.stringify(json)).toBe(200);
    expect(json.duplicate).toBe(true);
    expect(json.run.status).toBe("review_required");
    expect(json.run.reviewStatus).toBe("review_required");
    expect(json.run.fields[0]).toMatchObject({
      key: "company_name",
      status: "found",
      value: "Northstar Materials",
    });
    expect(findQuery(db.queries, "accelerator_document_extraction_runs", "insert")).toBeUndefined();
    expect(findQuery(db.queries, "accelerator_document_extraction_runs", "upsert")).toBeUndefined();
    expect(startExtractionTemporalMock).not.toHaveBeenCalled();
  });

  it("approves only the selected member scoped review-required extraction run", async () => {
    const existingRun = reviewRequiredRun();
    const db = createSupabaseMock((query) => {
      if (query.action === "select" && query.table === "accelerator_managed_objects") {
        return { data: managedObjectRow(), error: null };
      }
      if (query.action === "select" && query.table === "accelerator_document_extraction_runs") {
        return { data: existingRun, error: null };
      }
      if (query.action === "update" && query.table === "accelerator_document_extraction_runs") {
        return { data: { ...existingRun, ...(query.values as Record<string, unknown>) }, error: null };
      }
      return { data: null, error: null };
    });
    mockRouteContext(db);

    const { POST } = await import("@/app/api/admin/accelerator/primitives/document-layer/review/route");
    const response = await POST(new NextRequest("http://localhost/api/admin/accelerator/primitives/document-layer/review", {
      body: JSON.stringify({
        decision: "approved",
        extractionRunId: "document_extraction_run:existing",
        recordId,
        tenantSlug,
      }),
      method: "POST",
    }));
    const json = await response.json();
    const selectQuery = findQuery(db.queries, "accelerator_document_extraction_runs", "select");
    const updateQuery = findQuery(db.queries, "accelerator_document_extraction_runs", "update");

    expect(response.status, JSON.stringify(json)).toBe(200);
    expect(selectQuery?.filters).toEqual(expect.arrayContaining([
      { column: "managed_object_id", op: "eq", value: recordId },
      { column: "member_id", op: "eq", value: memberId },
      { column: "tenant_id", op: "eq", value: tenantId },
    ]));
    expect(updateQuery?.values).toMatchObject({
      review_status: "approved",
      reviewed_by_actor_id: "platform-admin-1",
      status: "approved",
    });
    expect((updateQuery?.values as Record<string, unknown>).review_decision_snapshot)
      .toMatchObject({
        decision: "approved",
        extractionRunId: "document_extraction_run:existing",
        reviewStatus: "approved",
      });
    expect(json.run).toMatchObject({
      reviewStatus: "approved",
      status: "approved",
    });
  });

  it("keeps integration fields out of surface sync until review is approved", async () => {
    const db = createSupabaseMock((query) => {
      if (query.action === "select" && query.table === "accelerator_managed_objects") {
        return { data: managedObjectRow(), error: null };
      }
      if (query.action === "select" && query.table === "accelerator_document_assets") {
        return { data: [], error: null };
      }
      if (query.action === "select" && query.table === "accelerator_document_extraction_schemas") {
        return {
          data: {
            extraction_schema_id: "document_extraction_schema:existing",
            requested_fields: [{
              fieldId: "field_01",
              label: "Company Name",
              outputKey: "company_name",
            }],
            schema_version: 1,
            status: "active",
            updated_at: "2026-05-22T01:00:00.000Z",
          },
          error: null,
        };
      }
      if (query.action === "select" && query.table === "accelerator_document_surface_bindings") {
        return {
          data: [{
            display_name: "Founder profile",
            last_sync_status: null,
            status: "active",
            surface_binding_id: "surface-binding-1",
            surface_key: "founder_profile",
            surface_kind: "internal_surface",
            sync_policy: "approved_extraction_only",
          }],
          error: null,
        };
      }
      if (query.action === "select" && query.table === "accelerator_document_extraction_runs") {
        return { data: [reviewRequiredRun()], error: null };
      }
      return { data: null, error: null };
    });
    mockRouteContext(db);

    const { GET } = await import("@/app/api/admin/accelerator/primitives/document-layer/integration-context/route");
    const response = await GET(new NextRequest(`http://localhost/api/admin/accelerator/primitives/document-layer/integration-context?tenantSlug=${tenantSlug}&recordId=${recordId}`));
    const json = await response.json();

    expect(response.status, JSON.stringify(json)).toBe(200);
    expect(json.context.integrationContract.reviewPolicy).toBe("extracted_values_require_review_before_surface_sync");
    expect(json.context.extractionRuns[0]).toMatchObject({
      readyForSurfaceSync: false,
      reviewStatus: "review_required",
      status: "review_required",
    });
    expect(json.context.extractionRuns[0].fields).toHaveLength(1);
    expect(json.context.extractionRuns[0].fieldsForSurfaceSync).toEqual([]);
    expect(json.context.surfaces[0]).toMatchObject({
      requiresApprovedExtraction: true,
      syncPolicy: "approved_extraction_only",
    });
  });

  it("loads document files only inside the selected managed object scope", async () => {
    const db = createSupabaseMock((query) => {
      if (query.action === "select" && query.table === "accelerator_document_assets") {
        return {
          data: {
            content_type: "application/pdf",
            document_asset_id: "document-asset-1",
            file_name: "agreement.pdf",
            managed_object_id: recordId,
            portal_id: portalId,
            storage_path: "engagements/portal/document-layer/agreement.pdf",
            tenant_id: tenantId,
          },
          error: null,
        };
      }
      return { data: null, error: null };
    });
    mockRouteContext(db);

    const { GET } = await import("@/app/api/admin/accelerator/primitives/document-layer/documents/[documentAssetId]/file/route");
    const response = await GET(
      new NextRequest(`http://localhost/api/admin/accelerator/primitives/document-layer/documents/document-asset-1/file?tenantSlug=${tenantSlug}&recordId=${recordId}`),
      { params: Promise.resolve({ documentAssetId: "document-asset-1" }) },
    );
    const assetQuery = findQuery(db.queries, "accelerator_document_assets", "select");

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://files.example.test/document.pdf");
    expect(assetQuery?.filters).toEqual(expect.arrayContaining([
      { column: "document_asset_id", op: "eq", value: "document-asset-1" },
      { column: "managed_object_id", op: "eq", value: recordId },
      { column: "tenant_id", op: "eq", value: tenantId },
    ]));
  });
});

function mockRouteContext(db: ReturnType<typeof createSupabaseMock>) {
  requireAdminSolutionsRouteContextMock.mockResolvedValue({
    success: true,
    context: {
      db,
      platformAdmin: {
        user: { id: "platform-admin-1" },
      },
      tenant: {
        id: tenantId,
        slug: tenantSlug,
      },
    },
  });
}

function managedObjectRow() {
  return {
    managed_object_id: recordId,
    member_id: memberId,
    tenant_id: tenantSlug,
    tenant_uuid: tenantId,
  };
}

function reviewRequiredRun() {
  return {
    completed_at: "2026-05-22T01:00:00.000Z",
    document_asset_id: "document-asset-1",
    extracted_elements: {
      fields: [{
        confidence: 0.92,
        outputKey: "company_name",
        status: "extracted",
        value: "Northstar Materials",
      }],
    },
    extraction_run_id: "document_extraction_run:existing",
    extraction_schema_id: "document_extraction_schema:existing",
    idempotency_key: "document_extraction_run:existing",
    input_hash: "hash-existing",
    managed_object_id: recordId,
    review_required_at: "2026-05-22T01:00:00.000Z",
    review_status: "review_required",
    schema_snapshot: {
      schemaVersion: 1,
      fields: [{
        fieldId: "field_01",
        label: "Company Name",
        outputKey: "company_name",
      }],
    },
    source_asset_ref: "document_asset:document-asset-1",
    status: "review_required",
    updated_at: "2026-05-22T01:00:00.000Z",
  };
}
