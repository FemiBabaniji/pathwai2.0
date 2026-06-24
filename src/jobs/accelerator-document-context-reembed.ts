import { processAcceleratorDocumentContext } from "@/lib/accelerator/document-context";
import {
  readAcceleratorDocumentContentOrigin,
  readAcceleratorDocumentPortalGroup,
} from "@/lib/accelerator/document-metadata";
import { readFounderDocumentClassification } from "@/lib/accelerator/founder-document-classification";
import {
  isPortalDocumentContextChunkVersionCurrent,
  readPortalDocumentContextEmbeddingConfig,
  type PortalDocumentContextChunkVersionRow,
} from "@/lib/portal-ai/core/document-context";
import type { QueueJobDefinition } from "@/lib/queue/types";
import { persistDocumentProcessingState } from "./accelerator-document-context-process";

type ReembedDocumentContextRow = {
  id: string;
  tenant_id: string | null;
  portal_id: string | null;
  file_ref: string | null;
  label: string | null;
  content_type: string | null;
  document_classification: string | null;
  portal_group: string | null;
  content_origin: string | null;
  uploaded_at: string | null;
  actor_type: string | null;
  chunk_count: number | null;
};

const DEFAULT_DOCUMENT_CONTEXT_REEMBED_BATCH_SIZE = 25;
const MAX_DOCUMENT_CONTEXT_REEMBED_BATCH_SIZE = 100;

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readPositiveInteger(value: unknown) {
  return typeof value === "number" && Number.isInteger(value) && value > 0 ? value : null;
}

function normalizeBatchSize(value: unknown) {
  const requested = readPositiveInteger(value) ?? DEFAULT_DOCUMENT_CONTEXT_REEMBED_BATCH_SIZE;
  return Math.min(MAX_DOCUMENT_CONTEXT_REEMBED_BATCH_SIZE, requested);
}

async function loadChunkVersionRows(args: {
  db: Parameters<QueueJobDefinition<"accelerator.document-context.reembed">["handler"]>[0]["db"];
  contextId: string;
}) : Promise<PortalDocumentContextChunkVersionRow[]> {
  const { data, error } = await args.db
    .from("accelerator_document_context_chunks")
    .select("embedding_model, embedding_dim, chunk_target_words, chunk_overlap_words")
    .eq("context_id", args.contextId);

  if (error) {
    throw new Error(error.message || "Failed to load document context chunk versions.");
  }

  return Array.isArray(data) ? data as PortalDocumentContextChunkVersionRow[] : [];
}

