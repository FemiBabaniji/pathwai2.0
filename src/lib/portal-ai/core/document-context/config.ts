import {
  resolveOpenAiEmbeddingDimension,
  resolveOpenAiEmbeddingModel,
} from "@/lib/ai/embeddings";
import {
  readPositiveInteger,
  readString,
  type PortalDocumentContextChunkVersionRow,
  type PortalDocumentContextChunkingConfig,
  type PortalDocumentContextEmbeddingConfig,
} from "./types";

export const DEFAULT_PORTAL_DOCUMENT_CONTEXT_CHUNK_TARGET_WORDS = 220;
export const DEFAULT_PORTAL_DOCUMENT_CONTEXT_CHUNK_OVERLAP_WORDS = 40;

export function readPortalDocumentContextChunkingConfig(): PortalDocumentContextChunkingConfig {
  return {
    targetWords: DEFAULT_PORTAL_DOCUMENT_CONTEXT_CHUNK_TARGET_WORDS,
    overlapWords: DEFAULT_PORTAL_DOCUMENT_CONTEXT_CHUNK_OVERLAP_WORDS,
  };
}

export function readPortalDocumentContextEmbeddingConfig(model?: string | null): PortalDocumentContextEmbeddingConfig {
  const resolvedModel = resolveOpenAiEmbeddingModel(model);
  return {
    model: resolvedModel,
    dimension: resolveOpenAiEmbeddingDimension(resolvedModel),
    chunking: readPortalDocumentContextChunkingConfig(),
  };
}

export function isPortalDocumentContextChunkVersionCurrent(args: {
  rows: PortalDocumentContextChunkVersionRow[];
  chunkCount: number | null | undefined;
  current: PortalDocumentContextEmbeddingConfig;
}) {
  const expectedChunkCount = readPositiveInteger(args.chunkCount);
  if (!expectedChunkCount || args.rows.length !== expectedChunkCount) {
    return false;
  }

  return args.rows.every((row) => (
    readString(row.embedding_model) === args.current.model
    && (args.current.dimension == null || row.embedding_dim === args.current.dimension)
    && row.chunk_target_words === args.current.chunking.targetWords
    && row.chunk_overlap_words === args.current.chunking.overlapWords
  ));
}

