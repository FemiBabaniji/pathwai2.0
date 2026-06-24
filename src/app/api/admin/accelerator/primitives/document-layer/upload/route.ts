import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import {
  requireAdminSolutionsRouteContext,
  resolvePlatformAdminWriteUserId,
  type AdminSolutionsRouteContext,
} from "@/lib/accelerator/solutions/admin-route-helpers";
import { readPortalDocumentContextEmbeddingConfig } from "@/lib/portal-ai/core/document-context";
import { uploadEngagementFile, getEngagementFileUrl } from "@/lib/engagement/storage";
import { startAcceleratorDocumentUploadTemporalWorkflow } from "@/lib/public-runtime/accelerator/documents/upload-temporal";

export const runtime = "nodejs";

type ManagedObjectRow = {
  managed_object_id: string;
  tenant_id: string | null;
  tenant_uuid: string;
  member_id: string | null;
  object_class: string | null;
  canonical_fields_json: Record<string, unknown> | null;
  derived_fields_json: Record<string, unknown> | null;
};

type PortalRow = {
  id: string;
  name: string;
  slug: string | null;
};

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const tenantSlug = readString(formData.get("tenantSlug"));
  const recordId = readString(formData.get("recordId"));
  const requestedPortalId = readString(formData.get("portalId"));
  const file = formData.get("file");

  const routeContext = await requireAdminSolutionsRouteContext({ request, tenantSlug });
  if (!routeContext.success) return routeContext.response;
  if (!recordId) {
    return NextResponse.json({ error: "recordId is required." }, { status: 400 });
  }
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "file is required." }, { status: 400 });
  }

  const { context } = routeContext;
  const managedObject = await loadManagedObject({
    db: context.db,
    recordId,
    tenantId: context.tenant.id,
    tenantSlug: context.tenant.slug,
  });
  if (!managedObject) {
    return NextResponse.json({ error: "Managed object not found for this tenant." }, { status: 404 });
  }

  const portalResult = await resolveDocumentLayerPortal({
    db: context.db,
    requestedPortalId,
    tenantId: context.tenant.id,
  });
  if (!portalResult.ok) return portalResult.response;
  const portal = portalResult.portal;
  if (!portal) {
    return NextResponse.json({ error: "Tenant has no portal to anchor document ingestion." }, { status: 409 });
  }

  const uploadedAt = new Date().toISOString();
  const actorId = resolvePlatformAdminWriteUserId(context);
  const contentHash = await hashFileContent(file);
  const existingAsset = await findExistingDocumentAsset({
    contentHash,
    db: context.db,
    managedObjectId: managedObject.managed_object_id,
    memberId: managedObject.member_id,
    tenantId: context.tenant.id,
  });
  if (existingAsset) {
    return NextResponse.json({
      document: toDocumentLayerUploadResponse(existingAsset, {
        fallbackContentHash: contentHash,
        fallbackDocumentAssetId: readString(existingAsset.document_asset_id) ?? "",
        fallbackFileRef: buildDocumentFileRef({
          documentAssetId: readString(existingAsset.document_asset_id) ?? "",
          recordId: managedObject.managed_object_id,
          tenantSlug: context.tenant.slug,
        }),
        fallbackStoragePath: readString(existingAsset.storage_path) ?? "",
        file,
        temporal: null,
      }),
      duplicate: true,
    });
  }
  const storagePath = buildDocumentLayerStoragePath({
    fileName: file.name,
    managedObjectId: managedObject.managed_object_id,
    portalId: portal.id,
    uploadedAt,
  });
  const upload = await uploadEngagementFile(context.db, file, portal.id, "document-layer", {
    storagePath,
    upsert: false,
  });
  const processingFileRef = await getEngagementFileUrl(context.db, upload.storagePath);
  const documentAssetId = buildDocumentAssetId({
    tenantId: context.tenant.id,
    managedObjectId: managedObject.managed_object_id,
    memberId: managedObject.member_id,
    contentHash,
  });
  const stableFileRef = buildDocumentFileRef({
    documentAssetId,
    recordId: managedObject.managed_object_id,
    tenantSlug: context.tenant.slug,
  });
  const embeddingConfig = readPortalDocumentContextEmbeddingConfig();
  const accessPolicySnapshot = buildAccessPolicySnapshot({
    managedObjectId: managedObject.managed_object_id,
    memberId: managedObject.member_id,
  });

  await upsertDocumentAsset({
    actorId,
    accessPolicySnapshot,
    contentHash,
    context,
    documentAssetId,
    embeddingConfig,
    file,
    fileRef: stableFileRef,
    managedObject,
    portal,
    processingFileRef,
    storagePath: upload.storagePath,
    uploadedAt,
  });

  try {
    const temporal = await startAcceleratorDocumentUploadTemporalWorkflow({
      actorId: actorId ?? "platform-admin",
      contentHash,
      db: context.db,
      documentAssetId,
      fileRef: stableFileRef,
      managedObjectId: managedObject.managed_object_id,
      memberId: managedObject.member_id,
      mode: "required",
      processingFileRef,
      sourceConnectorId: "superadmin_document_layer",
      resource: {
        href: stableFileRef,
        kind: "resource",
        label: file.name,
        portalGroup: "reference",
      },
      tenantId: context.tenant.id,
      portalId: portal.id,
      updatedAt: uploadedAt,
      upload: {
        fileName: file.name,
        mimeType: file.type || null,
        storagePath: upload.storagePath,
      },
      waitForResult: false,
    });
    const asset = await updateDocumentAssetTemporalResult({
      db: context.db,
      documentAssetId,
      temporal,
    });

    return NextResponse.json({
      document: toDocumentLayerUploadResponse(asset, {
        fallbackContentHash: contentHash,
        fallbackDocumentAssetId: documentAssetId,
        fallbackFileRef: stableFileRef,
        fallbackStoragePath: upload.storagePath,
        file,
        temporal,
      }),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Document ingestion failed.";
    await context.db
      .from("accelerator_document_assets")
      .update({
        processing_status: "error",
        last_error: message,
        updated_at: new Date().toISOString(),
      })
      .eq("document_asset_id", documentAssetId);
    return NextResponse.json({ error: message, documentAssetId }, { status: 503 });
  }
}

async function loadManagedObject(args: {
  db: SupabaseClient;
  recordId: string;
  tenantId: string;
  tenantSlug: string | null;
}) {
  const { data, error } = await args.db
    .from("accelerator_managed_objects")
    .select("managed_object_id, tenant_id, tenant_uuid, member_id, object_class, canonical_fields_json, derived_fields_json")
    .eq("managed_object_id", args.recordId)
    .maybeSingle();
  if (error) {
    throw new Error(error.message || "Failed to load managed object.");
  }
  const row = data as ManagedObjectRow | null;
  if (!row) return null;
  const tenantIds = new Set([args.tenantId, args.tenantSlug].filter((value): value is string => Boolean(value)));
  if (row.tenant_uuid === args.tenantId || (row.tenant_id && tenantIds.has(row.tenant_id))) {
    return row;
  }
  return null;
}

async function resolveDocumentLayerPortal(args: {
  db: SupabaseClient;
  requestedPortalId: string | null;
  tenantId: string;
}): Promise<
  | { ok: true; portal: PortalRow | null }
  | { ok: false; response: NextResponse }
> {
  if (args.requestedPortalId) {
    const { data, error } = await args.db
      .from("engagements")
      .select("id, name, slug")
      .eq("tenant_id", args.tenantId)
      .eq("id", args.requestedPortalId)
      .maybeSingle();
    if (error) {
      return {
        ok: false,
        response: NextResponse.json({ error: error.message || "Failed to load requested portal." }, { status: 500 }),
      };
    }
    return { ok: true, portal: data as PortalRow | null };
  }

  const { data, error } = await args.db
    .from("engagements")
    .select("id, name, slug")
    .eq("tenant_id", args.tenantId)
    .order("updated_at", { ascending: false })
    .limit(2);
  if (error) {
    return {
      ok: false,
      response: NextResponse.json({ error: error.message || "Failed to load tenant portals." }, { status: 500 }),
    };
  }
  const portals = Array.isArray(data)
    ? data as PortalRow[]
    : data
      ? [data as PortalRow]
      : [];
  if (portals.length > 1) {
    return {
      ok: false,
      response: NextResponse.json({
        error: "portalId is required when a tenant has multiple portals.",
      }, { status: 409 }),
    };
  }
  return { ok: true, portal: portals[0] ?? null };
}

async function upsertDocumentAsset(args: {
  actorId: string | null;
  accessPolicySnapshot: Record<string, unknown>;
  contentHash: string;
  context: AdminSolutionsRouteContext;
  documentAssetId: string;
  embeddingConfig: ReturnType<typeof readPortalDocumentContextEmbeddingConfig>;
  file: File;
  fileRef: string;
  managedObject: ManagedObjectRow;
  portal: PortalRow;
  processingFileRef: string;
  storagePath: string;
  uploadedAt: string;
}) {
  const { error } = await args.context.db
    .from("accelerator_document_assets")
    .upsert({
      document_asset_id: args.documentAssetId,
      tenant_id: args.context.tenant.id,
      portal_id: args.portal.id,
      managed_object_id: args.managedObject.managed_object_id,
      member_id: args.managedObject.member_id,
      storage_path: args.storagePath,
      file_ref: args.fileRef,
      processing_file_ref: null,
      file_name: args.file.name,
      content_type: args.file.type || null,
      file_size: args.file.size,
      content_hash: args.contentHash,
      processing_status: "queued",
      embedding_model: args.embeddingConfig.model,
      embedding_dim: args.embeddingConfig.dimension,
      access_policy_snapshot: args.accessPolicySnapshot,
      uploaded_by_actor_id: args.actorId,
      uploaded_by_actor_type: "platform_admin",
      uploaded_at: args.uploadedAt,
      updated_at: args.uploadedAt,
      last_error: null,
    }, {
      onConflict: "document_asset_id",
    });
  if (error) {
    throw new Error(error.message || "Failed to persist document asset.");
  }
}

async function updateDocumentAssetTemporalResult(args: {
  db: SupabaseClient;
  documentAssetId: string;
  temporal: Awaited<ReturnType<typeof startAcceleratorDocumentUploadTemporalWorkflow>>;
}) {
  const sourceEventId = args.temporal?.plan.input.sourceEventId ?? null;
  const { data, error } = await args.db
    .from("accelerator_document_assets")
    .update({
      source_event_id: sourceEventId,
      temporal_workflow_id: args.temporal?.workflowId ?? null,
      temporal_workflow_run_id: args.temporal?.runId ?? null,
      processing_status: args.temporal ? "processing" : "queued",
      updated_at: new Date().toISOString(),
    })
    .eq("document_asset_id", args.documentAssetId)
    .select("*")
    .single();
  if (error || !data) {
    throw new Error(error?.message || "Failed to reload document asset.");
  }
  return data as Record<string, unknown>;
}

function toDocumentLayerUploadResponse(asset: Record<string, unknown>, fallback: {
  fallbackContentHash: string;
  fallbackDocumentAssetId: string;
  fallbackFileRef: string;
  fallbackStoragePath: string;
  file: File;
  temporal: Awaited<ReturnType<typeof startAcceleratorDocumentUploadTemporalWorkflow>> | null;
}) {
  return {
    contentHash: readString(asset.content_hash) ?? fallback.fallbackContentHash,
    contextId: readString(asset.context_id),
    documentAssetId: readString(asset.document_asset_id) ?? fallback.fallbackDocumentAssetId,
    fileName: readString(asset.file_name) ?? fallback.file.name,
    fileRef: fallback.fallbackFileRef,
    mimeType: readString(asset.content_type) ?? fallback.file.type ?? null,
    processingFileRef: fallback.fallbackFileRef,
    size: typeof asset.file_size === "number" ? asset.file_size : fallback.file.size,
    status: readString(asset.processing_status) ?? "queued",
    storagePath: readString(asset.storage_path) ?? fallback.fallbackStoragePath,
    chunkCount: typeof asset.chunk_count === "number" ? asset.chunk_count : 0,
    sourceEventId: readString(asset.source_event_id) ?? fallback.temporal?.plan.input.sourceEventId ?? null,
    temporalWorkflowId: readString(asset.temporal_workflow_id) ?? fallback.temporal?.workflowId ?? null,
    temporalWorkflowRunId: readString(asset.temporal_workflow_run_id) ?? fallback.temporal?.runId ?? null,
  };
}

async function findExistingDocumentAsset(args: {
  contentHash: string;
  db: SupabaseClient;
  managedObjectId: string;
  memberId: string | null;
  tenantId: string;
}) {
  let query = args.db
    .from("accelerator_document_assets")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .eq("managed_object_id", args.managedObjectId)
    .eq("content_hash", args.contentHash);
  query = args.memberId ? query.eq("member_id", args.memberId) : query.is("member_id", null);
  const { data, error } = await query
    .order("uploaded_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) {
    throw new Error(error.message || "Failed to inspect duplicate document asset.");
  }
  return data as Record<string, unknown> | null;
}

function buildDocumentFileRef(args: {
  documentAssetId: string;
  recordId: string;
  tenantSlug: string | null;
}) {
  const params = new URLSearchParams();
  if (args.tenantSlug) params.set("tenantSlug", args.tenantSlug);
  params.set("recordId", args.recordId);
  return `/api/admin/accelerator/primitives/document-layer/documents/${encodeURIComponent(args.documentAssetId)}/file${params.size > 0 ? `?${params.toString()}` : ""}`;
}

function buildDocumentLayerStoragePath(args: {
  fileName: string;
  managedObjectId: string;
  portalId: string;
  uploadedAt: string;
}) {
  const sanitizedFileName = args.fileName.replace(/[^a-zA-Z0-9.-]/g, "_");
  const timestamp = Date.parse(args.uploadedAt);
  return `engagements/${args.portalId}/document-layer/${args.managedObjectId}/${Number.isFinite(timestamp) ? timestamp : Date.now()}-${sanitizedFileName}`;
}

function buildDocumentAssetId(args: {
  tenantId: string;
  managedObjectId: string;
  memberId: string | null;
  contentHash: string;
}) {
  return `document_asset:${hashAcceleratorPrimitiveValue(args).slice(0, 32)}`;
}

async function hashFileContent(file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());
  return `sha256:${createHash("sha256").update(buffer).digest("hex")}`;
}

function buildAccessPolicySnapshot(args: {
  managedObjectId: string;
  memberId: string | null;
}) {
  return {
    schema: "coarray.document_context.access_policy_snapshot",
    version: 1,
    scope: "managed_object",
    managedObjectId: args.managedObjectId,
    memberId: args.memberId,
  };
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}
