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

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const record = readRecord(body);
  const tenantSlug = readString(record?.tenantSlug);
  const recordId = readString(record?.recordId);
  const requestedPortalId = readString(record?.portalId);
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

  const portalResult = await resolveDocumentLayerPortal({
    db: routeContext.context.db,
    requestedPortalId,
    tenantId: routeContext.context.tenant.id,
  });
  if (!portalResult.ok) return portalResult.response;
  const portal = portalResult.portal;
  if (!portal) {
    return NextResponse.json({ error: "Tenant has no portal for document extraction schemas." }, { status: 409 });
  }

  const actorId = resolvePlatformAdminWriteUserId(routeContext.context);
  const requestedFields = normalizeRequestedFields(record?.fields);
  if (requestedFields.length === 0) {
    return NextResponse.json({ error: "At least one extraction field is required." }, { status: 400 });
  }
  const schemaId = buildExtractionSchemaId({
    managedObjectId: managedObject.managed_object_id,
    portalId: portal.id,
    tenantId: routeContext.context.tenant.id,
  });
  let schemaVersionState: { changed: boolean; schemaVersion: number };
  try {
    schemaVersionState = await resolveNextSchemaVersion({
      db: routeContext.context.db,
      fields: requestedFields,
      schemaId,
    });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Failed to load extraction schema version.",
    }, { status: 500 });
  }
  const now = new Date().toISOString();

  const { data: schema, error: schemaError } = await routeContext.context.db
    .from("accelerator_document_extraction_schemas")
    .upsert({
      extraction_schema_id: schemaId,
      tenant_id: routeContext.context.tenant.id,
      portal_id: portal.id,
      managed_object_id: managedObject.managed_object_id,
      member_id: managedObject.member_id,
      requested_fields: requestedFields,
      schema_version: schemaVersionState.schemaVersion,
      status: "active",
      created_by_actor_id: actorId,
      created_by_actor_type: "platform_admin",
      updated_at: now,
    }, { onConflict: "extraction_schema_id" })
    .select("*")
    .single();

  if (schemaError || !schema) {
    return NextResponse.json({ error: schemaError?.message || "Failed to save extraction schema." }, { status: 500 });
  }

  if (schemaVersionState.changed) {
    await markExistingExtractionRunsStale({
      db: routeContext.context.db,
      managedObject,
      now,
      schemaId,
      tenantId: routeContext.context.tenant.id,
    });
  }

  let surfaceBindings: ReturnType<typeof toSurfaceBindingResponse>[] = [];
  try {
    surfaceBindings = Array.isArray(record?.surfaces)
      ? await replaceSurfaceBindings({
        db: routeContext.context.db,
        managedObject,
        portalId: portal.id,
        schemaId,
        surfaces: normalizeSurfaceBindings(record.surfaces),
        tenantId: routeContext.context.tenant.id,
        now,
      })
      : await listSurfaceBindings({
        db: routeContext.context.db,
        schemaId,
        tenantId: routeContext.context.tenant.id,
      });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Failed to save surface bindings.",
    }, { status: 500 });
  }

  return NextResponse.json({
    schema: toSchemaResponse(schema as Record<string, unknown>, surfaceBindings),
  });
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

