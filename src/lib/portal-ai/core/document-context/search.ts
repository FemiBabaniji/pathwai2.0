import type { SupabaseClient } from "@supabase/supabase-js";
import type { FounderDocumentClassification } from "@/lib/accelerator/founder-document-classification";
import { generateTextEmbedding } from "@/lib/ai/embeddings";
import type { ResolvedContextSource } from "@/lib/accelerator/portfolio/resolve-context-source";
import {
  createProductionSupabasePrimitiveRunStore,
  resolveProductionAcceleratorPrimitiveRecordingMode,
  runAcceleratorPrimitive,
  type AcceleratorPrimitiveActor,
  type AcceleratorPrimitiveRunStore,
} from "@/lib/accelerator/primitives";
import { readPortalDocumentContextEmbeddingConfig } from "./config";
import { vectorToSqlLiteral } from "./embedding";
import { loadDocumentContextRow } from "./repository";
import {
  readDocumentContextActorType,
  readPortalDocumentSourceKind,
  readString,
  type PortalDocumentContextMatch,
} from "./types";

export async function resolveStoredPortalDocumentContextSource(args: {
  db: SupabaseClient;
  portalId: string;
  fileRef: string;
}) : Promise<ResolvedContextSource | null> {
  const row = await loadDocumentContextRow(args);
  if (!row || row.processing_status !== "ready" || !row.extracted_text) {
    return null;
  }

  const sourceKind = row.source_kind === "pdf" || row.source_kind === "html" || row.source_kind === "text"
    ? row.source_kind
    : "unsupported";

  return {
    fileRef: row.file_ref,
    kind: sourceKind,
    contentType: row.content_type,
    title: row.extracted_title,
    extractedText: row.extracted_text,
  };
}

export async function searchPortalDocumentContextChunks(args: {
  db: SupabaseClient;
  tenantId?: string | null;
  portalId: string;
  query: string;
  queryEmbedding?: readonly number[] | null;
  matchCount?: number;
  matterId?: string | null;
  personId?: string | null;
  includeMatterWide?: boolean | null;
  managedObjectId?: string | null;
  memberId?: string | null;
  includePortalWide?: boolean | null;
  actorId?: string | null;
  actorClass?: AcceleratorPrimitiveActor["actorClass"];
  requestedSurface?: "portal" | "operator" | "mcp" | "ai" | "vector" | "worker";
  sourceEventId?: string | null;
  store?: AcceleratorPrimitiveRunStore | null;
}) : Promise<PortalDocumentContextMatch[]> {
  const hasMemberScope = Boolean(args.managedObjectId || args.memberId);
  const includePortalWide = args.includePortalWide === true && !hasMemberScope;
  if (!hasMemberScope && !includePortalWide) {
    return [];
  }

  if (args.tenantId) {
    return runAcceleratorPrimitive({
      primitiveId: "accelerator.query.document_context_search",
      actor: {
        actorId: args.actorId ?? null,
        actorClass: args.actorClass ?? "worker",
        tenantId: args.tenantId,
        portalId: args.portalId,
      },
      scope: {
        tenantId: args.tenantId,
        portalId: args.portalId,
        requestedSurface: args.requestedSurface ?? "worker",
        sourceEventId: args.sourceEventId ?? `document-context-search:${args.portalId}:${args.query}`,
      },
      input: {
        portalId: args.portalId,
        query: args.query,
        matchCount: args.matchCount ?? 5,
        matterId: args.matterId ?? null,
        personId: args.personId ?? null,
        includeMatterWide: hasMemberScope
          ? false
          : args.includeMatterWide ?? true,
        managedObjectId: args.managedObjectId ?? null,
        memberId: args.memberId ?? null,
        includePortalWide,
      },
      store: args.store ?? createProductionSupabasePrimitiveRunStore(args.db),
      recordingMode: resolveProductionAcceleratorPrimitiveRecordingMode(),
      handler: () => searchPortalDocumentContextChunksImpl(args),
    });
  }

  return searchPortalDocumentContextChunksImpl(args);
}

