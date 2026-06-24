import type {
  AcceleratorDocumentContentOrigin,
} from "@/lib/accelerator/document-metadata";
import type { FounderDocumentClassification } from "@/lib/accelerator/founder-document-classification";
import type { ResolvedContextSource } from "@/lib/accelerator/portfolio/resolve-context-source";
import { generateTextEmbedding } from "@/lib/ai/embeddings";
import { preparePortalDocumentTextForIndexing } from "@/lib/portal-ai/core/document-pii";
import { assertWithinBudget, withBudget } from "./budget";
import { chunkPortalDocumentText, normalizeExtractedText } from "./chunking";
import {
  isPortalDocumentContextChunkVersionCurrent,
  readPortalDocumentContextEmbeddingConfig,
} from "./config";
import { hashPortalDocumentContextContent } from "./embedding";
import {
  loadDocumentChunkVersionRows,
  loadDocumentContextRow,
  replaceDocumentChunks,
  upsertDocumentContextRow,
} from "./repository";
import type {
  DocumentContextWorkflowRecorder,
  ProcessPortalDocumentContextArgs,
  ProcessPortalDocumentContextResult,
} from "./workflow-types";

export async function markUnsupportedDocumentContext(args: {
  args: ProcessPortalDocumentContextArgs;
  baseRow: Record<string, unknown>;
  now: string;
  providedContentHash: string | null;
  embeddingConfig: ReturnType<typeof readPortalDocumentContextEmbeddingConfig>;
  resolved: ResolvedContextSource;
  recorder?: DocumentContextWorkflowRecorder | null;
}): Promise<ProcessPortalDocumentContextResult> {
  const context = await recordDocumentContextStep(args.recorder, {
    blockType: "document_context.persist_unsupported",
    input: {
      fileRef: args.args.fileRef,
      providedContentHash: args.providedContentHash,
      sourceKind: args.resolved.kind,
    },
  }, () => upsertDocumentContextRow({
    db: args.args.db,
    row: {
      ...args.baseRow,
      source_kind: "unsupported",
      extracted_title: args.resolved.title,
      extracted_text: null,
      content_hash: args.providedContentHash,
      chunk_count: 0,
      processing_status: "unsupported",
      processed_at: args.now,
      last_error: null,
    },
  }));

  await recordDocumentContextStep(args.recorder, {
    blockType: "document_context.clear_unsupported_chunks",
    input: {
      contextId: context.id,
      contentHash: "",
    },
  }, () => replaceDocumentChunks({
    db: args.args.db,
    contextId: context.id,
    tenantId: args.args.tenantId,
    portalId: args.args.portalId,
    documentAssetId: args.baseRow.document_asset_id as string | null,
    managedObjectId: args.baseRow.managed_object_id as string | null,
    memberId: args.baseRow.member_id as string | null,
    sourceEventId: args.baseRow.source_event_id as string | null,
    accessPolicySnapshot: args.baseRow.access_policy_snapshot as Record<string, unknown> | null,
    contentHash: "",
    embeddingModel: args.embeddingConfig.model,
    chunkTargetWords: args.embeddingConfig.chunking.targetWords,
    chunkOverlapWords: args.embeddingConfig.chunking.overlapWords,
    documentClassification: args.baseRow.document_classification as FounderDocumentClassification | null,
    sourceKind: "unsupported",
    contentOrigin: args.baseRow.content_origin as AcceleratorDocumentContentOrigin | null,
    uploadedAt: args.baseRow.uploaded_at as string | null,
    actorType: args.baseRow.actor_type as string | null,
    chunks: [],
  }));

  return {
    contextId: context.id,
    status: "unsupported",
    chunkCount: 0,
    contentHash: null,
    sourceKind: "unsupported",
  };
}

