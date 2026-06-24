import type {
  AcceleratorDocumentContentOrigin,
} from "@/lib/accelerator/document-metadata";
import {
  resolvePortfolioContextSource,
  type ResolvedContextSource,
} from "@/lib/accelerator/portfolio/resolve-context-source";
import {
  createBestEffortSupabaseWorkflowRunStore,
  createProductionSupabasePrimitiveRunStore,
  resolveProductionAcceleratorPrimitiveRecordingMode,
  buildAcceleratorWorkflowBlockRun,
  buildAcceleratorWorkflowRun,
  getAcceleratorPrimitiveContract,
  runAcceleratorPrimitive,
  type AcceleratorPrimitiveHandlerContext,
  type AcceleratorWorkflowRun,
} from "@/lib/accelerator/primitives";
import { revalidateAcceleratorPrimitiveCacheTags } from "@/lib/server/next-data-cache";
import {
  resolveBudgetDeadline,
  withBudget,
} from "./budget";
import { readPortalDocumentContextEmbeddingConfig } from "./config";
import {
  loadDocumentContextRow,
  upsertDocumentContextRow,
} from "./repository";
import { findReusablePortalDocumentContextByHash } from "./reuse";
import {
  readDocumentContextActorType,
  readString,
} from "./types";
import {
  markUnsupportedDocumentContext,
  processSupportedDocumentContext,
} from "./workflow-steps";
import type {
  DocumentContextWorkflowRecorder,
  ProcessPortalDocumentContextArgs,
  ProcessPortalDocumentContextResult,
} from "./workflow-types";
export type {
  ProcessPortalDocumentContextArgs,
  ProcessPortalDocumentContextResult,
} from "./workflow-types";

export async function processPortalDocumentContext(args: ProcessPortalDocumentContextArgs) {
  return runAcceleratorPrimitive<unknown, ProcessPortalDocumentContextResult>({
    primitiveId: "accelerator.index.document_context",
    actor: {
      actorId: null,
      actorClass: "worker",
      tenantId: args.tenantId,
      portalId: args.portalId,
    },
    scope: {
      tenantId: args.tenantId,
      portalId: args.portalId,
      requestedSurface: "worker",
      sourceEventId: args.sourceEventId ?? `document-context:${args.fileRef}:${args.contentHash ?? "unknown"}`,
    },
    input: {
      action: "context_process",
      fileRef: args.fileRef,
      label: args.label,
      contentHash: args.contentHash ?? null,
      documentClassification: args.documentClassification ?? null,
      portalGroup: args.portalGroup ?? null,
      contentOrigin: args.contentOrigin ?? null,
      documentAssetId: args.documentAssetId ?? null,
      managedObjectId: args.managedObjectId ?? null,
      memberId: args.memberId ?? null,
      sourceEventId: args.sourceEventId ?? null,
    },
    store: createProductionSupabasePrimitiveRunStore(args.db),
    recordingMode: resolveProductionAcceleratorPrimitiveRecordingMode(),
    invalidateCache: revalidateAcceleratorPrimitiveCacheTags,
    handler: (_input, context) => processPortalDocumentContextWorkflow(args, context),
  });
}

function resolveDefaultDocumentContextActorType(contentOrigin: AcceleratorDocumentContentOrigin | null | undefined) {
  return contentOrigin === "upload" ? "user" : "system";
}

function reusableDocumentContextResult(args: {
  contextId: string;
  processingStatus: string;
  chunkCount: number | null;
  contentHash: string | null;
  providedContentHash: string | null;
  sourceKind: string | null;
}): ProcessPortalDocumentContextResult {
  return {
    contextId: args.contextId,
    status: args.processingStatus === "unsupported" ? "unsupported" : "ready",
    chunkCount: args.processingStatus === "ready" ? args.chunkCount ?? 0 : 0,
    contentHash: args.contentHash ?? args.providedContentHash,
    sourceKind: args.sourceKind === "pdf" || args.sourceKind === "html" || args.sourceKind === "text" || args.sourceKind === "unsupported"
      ? args.sourceKind
      : "unsupported",
  };
}