async function listSurfaceBindings(args: {
  db: SupabaseClient;
  schemaId: string;
  tenantId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_document_surface_bindings")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .eq("extraction_schema_id", args.schemaId)
    .eq("status", "active");
  if (error) throw new Error(error.message || "Failed to load surface bindings.");
  return Array.isArray(data) ? data.map((row) => toSurfaceBindingResponse(row as Record<string, unknown>)) : [];
}

async function replaceSurfaceBindings(args: {
  db: SupabaseClient;
  managedObject: ManagedObjectRow;
  now: string;
  portalId: string;
  schemaId: string;
  surfaces: readonly NormalizedSurfaceBinding[];
  tenantId: string;
}) {
  await args.db
    .from("accelerator_document_surface_bindings")
    .delete()
    .eq("tenant_id", args.tenantId)
    .eq("extraction_schema_id", args.schemaId);

  if (args.surfaces.length === 0) return [];

  const rows = args.surfaces.map((surface) => ({
    surface_binding_id: buildSurfaceBindingId({
      schemaId: args.schemaId,
      surfaceKey: surface.surfaceKey,
      tenantId: args.tenantId,
    }),
    tenant_id: args.tenantId,
    portal_id: args.portalId,
    managed_object_id: args.managedObject.managed_object_id,
    member_id: args.managedObject.member_id,
    extraction_schema_id: args.schemaId,
    surface_kind: surface.surfaceKind,
    surface_key: surface.surfaceKey,
    display_name: surface.displayName,
    config_json: surface.config,
    status: "active",
    updated_at: args.now,
  }));

  const { data, error } = await args.db
    .from("accelerator_document_surface_bindings")
    .insert(rows)
    .select("*");

  if (error) {
    throw new Error(error.message || "Failed to save surface bindings.");
  }
  return Array.isArray(data) ? data.map((row) => toSurfaceBindingResponse(row as Record<string, unknown>)) : [];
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

async function resolveDocumentLayerPortal(args: {
  db: SupabaseClient;
  requestedPortalId: string | null;
  tenantId: string;
}): Promise<
  | { ok: true; portal: { id: string } | null }
  | { ok: false; response: NextResponse }
> {
  if (args.requestedPortalId) {
    const { data, error } = await args.db
      .from("engagements")
      .select("id")
      .eq("tenant_id", args.tenantId)
      .eq("id", args.requestedPortalId)
      .maybeSingle();
    if (error) {
      return {
        ok: false,
        response: NextResponse.json({ error: error.message || "Failed to load requested portal." }, { status: 500 }),
      };
    }
    const row = data as Record<string, unknown> | null;
    return { ok: true, portal: readString(row?.id) ? { id: readString(row?.id) as string } : null };
  }

  const { data, error } = await args.db
    .from("engagements")
    .select("id")
    .eq("tenant_id", args.tenantId)
    .order("updated_at", { ascending: false })
    .limit(2);
  if (error) {
    return {
      ok: false,
      response: NextResponse.json({ error: error.message || "Failed to load tenant portals." }, { status: 500 }),
    };
  }
  const rows = Array.isArray(data)
    ? data as Record<string, unknown>[]
    : data
      ? [data as Record<string, unknown>]
      : [];
  if (rows.length > 1) {
    return {
      ok: false,
      response: NextResponse.json({
        error: "portalId is required when a tenant has multiple portals.",
      }, { status: 409 }),
    };
  }
  const portalId = readString(rows[0]?.id);
  return { ok: true, portal: portalId ? { id: portalId } : null };
}

type NormalizedSurfaceBinding = {
  config: Record<string, unknown>;
  displayName: string;
  surfaceKey: string;
  surfaceKind: string;
};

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

function normalizeSurfaceBindings(value: unknown): NormalizedSurfaceBinding[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item, index) => {
    const record = readRecord(item);
    const surfaceKey = normalizeOutputKey(readString(record?.surfaceKey) ?? readString(record?.key) ?? `surface_${index + 1}`);
    const displayName = readString(record?.displayName) ?? labelFromOutputKey(surfaceKey);
    return [{
      config: readRecord(record?.config) ?? {},
      displayName,
      surfaceKey,
      surfaceKind: readString(record?.surfaceKind) ?? readString(record?.kind) ?? "internal_surface",
    }];
  });
}

function fieldsEqual(left: unknown, right: readonly Record<string, unknown>[]) {
  return JSON.stringify(Array.isArray(left) ? left : []) === JSON.stringify(right);
}

function toSchemaResponse(schema: Record<string, unknown>, surfaceBindings: readonly Record<string, unknown>[]) {
  return {
    extractionSchemaId: readString(schema.extraction_schema_id),
    fields: Array.isArray(schema.requested_fields) ? schema.requested_fields : [],
    schemaVersion: typeof schema.schema_version === "number" ? schema.schema_version : 1,
    status: readString(schema.status) ?? "active",
    surfaceBindings,
    updatedAt: readString(schema.updated_at),
  };
}

function toSurfaceBindingResponse(row: Record<string, unknown>) {
  return {
    displayName: readString(row.display_name) ?? "Surface",
    status: readString(row.status) ?? "active",
    surfaceBindingId: readString(row.surface_binding_id),
    surfaceKey: readString(row.surface_key),
    surfaceKind: readString(row.surface_kind),
  };
}

function buildExtractionSchemaId(args: { tenantId: string; portalId: string; managedObjectId: string }) {
  return `document_extraction_schema:${hashAcceleratorPrimitiveValue(args).slice(0, 32)}`;
}

function buildSurfaceBindingId(args: { tenantId: string; schemaId: string; surfaceKey: string }) {
  return `document_surface_binding:${hashAcceleratorPrimitiveValue(args).slice(0, 32)}`;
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
