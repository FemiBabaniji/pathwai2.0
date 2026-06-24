export {
  PortalDocumentContextBudgetExceededError,
  assertWithinBudget,
  isPortalDocumentContextBudgetExceededError,
  resolveBudgetDeadline,
  withBudget,
} from "./document-context/budget";
export {
  chunkPortalDocumentText,
  normalizeExtractedText,
} from "./document-context/chunking";
export {
  DEFAULT_PORTAL_DOCUMENT_CONTEXT_CHUNK_OVERLAP_WORDS,
  DEFAULT_PORTAL_DOCUMENT_CONTEXT_CHUNK_TARGET_WORDS,
  isPortalDocumentContextChunkVersionCurrent,
  readPortalDocumentContextChunkingConfig,
  readPortalDocumentContextEmbeddingConfig,
} from "./document-context/config";
export {
  hashPortalDocumentContextContent,
  vectorToSqlLiteral,
} from "./document-context/embedding";
export {
  loadDocumentChunkVersionRows,
  loadDocumentContextRow,
  loadDocumentContextRowsByContentHash,
  replaceDocumentChunks,
  upsertDocumentContextRow,
} from "./document-context/repository";
export { findReusablePortalDocumentContextByHash } from "./document-context/reuse";
export {
  resolveStoredPortalDocumentContextSource,
  searchPortalDocumentContextChunks,
} from "./document-context/search";
export {
  processPortalDocumentContext,
  type ProcessPortalDocumentContextArgs,
  type ProcessPortalDocumentContextResult,
} from "./document-context/workflow";
export type {
  DocumentContextRow,
  PortalDocumentContextChunk,
  PortalDocumentContextChunkVersionRow,
  PortalDocumentContextEmbeddedChunk,
  PortalDocumentContextEmbeddingConfig,
  PortalDocumentContextMatch,
  PortalDocumentContextChunkingConfig,
  PortalDocumentSourceKind,
} from "./document-context/types";