export async function processSupportedDocumentContext(args: {
  args: ProcessPortalDocumentContextArgs;
  baseRow: Record<string, unknown>;
  now: string;
  deadlineAt: number | null;
  existing: Awaited<ReturnType<typeof loadDocumentContextRow>>;
  providedContentHash: string | null;
  embeddingConfig: ReturnType<typeof readPortalDocumentContextEmbeddingConfig>;
  resolved: ResolvedContextSource & { kind: "pdf" | "html" | "text" };
  recorder?: DocumentContextWorkflowRecorder | null;
}): Promise<ProcessPortalDocumentContextResult> {
  const extractedText = normalizeExtractedText(args.resolved.extractedText);
  if (!extractedText) {
    throw new Error("Document content was empty after extraction.");
  }

  const preparedText = preparePortalDocumentTextForIndexing({
    text: extractedText,
    classification: args.args.documentClassification
      ?? (args.existing?.document_classification as FounderDocumentClassification | null)
      ?? null,
  });
  const contentHash = args.providedContentHash
    ?? hashPortalDocumentContextContent(preparedText.contentHashInput);
  const existingChunkVersions = await recordDocumentContextStep(args.recorder, {
    blockType: "document_context.load_chunk_versions",
    input: {
      contextId: args.existing?.id ?? null,
      contentHash,
    },
  }, () => loadCurrentChunkVersions({
    db: args.args.db,
    contextId: args.existing?.id ?? null,
    canReuse: Boolean(args.existing?.id
      && args.existing.processing_status === "ready"
      && args.existing.content_hash === contentHash
      && (args.existing.chunk_count ?? 0) > 0),
  }));

  if (args.existing?.processing_status === "ready"
    && args.existing.content_hash === contentHash
    && isPortalDocumentContextChunkVersionCurrent({
      rows: existingChunkVersions,
      chunkCount: args.existing.chunk_count,
      current: args.embeddingConfig,
    })) {
    return refreshReadyDocumentContext({ ...args, preparedText, contentHash });
  }

  return reembedDocumentContext({ ...args, preparedText, contentHash });
}

async function loadCurrentChunkVersions(args: {
  db: ProcessPortalDocumentContextArgs["db"];
  contextId: string | null;
  canReuse: boolean;
}) {
  return args.canReuse && args.contextId
    ? await loadDocumentChunkVersionRows({
        db: args.db,
        contextId: args.contextId,
      }).catch(() => [])
    : [];
}

async function refreshReadyDocumentContext(args: Parameters<typeof processSupportedDocumentContext>[0] & {
  preparedText: ReturnType<typeof preparePortalDocumentTextForIndexing>;
  contentHash: string;
}): Promise<ProcessPortalDocumentContextResult> {
  const context = await recordDocumentContextStep(args.recorder, {
    blockType: "document_context.refresh_ready",
    input: {
      fileRef: args.args.fileRef,
      contextId: args.existing?.id ?? null,
      contentHash: args.contentHash,
    },
  }, () => upsertDocumentContextRow({
    db: args.args.db,
    row: {
      ...args.baseRow,
      source_kind: args.resolved.kind,
      extracted_title: args.resolved.title,
      extracted_text: args.preparedText.storedText,
      content_hash: args.contentHash,
      chunk_count: args.existing?.chunk_count ?? 0,
      processing_status: "ready",
      processed_at: args.existing?.processed_at ?? args.now,
      last_error: null,
    },
  }));

  return {
    contextId: context.id,
    status: "ready",
    chunkCount: args.existing?.chunk_count ?? 0,
    contentHash: args.contentHash,
    sourceKind: args.resolved.kind,
  };
}