export async function processPortalDocumentContextWorkflow(
  args: ProcessPortalDocumentContextArgs,
  primitiveContext: AcceleratorPrimitiveHandlerContext,
): Promise<ProcessPortalDocumentContextResult> {
  const workflowStore = createBestEffortSupabaseWorkflowRunStore(args.db);
  const workflowRun = buildAcceleratorWorkflowRun({
    workflowDefinitionId: "accelerator.workflow.document_context",
    workflowReleaseId: primitiveContext.release.releaseId,
    actor: primitiveContext.actor,
    scope: primitiveContext.scope,
  });
  const recorder = createDocumentContextWorkflowRecorder({
    workflowRun,
    store: workflowStore,
  });

  await workflowStore.recordWorkflowRun(workflowRun);

  try {
    const result = await runPortalDocumentContextWorkflowSteps(args, recorder);
    await workflowStore.recordWorkflowRun({
      ...workflowRun,
      status: "succeeded",
    });
    return result;
  } catch (error) {
    await workflowStore.recordWorkflowRun({
      ...workflowRun,
      status: "failed",
      error: error instanceof Error ? error.message : "Unknown document context workflow error",
    });
    throw error;
  }
}

async function runPortalDocumentContextWorkflowSteps(
  args: ProcessPortalDocumentContextArgs,
  recorder: DocumentContextWorkflowRecorder,
): Promise<ProcessPortalDocumentContextResult> {
  const now = new Date().toISOString();
  const deadlineAt = resolveBudgetDeadline(args.maxDurationMs);
  const embeddingConfig = readPortalDocumentContextEmbeddingConfig();
  const existing = await recorder.record({
    primitiveId: "accelerator.index.document_context",
    blockType: "document_context.load_existing",
    input: {
      portalId: args.portalId,
      fileRef: args.fileRef,
    },
  }, () => loadDocumentContextRow({
    db: args.db,
    portalId: args.portalId,
    fileRef: args.fileRef,
  }).catch(() => null));
  const providedContentHash = readString(args.contentHash);
  const reusable = providedContentHash
    ? await findReusablePortalDocumentContextByHash({
        db: args.db,
        tenantId: args.tenantId,
        portalId: args.portalId,
        contentHash: providedContentHash,
        managedObjectId: args.managedObjectId,
        memberId: args.memberId,
        actorClass: "worker",
        store: createProductionSupabasePrimitiveRunStore(args.db),
      }).catch(() => null)
    : null;

  if (reusable) {
    return reusableDocumentContextResult({
      contextId: reusable.id,
      processingStatus: reusable.processing_status,
      chunkCount: reusable.chunk_count,
      contentHash: reusable.content_hash,
      providedContentHash,
      sourceKind: reusable.source_kind,
    });
  }

  const baseRow = {
    id: existing?.id ?? crypto.randomUUID(),
    tenant_id: args.tenantId,
    portal_id: args.portalId,
    matter_id: args.matterId ?? existing?.matter_id ?? null,
    person_id: args.personId ?? existing?.person_id ?? null,
    source_document_id: args.sourceDocumentId ?? existing?.source_document_id ?? null,
    document_asset_id: args.documentAssetId ?? existing?.document_asset_id ?? null,
    managed_object_id: args.managedObjectId ?? existing?.managed_object_id ?? null,
    member_id: args.memberId ?? existing?.member_id ?? null,
    source_event_id: args.sourceEventId ?? existing?.source_event_id ?? null,
    temporal_workflow_id: args.temporalWorkflowId ?? existing?.temporal_workflow_id ?? null,
    temporal_workflow_run_id: args.temporalWorkflowRunId ?? existing?.temporal_workflow_run_id ?? null,
    access_policy_snapshot: args.accessPolicySnapshot
      ?? existing?.access_policy_snapshot
      ?? buildDocumentContextAccessPolicySnapshot({
        managedObjectId: args.managedObjectId ?? existing?.managed_object_id ?? null,
        memberId: args.memberId ?? existing?.member_id ?? null,
      }),
    file_ref: args.fileRef,
    label: args.label,
    content_type: args.contentType ?? existing?.content_type ?? null,
    document_classification: args.documentClassification ?? existing?.document_classification ?? null,
    portal_group: args.portalGroup ?? existing?.portal_group ?? null,
    content_origin: args.contentOrigin ?? existing?.content_origin ?? "upload",
    uploaded_at: args.uploadedAt ?? existing?.uploaded_at ?? now,
    actor_type: readDocumentContextActorType(args.actorType)
      ?? readDocumentContextActorType(existing?.actor_type)
      ?? resolveDefaultDocumentContextActorType(
        args.contentOrigin ?? (existing?.content_origin === "upload" || existing?.content_origin === "external"
          ? existing.content_origin
          : null),
      ),
  };

  await recorder.record({
    primitiveId: "accelerator.index.document_context",
    blockType: "document_context.mark_processing",
    input: {
      fileRef: args.fileRef,
      contentHash: providedContentHash,
    },
  }, () => upsertDocumentContextRow({
    db: args.db,
    row: {
      ...baseRow,
      processing_status: "processing",
      processed_at: existing?.processed_at ?? null,
      last_error: null,
    },
  }));

  const resolved = args.resolvedSource
    ?? await recorder.record({
        primitiveId: "accelerator.index.document_context",
        blockType: "document_context.resolve_source",
        input: {
          fileRef: args.fileRef,
          contentType: args.contentType ?? null,
        },
      }, () => withBudget(resolvePortfolioContextSource(args.fileRef), deadlineAt));
  if (!resolved) {
    throw new Error("Document content could not be extracted.");
  }

  if (resolved.kind === "unsupported") {
    return markUnsupportedDocumentContext({
      args,
      baseRow,
      now,
      providedContentHash,
      embeddingConfig,
      resolved,
      recorder,
    });
  }

  if (resolved.kind !== "pdf" && resolved.kind !== "html" && resolved.kind !== "text") {
    throw new Error("Document content could not be extracted.");
  }
  const supportedResolved = resolved as ResolvedContextSource & { kind: "pdf" | "html" | "text" };

  return processSupportedDocumentContext({
    args,
    baseRow,
    now,
    deadlineAt,
    existing,
    providedContentHash,
    embeddingConfig,
    resolved: supportedResolved,
    recorder,
  });
}