async function searchPortalDocumentContextChunksImpl(args: {
  db: SupabaseClient;
  portalId: string;
  query: string;
  queryEmbedding?: readonly number[] | null;
  matchCount?: number;
  matterId?: string | null;
  personId?: string | null;
  includeMatterWide?: boolean | null;
  managedObjectId?: string | null;
  memberId?: string | null;
  includePortalWide?: boolean | null;
}) : Promise<PortalDocumentContextMatch[]> {
  const query = args.query.trim();
  if (query.length === 0) {
    return [];
  }
  const hasMemberScope = Boolean(args.managedObjectId || args.memberId);
  const includePortalWide = args.includePortalWide === true && !hasMemberScope;
  if (!hasMemberScope && !includePortalWide) {
    return [];
  }

  const embeddingConfig = readPortalDocumentContextEmbeddingConfig();
  const queryEmbedding = args.queryEmbedding && args.queryEmbedding.length > 0
    ? [...args.queryEmbedding]
    : await generateTextEmbedding({
        input: query,
        model: embeddingConfig.model,
      });
  const { data, error } = await args.db.rpc("accelerator_match_document_context_chunks", {
    p_portal_id: args.portalId,
    p_query_embedding: vectorToSqlLiteral(queryEmbedding),
    p_match_count: args.matchCount ?? 5,
    p_matter_id: args.matterId ?? null,
    p_person_id: args.personId ?? null,
    p_include_matter_wide: hasMemberScope
      ? false
      : args.includeMatterWide ?? true,
    p_managed_object_id: args.managedObjectId ?? null,
    p_member_id: args.memberId ?? null,
    p_include_portal_wide: includePortalWide,
    p_embedding_model: embeddingConfig.model,
    p_embedding_dim: queryEmbedding.length,
    p_chunk_target_words: embeddingConfig.chunking.targetWords,
    p_chunk_overlap_words: embeddingConfig.chunking.overlapWords,
  });

  if (error) {
    throw new Error(error.message || "Failed to search portal document context chunks.");
  }

  if (!Array.isArray(data)) {
    return [];
  }

  return data.flatMap((row) => mapDocumentContextMatch(row));
}

function mapDocumentContextMatch(row: unknown): PortalDocumentContextMatch[] {
  const record = row && typeof row === "object" && !Array.isArray(row)
    ? row as Record<string, unknown>
    : null;
  if (!record) return [];

  const contextId = typeof record.context_id === "string" ? record.context_id : null;
  const chunkId = typeof record.chunk_id === "string" ? record.chunk_id : null;
  const label = typeof record.label === "string" ? record.label : null;
  const fileRef = typeof record.file_ref === "string" ? record.file_ref : null;
  const content = typeof record.content === "string" ? record.content : null;

  if (!contextId || !chunkId || !label || !fileRef || !content) {
    return [];
  }

  return [{
    contextId,
    chunkId,
    matterId: typeof record.matter_id === "string" ? record.matter_id : null,
    personId: typeof record.person_id === "string" ? record.person_id : null,
    sourceDocumentId: typeof record.source_document_id === "string" ? record.source_document_id : null,
    documentAssetId: typeof record.document_asset_id === "string" ? record.document_asset_id : null,
    managedObjectId: typeof record.managed_object_id === "string" ? record.managed_object_id : null,
    memberId: typeof record.member_id === "string" ? record.member_id : null,
    sourceEventId: typeof record.source_event_id === "string" ? record.source_event_id : null,
    label,
    fileRef,
    sourceKind: readPortalDocumentSourceKind(record.source_kind),
    portalGroup: record.portal_group === "pitch_investor" || record.portal_group === "pilot_results" || record.portal_group === "reference"
      ? record.portal_group
      : null,
    documentClassification: typeof record.document_classification === "string"
      ? record.document_classification as FounderDocumentClassification
      : null,
    contentOrigin: record.content_origin === "upload"
      ? "upload"
      : record.content_origin === "external" || record.content_origin === "external_url"
        ? "external"
        : null,
    uploadedAt: readString(record.uploaded_at),
    actorType: readDocumentContextActorType(record.actor_type),
    chunkIndex: typeof record.chunk_index === "number" && Number.isFinite(record.chunk_index)
      ? record.chunk_index
      : 0,
    content,
    similarity: typeof record.similarity === "number" && Number.isFinite(record.similarity)
      ? record.similarity
      : 0,
  }];
}