async function reembedDocumentContext(args: Parameters<typeof processSupportedDocumentContext>[0] & {
  preparedText: ReturnType<typeof preparePortalDocumentTextForIndexing>;
  contentHash: string;
}): Promise<ProcessPortalDocumentContextResult> {
  const context = await recordDocumentContextStep(args.recorder, {
    blockType: "document_context.mark_reindexing",
    input: {
      fileRef: args.args.fileRef,
      existingContextId: args.existing?.id ?? null,
      contentHash: args.contentHash,
    },
  }, () => upsertDocumentContextRow({
    db: args.args.db,
    row: {
      ...args.baseRow,
      source_kind: args.resolved.kind,
      extracted_title: args.resolved.title,
      extracted_text: args.preparedText.storedText,
      content_hash: args.contentHash,
      chunk_count: 0,
      processing_status: "processing",
      processed_at: null,
      last_error: null,
    },
  }));
  const embeddedChunks: Array<ReturnType<typeof chunkPortalDocumentText>[number] & { embedding: number[] }> = [];
  for (const chunk of chunkPortalDocumentText(args.preparedText.indexedText, args.embeddingConfig.chunking)) {
    const embedding = await recordDocumentContextStep(args.recorder, {
      blockType: "document_context.embed_chunk",
      input: {
        contextId: context.id,
        chunkIndex: chunk.index,
        embeddingModel: args.embeddingConfig.model,
      },
    }, () => withBudget(generateTextEmbedding({
      input: chunk.content,
      model: args.embeddingConfig.model,
    }), args.deadlineAt));
    embeddedChunks.push({ ...chunk, embedding });
  }

  assertWithinBudget(args.deadlineAt);
  await recordDocumentContextStep(args.recorder, {
    blockType: "document_context.replace_chunks",
    input: {
      contextId: context.id,
      contentHash: args.contentHash,
      chunkCount: embeddedChunks.length,
    },
  }, () => replaceDocumentChunks({
    db: args.args.db,
    contextId: context.id,
    tenantId: args.args.tenantId,
    portalId: args.args.portalId,
    documentAssetId: args.baseRow.document_asset_id as string | null,
    managedObjectId: args.baseRow.managed_object_id as string | null,
    memberId: args.baseRow.member_id as string | null,
    sourceEventId: args.baseRow.source_event_id as string | null,
    accessPolicySnapshot: args.baseRow.access_policy_snapshot as Record<string, unknown> | null,
    contentHash: args.contentHash,
    embeddingModel: args.embeddingConfig.model,
    chunkTargetWords: args.embeddingConfig.chunking.targetWords,
    chunkOverlapWords: args.embeddingConfig.chunking.overlapWords,
    documentClassification: args.baseRow.document_classification as FounderDocumentClassification | null,
    sourceKind: args.resolved.kind,
    contentOrigin: args.baseRow.content_origin as AcceleratorDocumentContentOrigin | null,
    uploadedAt: args.baseRow.uploaded_at as string | null,
    actorType: args.baseRow.actor_type as string | null,
    chunks: embeddedChunks,
  }));

  assertWithinBudget(args.deadlineAt);
  const readyContext = await recordDocumentContextStep(args.recorder, {
    blockType: "document_context.mark_ready",
    input: {
      contextId: context.id,
      contentHash: args.contentHash,
      chunkCount: embeddedChunks.length,
    },
  }, () => upsertDocumentContextRow({
    db: args.args.db,
    row: {
      ...args.baseRow,
      source_kind: args.resolved.kind,
      extracted_title: args.resolved.title,
      extracted_text: args.preparedText.storedText,
      content_hash: args.contentHash,
      chunk_count: embeddedChunks.length,
      processing_status: "ready",
      processed_at: args.now,
      last_error: null,
    },
  }));

  return {
    contextId: readyContext.id,
    status: "ready",
    chunkCount: embeddedChunks.length,
    contentHash: args.contentHash,
    sourceKind: args.resolved.kind,
  };
}

function recordDocumentContextStep<T>(
  recorder: DocumentContextWorkflowRecorder | null | undefined,
  args: {
    blockType: string;
    input: unknown;
  },
  operation: () => Promise<T>,
) {
  return recorder
    ? recorder.record({
        primitiveId: "accelerator.index.document_context",
        blockType: args.blockType,
        input: args.input,
      }, operation)
    : operation();
}
