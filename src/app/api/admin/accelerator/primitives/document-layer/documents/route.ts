import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  readString,
  requireAdminSolutionsRouteContext,
} from "@/lib/accelerator/solutions/admin-route-helpers";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const tenantSlug = readString(request.nextUrl.searchParams.get("tenantSlug"));
  const documentAssetId = readString(request.nextUrl.searchParams.get("documentAssetId"));
  const recordId = readString(request.nextUrl.searchParams.get("recordId"));
  const includeChunks = request.nextUrl.searchParams.get("includeChunks") === "1";

  const routeContext = await requireAdminSolutionsRouteContext({ request, tenantSlug });
  if (!routeContext.success) return routeContext.response;
  if (!documentAssetId && !recordId) {
    return NextResponse.json({ error: "documentAssetId or recordId is required." }, { status: 400 });
  }
  if (documentAssetId && !recordId) {
    return NextResponse.json({ error: "recordId is required when loading a document asset." }, { status: 400 });
  }

  let query = routeContext.context.db
    .from("accelerator_document_assets")
    .select("document_asset_id, tenant_id, portal_id, managed_object_id, member_id, file_ref, file_name, content_type, file_size, content_hash, source_event_id, temporal_workflow_id, temporal_workflow_run_id, context_id, chunk_count, processing_status, last_error, uploaded_at, processed_at, updated_at")
    .eq("tenant_id", routeContext.context.tenant.id)
    .order("uploaded_at", { ascending: false })
    .limit(documentAssetId ? 1 : 100);

  query = documentAssetId
    ? query.eq("document_asset_id", documentAssetId).eq("managed_object_id", recordId)
    : query.eq("managed_object_id", recordId);

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message || "Failed to load document assets." }, { status: 500 });
  }

  const assets = Array.isArray(data)
    ? data.flatMap((row) => mapDocumentAsset(row, routeContext.context.tenant.slug))
    : [];
  const chunks = includeChunks
    ? await loadAssetChunks({
        assetIds: assets.map((asset) => asset.documentAssetId),
        db: routeContext.context.db,
        memberId: assets[0]?.memberId ?? null,
        recordId,
        tenantId: routeContext.context.tenant.id,
      })
    : {};

  const documents = assets.map((asset) => ({
    ...asset,
    chunks: chunks[asset.documentAssetId] ?? [],
  }));

  if (documentAssetId) {
    const document = documents[0] ?? null;
    if (!document) {
      return NextResponse.json({ error: "Document asset not found for this tenant." }, { status: 404 });
    }
    return NextResponse.json({ document });
  }

  return NextResponse.json({ documents });
}

async function loadAssetChunks(args: {
  assetIds: readonly string[];
  db: SupabaseClient;
  memberId: string | null;
  recordId: string | null;
  tenantId: string;
}) {
  if (args.assetIds.length === 0) return {};
  let query = args.db
    .from("accelerator_document_context_chunks")
    .select("id, context_id, document_asset_id, managed_object_id, member_id, source_event_id, chunk_index, content, token_count, content_hash, embedding_model, embedding_dim, chunk_target_words, chunk_overlap_words, created_at")
    .eq("tenant_id", args.tenantId)
    .in("document_asset_id", args.assetIds);
  if (args.recordId) query = query.eq("managed_object_id", args.recordId);
  query = args.memberId ? query.eq("member_id", args.memberId) : query.is("member_id", null);
  const { data, error } = await query.order("chunk_index", { ascending: true });
  if (error || !Array.isArray(data)) return {};

  const chunksByAsset: Record<string, Array<Record<string, unknown>>> = {};
  for (const row of data) {
    const chunk = mapDocumentChunk(row);
    if (!chunk) continue;
    chunksByAsset[chunk.documentAssetId] = [...(chunksByAsset[chunk.documentAssetId] ?? []), chunk];
  }
  return chunksByAsset;
}

function mapDocumentAsset(value: unknown, tenantSlug: string | null) {
  const row = readRecord(value);
  const documentAssetId = readString(row?.document_asset_id);
  if (!row || !documentAssetId) return [];
  const fileRef = normalizeDocumentFileRef(readString(row.file_ref), {
    documentAssetId,
    recordId: readString(row.managed_object_id),
    tenantSlug,
  });
  return [{
    chunkCount: readNumber(row.chunk_count),
    contentHash: readString(row.content_hash),
    contextId: readString(row.context_id),
    documentAssetId,
    fileName: readString(row.file_name) ?? "Untitled document",
    fileRef,
    lastError: readString(row.last_error),
    managedObjectId: readString(row.managed_object_id),
    memberId: readString(row.member_id),
    mimeType: readString(row.content_type),
    processingFileRef: fileRef,
    processedAt: readString(row.processed_at),
    size: readNumber(row.file_size),
    sourceEventId: readString(row.source_event_id),
    status: readString(row.processing_status) ?? "uploaded",
    temporalWorkflowId: readString(row.temporal_workflow_id),
    temporalWorkflowRunId: readString(row.temporal_workflow_run_id),
    updatedAt: readString(row.updated_at),
    uploadedAt: readString(row.uploaded_at),
  }];
}

function mapDocumentChunk(value: unknown) {
  const row = readRecord(value);
  const chunkId = readString(row?.id);
  const documentAssetId = readString(row?.document_asset_id);
  if (!row || !chunkId || !documentAssetId) return null;
  const content = readString(row.content) ?? "";
  return {
    chunkId,
    chunkIndex: readNumber(row.chunk_index) ?? 0,
    chunkOverlapWords: readNumber(row.chunk_overlap_words),
    chunkTargetWords: readNumber(row.chunk_target_words),
    content,
    contentHash: readString(row.content_hash),
    contentPreview: content.length > 320 ? `${content.slice(0, 320)}...` : content,
    contextId: readString(row.context_id),
    createdAt: readString(row.created_at),
    documentAssetId,
    embeddingDim: readNumber(row.embedding_dim),
    embeddingModel: readString(row.embedding_model),
    managedObjectId: readString(row.managed_object_id),
    memberId: readString(row.member_id),
    sourceEventId: readString(row.source_event_id),
    tokenCount: readNumber(row.token_count),
  };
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

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}