function buildDocumentContextAccessPolicySnapshot(args: {
  managedObjectId: string | null;
  memberId: string | null;
}) {
  return {
    schema: "coarray.document_context.access_policy_snapshot",
    version: 1,
    scope: args.managedObjectId ? "managed_object" : args.memberId ? "member" : "portal",
    managedObjectId: args.managedObjectId,
    memberId: args.memberId,
  };
}

function createDocumentContextWorkflowRecorder(args: {
  workflowRun: AcceleratorWorkflowRun;
  store: ReturnType<typeof createBestEffortSupabaseWorkflowRunStore>;
}): DocumentContextWorkflowRecorder {
  return {
    record: async (blockArgs, operation) => {
      const startedAt = new Date().toISOString();
      const contract = getAcceleratorPrimitiveContract(blockArgs.primitiveId);
      try {
        const output = await operation();
        await args.store.recordBlockRun(buildAcceleratorWorkflowBlockRun({
          workflowRun: args.workflowRun,
          contract,
          blockType: blockArgs.blockType,
          input: blockArgs.input,
          output,
          startedAt,
          parentBlockRunIds: blockArgs.parentBlockRunIds,
          parentPocketRef: blockArgs.parentPocketRef,
        }));
        return output;
      } catch (error) {
        await args.store.recordBlockRun(buildAcceleratorWorkflowBlockRun({
          workflowRun: args.workflowRun,
          contract,
          blockType: blockArgs.blockType,
          input: blockArgs.input,
          error,
          startedAt,
          parentBlockRunIds: blockArgs.parentBlockRunIds,
          parentPocketRef: blockArgs.parentPocketRef,
        }));
        throw error;
      }
    },
  };
}
