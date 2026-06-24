import {
  chunkPortalDocumentText,
  isPortalDocumentContextBudgetExceededError,
  processPortalDocumentContext,
  resolveStoredPortalDocumentContextSource,
  searchPortalDocumentContextChunks,
  type PortalDocumentContextChunk,
  type PortalDocumentContextMatch,
} from "@/lib/portal-ai/core/document-context";

export type ImmigrationDocumentContextChunk = PortalDocumentContextChunk;
export type ImmigrationDocumentContextMatch = PortalDocumentContextMatch;

export const chunkImmigrationDocumentText = chunkPortalDocumentText;
export const isImmigrationDocumentContextBudgetExceededError = isPortalDocumentContextBudgetExceededError;
export const resolveStoredImmigrationDocumentContextSource = resolveStoredPortalDocumentContextSource;
export const searchImmigrationDocumentContextChunks = searchPortalDocumentContextChunks;
export const processImmigrationDocumentContext = processPortalDocumentContext;
