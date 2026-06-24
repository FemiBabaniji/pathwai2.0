import {
  chunkPortalDocumentText,
  findReusablePortalDocumentContextByHash,
  isPortalDocumentContextBudgetExceededError,
  processPortalDocumentContext,
  resolveStoredPortalDocumentContextSource,
  searchPortalDocumentContextChunks,
  type PortalDocumentContextChunk,
  type PortalDocumentContextMatch,
} from "@/lib/portal-ai/core/document-context";

export type AcceleratorDocumentContextChunk = PortalDocumentContextChunk;
export type AcceleratorDocumentContextMatch = PortalDocumentContextMatch;

export const chunkAcceleratorDocumentText = chunkPortalDocumentText;
export const findReusableAcceleratorDocumentContext = findReusablePortalDocumentContextByHash;
export const isAcceleratorDocumentContextBudgetExceededError = isPortalDocumentContextBudgetExceededError;
export const resolveStoredAcceleratorDocumentContextSource = resolveStoredPortalDocumentContextSource;
export const searchAcceleratorDocumentContextChunks = searchPortalDocumentContextChunks;
export const processAcceleratorDocumentContext = processPortalDocumentContext;
