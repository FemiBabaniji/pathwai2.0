import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AcceleratorDocumentContentOrigin,
  AcceleratorDocumentPortalGroup,
} from "@/lib/accelerator/document-metadata";
import type { FounderDocumentClassification } from "@/lib/accelerator/founder-document-classification";
import type { ResolvedContextSource } from "@/lib/accelerator/portfolio/resolve-context-source";
import type { PortalDocumentSourceKind } from "./types";

export type ProcessPortalDocumentContextArgs = {
  db: SupabaseClient;
  tenantId: string;
  portalId: string;
  matterId?: string | null;
  personId?: string | null;
  sourceDocumentId?: string | null;
  documentAssetId?: string | null;
  managedObjectId?: string | null;
  memberId?: string | null;
  sourceEventId?: string | null;
  temporalWorkflowId?: string | null;
  temporalWorkflowRunId?: string | null;
  accessPolicySnapshot?: Record<string, unknown> | null;
  fileRef: string;
  label: string;
  contentType?: string | null;
  contentHash?: string | null;
  documentClassification?: FounderDocumentClassification | null;
  portalGroup?: AcceleratorDocumentPortalGroup | null;
  contentOrigin?: AcceleratorDocumentContentOrigin | null;
  uploadedAt?: string | null;
  actorType?: string | null;
  resolvedSource?: ResolvedContextSource | null;
  maxDurationMs?: number | null;
};

export type ProcessPortalDocumentContextResult = {
  contextId: string;
  status: "ready" | "unsupported";
  chunkCount: number;
  contentHash: string | null;
  sourceKind: PortalDocumentSourceKind;
};

export type DocumentContextWorkflowRecorder = {
  record<T>(args: {
    primitiveId: string;
    blockType: string;
    input: unknown;
    parentBlockRunIds?: readonly string[];
    parentPocketRef?: string | null;
  }, operation: () => Promise<T>): Promise<T>;
};
