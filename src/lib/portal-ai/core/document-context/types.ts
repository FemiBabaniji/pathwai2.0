import type {
  AcceleratorDocumentContentOrigin,
  AcceleratorDocumentPortalGroup,
} from "@/lib/accelerator/document-metadata";
import type { FounderDocumentClassification } from "@/lib/accelerator/founder-document-classification";

export type PortalDocumentSourceKind = "pdf" | "html" | "text" | "unsupported";

export type DocumentContextRow = {
  id: string;
  tenant_id: string;
  portal_id: string;
  matter_id: string | null;
  person_id: string | null;
  source_document_id: string | null;
  document_asset_id: string | null;
  managed_object_id: string | null;
  member_id: string | null;
  source_event_id: string | null;
  temporal_workflow_id: string | null;
  temporal_workflow_run_id: string | null;
  parser_version: string | null;
  chunking_version: string | null;
  access_policy_snapshot: Record<string, unknown> | null;
  file_ref: string;
  label: string;
  content_type: string | null;
  document_classification: string | null;
  portal_group: string | null;
  content_origin: string | null;
  uploaded_at: string | null;
  actor_type: string | null;
  source_kind: string | null;
  extracted_title: string | null;
  extracted_text: string | null;
  content_hash: string | null;
  chunk_count: number | null;
  processing_status: string;
  processed_at: string | null;
  last_error: string | null;
};

export type PortalDocumentContextChunkVersionRow = {
  embedding_model: string | null;
  embedding_dim: number | null;
  chunk_target_words: number | null;
  chunk_overlap_words: number | null;
};

export type PortalDocumentContextChunk = {
  index: number;
  content: string;
  tokenCount: number;
};

export type PortalDocumentContextEmbeddedChunk = PortalDocumentContextChunk & {
  embedding: number[];
};

export type PortalDocumentContextMatch = {
  contextId: string;
  chunkId: string;
  matterId: string | null;
  personId: string | null;
  sourceDocumentId: string | null;
  documentAssetId: string | null;
  managedObjectId: string | null;
  memberId: string | null;
  sourceEventId: string | null;
  label: string;
  fileRef: string;
  sourceKind: PortalDocumentSourceKind;
  portalGroup: AcceleratorDocumentPortalGroup | null;
  documentClassification: FounderDocumentClassification | null;
  contentOrigin: AcceleratorDocumentContentOrigin | null;
  uploadedAt: string | null;
  actorType: string | null;
  chunkIndex: number;
  content: string;
  similarity: number;
};

export type PortalDocumentContextChunkingConfig = {
  targetWords: number;
  overlapWords: number;
};

export type PortalDocumentContextEmbeddingConfig = {
  model: string;
  dimension: number | null;
  chunking: PortalDocumentContextChunkingConfig;
};

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function readPositiveInteger(value: unknown) {
  return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : null;
}

export function readFiniteNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function readDocumentContextActorType(value: unknown) {
  return readString(value);
}

export function readPortalDocumentSourceKind(value: unknown): PortalDocumentSourceKind {
  return value === "pdf" || value === "html" || value === "text" || value === "unsupported"
    ? value
    : "unsupported";
}
