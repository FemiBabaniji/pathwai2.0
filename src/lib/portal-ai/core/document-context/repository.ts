import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AcceleratorDocumentContentOrigin,
} from "@/lib/accelerator/document-metadata";
import type { FounderDocumentClassification } from "@/lib/accelerator/founder-document-classification";
import { vectorToSqlLiteral } from "./embedding";
import type {
  DocumentContextRow,
  PortalDocumentContextChunkVersionRow,
  PortalDocumentContextEmbeddedChunk,
  PortalDocumentSourceKind,
} from "./types";

export async function loadDocumentContextRow(args: {
  db: SupabaseClient;
  portalId: string;
  fileRef: string;
}) : Promise<DocumentContextRow | null> {
  const { data, error } = await args.db
    .from("accelerator_document_contexts")
    .select("*")
    .eq("portal_id", args.portalId)
    .eq("file_ref", args.fileRef)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load portal document context.");
  }

  return data as DocumentContextRow | null;
}

export async function loadDocumentContextRowsByContentHash(args: {
  db: SupabaseClient;
  portalId: string;
  contentHash: string;
  managedObjectId?: string | null;
  memberId?: string | null;
}) : Promise<DocumentContextRow[]> {
  let query = args.db
    .from("accelerator_document_contexts")
    .select("*")
    .eq("portal_id", args.portalId)
    .eq("content_hash", args.contentHash);

  if (args.managedObjectId !== undefined) {
    query = args.managedObjectId
      ? query.eq("managed_object_id", args.managedObjectId)
      : query.is("managed_object_id", null);
  }

  if (args.memberId !== undefined) {
    query = args.memberId
      ? query.eq("member_id", args.memberId)
      : query.is("member_id", null);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message || "Failed to load portal document contexts by content hash.");
  }

  return Array.isArray(data) ? data as DocumentContextRow[] : [];
}

export async function upsertDocumentContextRow(args: {
  db: SupabaseClient;
  row: Record<string, unknown>;
}) : Promise<DocumentContextRow> {
  const { data, error } = await args.db
    .from("accelerator_document_contexts")
    .upsert(args.row, {
      onConflict: "portal_id,file_ref",
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to upsert portal document context.");
  }

  return data as DocumentContextRow;
}

export async function loadDocumentChunkVersionRows(args: {
  db: SupabaseClient;
  contextId: string;
}) : Promise<PortalDocumentContextChunkVersionRow[]> {
  const { data, error } = await args.db
    .from("accelerator_document_context_chunks")
    .select("embedding_model, embedding_dim, chunk_target_words, chunk_overlap_words")
    .eq("context_id", args.contextId);

  if (error) {
    throw new Error(error.message || "Failed to load portal document chunk versions.");
  }

  return Array.isArray(data) ? data as PortalDocumentContextChunkVersionRow[] : [];
}

function normalizeChunkContentOrigin(contentOrigin: AcceleratorDocumentContentOrigin | null) {
  if (contentOrigin === "external") {
    return "external_url";
  }

  return contentOrigin;
}

export async function replaceDocumentChunks(args: {
  db: SupabaseClient;
  contextId: string;
  tenantId: string;
  portalId: string;
  documentAssetId?: string | null;
  managedObjectId?: string | null;
  memberId?: string | null;
  sourceEventId?: string | null;
  accessPolicySnapshot?: Record<string, unknown> | null;
  contentHash: string;
  embeddingModel: string;
  chunkTargetWords: number;
  chunkOverlapWords: number;
  documentClassification: FounderDocumentClassification | null;
  sourceKind: PortalDocumentSourceKind;
  contentOrigin: AcceleratorDocumentContentOrigin | null;
  uploadedAt: string | null;
  actorType: string | null;
  chunks: PortalDocumentContextEmbeddedChunk[];
}) {
  const deleteResult = await args.db
    .from("accelerator_document_context_chunks")
    .delete()
    .eq("context_id", args.contextId);

  if (deleteResult.error) {
    throw new Error(deleteResult.error.message || "Failed to clear portal document chunks.");
  }

  if (args.chunks.length === 0) {
    return;
  }

  const { error } = await args.db
    .from("accelerator_document_context_chunks")
    .insert(args.chunks.map((chunk) => ({
      context_id: args.contextId,
      tenant_id: args.tenantId,
      portal_id: args.portalId,
      document_asset_id: args.documentAssetId ?? null,
      managed_object_id: args.managedObjectId ?? null,
      member_id: args.memberId ?? null,
      source_event_id: args.sourceEventId ?? null,
      access_policy_snapshot: normalizeAccessPolicySnapshot(args.accessPolicySnapshot, args.managedObjectId, args.memberId),
      chunk_index: chunk.index,
      content: chunk.content,
      token_count: chunk.tokenCount,
      content_hash: args.contentHash,
      document_classification: args.documentClassification,
      source_kind: args.sourceKind,
      content_origin: normalizeChunkContentOrigin(args.contentOrigin),
      uploaded_at: args.uploadedAt,
      actor_type: args.actorType,
      embedding_model: args.embeddingModel,
      embedding_dim: chunk.embedding.length,
      chunk_target_words: args.chunkTargetWords,
      chunk_overlap_words: args.chunkOverlapWords,
      embedding: vectorToSqlLiteral(chunk.embedding),
    })));

  if (error) {
    throw new Error(error.message || "Failed to store portal document context chunks.");
  }
}

function normalizeAccessPolicySnapshot(
  value: Record<string, unknown> | null | undefined,
  managedObjectId: string | null | undefined,
  memberId: string | null | undefined,
) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value;
  }

  return {
    schema: "coarray.document_context.access_policy_snapshot",
    version: 1,
    scope: managedObjectId ? "managed_object" : memberId ? "member" : "portal",
    managedObjectId: managedObjectId ?? null,
    memberId: memberId ?? null,
  };
}