export const acceleratorDocumentContextReembedJob: QueueJobDefinition<"accelerator.document-context.reembed"> = {
  jobName: "accelerator.document-context.reembed",
  async handler({ db, job }) {
    const payload = job.payload;
    const scopedTenantId = payload.tenantId ?? job.tenantId ?? null;
    const scopedPortalId = readString(payload.portalId) ?? null;
    const batchSize = normalizeBatchSize(payload.maxDocuments);

    let query = db
      .from("accelerator_document_contexts")
      .select([
        "id",
        "tenant_id",
        "portal_id",
        "file_ref",
        "label",
        "content_type",
        "document_classification",
        "portal_group",
        "content_origin",
        "uploaded_at",
        "actor_type",
        "chunk_count",
      ].join(", "))
      .eq("processing_status", "ready")
      .gt("chunk_count", 0)
      .order("processed_at", { ascending: true })
      .limit(batchSize * 4);

    if (scopedTenantId) {
      query = query.eq("tenant_id", scopedTenantId);
    }

    if (scopedPortalId) {
      query = query.eq("portal_id", scopedPortalId);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(error.message || "Failed to load document contexts for re-embedding.");
    }

    const currentConfig = readPortalDocumentContextEmbeddingConfig();
    const contexts = ((data ?? []) as unknown as ReembedDocumentContextRow[])
      .sort((left, right) => left.id.localeCompare(right.id));
    const attemptedContextIds: string[] = [];
    const reprocessedContextIds: string[] = [];
    const upToDateContextIds: string[] = [];
    const invalidContextIds: string[] = [];
    const failureSummaries: Array<{ contextId: string; error: string }> = [];

    for (const contextRow of contexts) {
      if (attemptedContextIds.length >= batchSize) {
        break;
      }

      const tenantId = readString(contextRow.tenant_id) ?? scopedTenantId;
      const portalId = readString(contextRow.portal_id);
      const fileRef = readString(contextRow.file_ref);
      const label = readString(contextRow.label);

      if (!tenantId || !portalId || !fileRef || !label) {
        invalidContextIds.push(contextRow.id);
        continue;
      }

      const chunkVersions = await loadChunkVersionRows({
        db,
        contextId: contextRow.id,
      });

      if (isPortalDocumentContextChunkVersionCurrent({
        rows: chunkVersions,
        chunkCount: contextRow.chunk_count,
        current: currentConfig,
      })) {
        upToDateContextIds.push(contextRow.id);
        continue;
      }

      attemptedContextIds.push(contextRow.id);

      const documentClassification = readFounderDocumentClassification(contextRow.document_classification);
      const portalGroup = readAcceleratorDocumentPortalGroup(contextRow.portal_group);
      const contentOrigin = readAcceleratorDocumentContentOrigin(contextRow.content_origin) ?? "upload";

      await persistDocumentProcessingState({
        db,
        tenantId,
        portalId,
        fileRef,
        status: "processing",
        processedAt: null,
        chunkCount: null,
        contentHash: null,
        contextId: null,
        error: null,
        contentType: contextRow.content_type ?? null,
        sourceKind: null,
        label,
        portalGroup,
        documentClassification,
      }).catch(() => undefined);

      try {
        const result = await processAcceleratorDocumentContext({
          db,
          tenantId,
          portalId,
          fileRef,
          label,
          contentType: contextRow.content_type ?? null,
          documentClassification,
          portalGroup,
          contentOrigin,
          uploadedAt: readString(contextRow.uploaded_at),
          actorType: readString(contextRow.actor_type),
        });

        await persistDocumentProcessingState({
          db,
          tenantId,
          portalId,
          fileRef,
          status: result.status,
          processedAt: new Date().toISOString(),
          chunkCount: result.chunkCount,
          contentHash: result.contentHash,
          contextId: result.contextId,
          error: null,
          contentType: contextRow.content_type ?? null,
          sourceKind: result.sourceKind,
          label,
          portalGroup,
          documentClassification,
        }).catch(() => undefined);

        reprocessedContextIds.push(contextRow.id);
      } catch (caughtError) {
        const errorMessage = caughtError instanceof Error
          ? caughtError.message
          : "Document context re-embedding failed.";

        await persistDocumentProcessingState({
          db,
          tenantId,
          portalId,
          fileRef,
          status: "error",
          processedAt: new Date().toISOString(),
          chunkCount: null,
          contentHash: null,
          contextId: null,
          error: errorMessage,
          contentType: contextRow.content_type ?? null,
          sourceKind: null,
          label,
          portalGroup,
          documentClassification,
        }).catch(() => undefined);

        failureSummaries.push({
          contextId: contextRow.id,
          error: errorMessage,
        });
      }
    }

    return {
      scopedTenantId,
      scopedPortalId,
      batchSize,
      scanned: contexts.length,
      attempted: attemptedContextIds.length,
      reprocessed: reprocessedContextIds.length,
      failed: failureSummaries.length,
      currentEmbeddingModel: currentConfig.model,
      currentEmbeddingDimension: currentConfig.dimension,
      chunkTargetWords: currentConfig.chunking.targetWords,
      chunkOverlapWords: currentConfig.chunking.overlapWords,
      upToDateContextIds,
      attemptedContextIds,
      reprocessedContextIds,
      invalidContextIds,
      failures: failureSummaries.slice(0, 10),
      reason: payload.reason ?? "document_context_reembed_scan",
    };
  },
};
