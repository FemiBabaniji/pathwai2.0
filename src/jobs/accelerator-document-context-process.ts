import {
  processAcceleratorDocumentContext,
} from "@/lib/accelerator/document-context";
import { linkAcceleratorRecordDocumentContext } from "@/lib/accelerator/records/service";
import { deriveProcessedDocumentScanStatus } from "@/lib/accelerator/document-security";
import {
  readAcceleratorDocumentContentOrigin,
  readAcceleratorDocumentPortalGroup,
} from "@/lib/accelerator/document-metadata";
import {
  applyPortfolioDocumentProcessingMutation,
  buildPortfolioDocumentProcessingKey,
} from "@/lib/accelerator/portfolio/provenance";
import { extractFounderDocumentStoragePath } from "@/lib/accelerator/founder-document-access";
import { getEngagementFileUrl } from "@/lib/engagement/storage";
import { applyAtomicAcceleratorPortalMutation } from "@/lib/accelerator/portfolio/apply-atomic-accelerator-portal-mutation";
import { readFounderDocumentClassification } from "@/lib/accelerator/founder-document-classification";
import {
  buildUpdatedAcceleratorPortalStateWriteBundle,
  loadAcceleratorPortalContext,
} from "@/lib/accelerator/update-packet/service";
import { recordImmigrationDocumentGovernanceEvent } from "@/lib/immigration/document-audit";
import {
  evaluateImmigrationDocumentLatencyBudget,
  readFounderDocumentPortalSlugFromFileRef,
  resolveFounderDocumentJobRuntimeFamily,
} from "@/lib/immigration/document-operations";
import { resolveAcceleratorSecurityProfile } from "@/lib/accelerator/security-profile";
import { NonRetryableQueueJobError } from "@/lib/queue/errors";
import type { QueueJobDefinition } from "@/lib/queue/types";
import type { SupabaseClient } from "@supabase/supabase-js";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readDocumentContextSourceKind(value: unknown) {
  return value === "pdf" || value === "html" || value === "text" || value === "unsupported"
    ? value
    : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

async function resolveProcessingFileRef(args: {
  db: SupabaseClient;
  fileRef: string;
  processingFileRef?: string | null;
}) {
  const providedProcessingFileRef = readString(args.processingFileRef);
  if (!providedProcessingFileRef) {
    return args.fileRef;
  }

  const storagePath = extractFounderDocumentStoragePath(args.fileRef)
    ?? extractFounderDocumentStoragePath(providedProcessingFileRef);
  if (!storagePath) {
    return providedProcessingFileRef;
  }

  return await getEngagementFileUrl(args.db, storagePath).catch((error) => {
    console.error("[accelerator-document-context-process] failed to refresh document URL:", error);
    return providedProcessingFileRef;
  });
}

export function resolvePortalDocumentStateFileRef(args: {
  fileRef: string;
  documents: NonNullable<Awaited<ReturnType<typeof loadAcceleratorPortalContext>>>["snapshot"]["acceleratorDataPack"]["documents"];
}) {
  const candidateStoragePath = extractFounderDocumentStoragePath(args.fileRef);
  const normalizedFileRef = readString(args.fileRef)?.toLowerCase() ?? null;

  const resources = [
    args.documents.deck,
    ...args.documents.resources,
  ].filter((resource): resource is NonNullable<typeof resource> => Boolean(resource));

  const matchingResource = resources.find((resource) => {
    const resourceHref = readString(resource.href);
    if (resourceHref && normalizedFileRef && resourceHref.toLowerCase() === normalizedFileRef) {
      return true;
    }

    const resourceStoragePath = readString(resource.storagePath) ?? extractFounderDocumentStoragePath(resourceHref);
    return Boolean(resourceStoragePath && candidateStoragePath && resourceStoragePath === candidateStoragePath);
  });

  return readString(matchingResource?.href) ?? (matchingResource ? args.fileRef : null);
}

export async function persistDocumentProcessingState(args: {
  db: SupabaseClient;
  tenantId: string;
  portalId: string;
  fileRef: string;
  status: "processing" | "ready" | "unsupported" | "error";
  processedAt?: string | null;
  chunkCount?: number | null;
  contentHash?: string | null;
  contextId?: string | null;
  error?: string | null;
  contentType?: string | null;
  sourceKind?: "pdf" | "html" | "text" | "unsupported" | null;
  label?: string | null;
  portalGroup?: "pitch_investor" | "pilot_results" | "reference" | null;
  documentClassification?: ReturnType<typeof readFounderDocumentClassification>;
}) {
  const context = await loadAcceleratorPortalContext({
    db: args.db,
    tenantId: args.tenantId,
    portalId: args.portalId,
  });

  if (!context) {
    return false;
  }

  const resolvedFileRef = resolvePortalDocumentStateFileRef({
    fileRef: args.fileRef,
    documents: context.snapshot.acceleratorDataPack.documents,
  });

  if (!resolvedFileRef) {
    return false;
  }

  const securityProfile = resolveAcceleratorSecurityProfile(
    context.template.productConfig ?? context.snapshot.template.productConfig ?? null,
  );
  const currentRecord = context.snapshot.portfolioState?.documentProcessing?.[
    buildPortfolioDocumentProcessingKey(resolvedFileRef)
  ] ?? null;
  const currentPolicy = currentRecord?.policy ?? null;

  const nextPortfolioState = applyPortfolioDocumentProcessingMutation({
    storedState: context.snapshot.portfolioState ?? null,
    fileRef: resolvedFileRef,
    status: args.status,
    processedAt: args.processedAt ?? null,
    chunkCount: args.chunkCount ?? null,
    contentHash: args.contentHash ?? null,
    contextId: args.contextId ?? null,
    error: args.error ?? null,
    contentType: args.contentType ?? null,
    sourceKind: args.sourceKind ?? null,
    label: args.label ?? null,
    portalGroup: args.portalGroup ?? null,
    documentClassification: args.documentClassification ?? null,
    policy: currentPolicy
      ? {
          ...currentPolicy,
          scanStatus: deriveProcessedDocumentScanStatus({
            securityProfile,
            status: args.status,
            currentScanStatus: currentPolicy.scanStatus,
          }),
        }
      : null,
  });

  const portalStateBundle = buildUpdatedAcceleratorPortalStateWriteBundle({
    context,
    portalName: context.portal.name,
    updateSource: "portal_upload",
    portfolioState: nextPortfolioState,
  });

  await applyAtomicAcceleratorPortalMutation({
    db: args.db,
    engagementId: context.portal.id,
    tenantId: args.tenantId,
    portalName: context.portal.name,
    portalState: portalStateBundle.portalState,
    portalStateGated: portalStateBundle.portalStateGated,
    events: [],
  });

  return true;
}

export const acceleratorDocumentContextProcessJob: QueueJobDefinition<"accelerator.document-context.process"> = {
  jobName: "accelerator.document-context.process",
  async handler({ db, job }) {
    const payload = job.payload;
    const tenantId = payload.tenantId ?? job.tenantId ?? null;
    const runtimeFamily = resolveFounderDocumentJobRuntimeFamily({
      fileRef: payload.fileRef,
      runtimeFamily: payload.runtimeFamily ?? null,
    });
    const startedAt = Date.now();

    if (!tenantId) {
      throw new NonRetryableQueueJobError(
        "Missing tenantId for accelerator document context processing job",
        {
          code: "missing_tenant_id",
          diagnostics: {
            jobId: job.id,
            portalId: payload.portalId,
            runtimeFamily,
          },
        },
      );
    }

    const documentClassification = readFounderDocumentClassification(payload.documentClassification);
    const portalGroup = readAcceleratorDocumentPortalGroup(payload.portalGroup);
    const contentOrigin = readAcceleratorDocumentContentOrigin(payload.contentOrigin) ?? "upload";
    const processingFileRef = await resolveProcessingFileRef({
      db,
      fileRef: payload.fileRef,
      processingFileRef: payload.processingFileRef,
    });
    const context = await loadAcceleratorPortalContext({
      db,
      tenantId,
      portalId: payload.portalId,
    });

    if (!context || !resolvePortalDocumentStateFileRef({
      fileRef: payload.fileRef,
      documents: context.snapshot.acceleratorDataPack.documents,
    })) {
      return {
        tenantId,
        portalId: payload.portalId,
        fileRef: payload.fileRef,
        runtimeFamily,
        status: "skipped",
        reason: "document_removed",
        replayOfJobId: payload.replayOfJobId ?? null,
        replayReason: payload.replayReason ?? null,
      };
    }

    await persistDocumentProcessingState({
      db,
      tenantId,
      portalId: payload.portalId,
      fileRef: payload.fileRef,
      status: "processing",
      processedAt: null,
      chunkCount: null,
      contentHash: null,
      contextId: null,
      error: null,
      contentType: payload.contentType ?? null,
      sourceKind: null,
      label: payload.label,
      portalGroup,
      documentClassification,
    });

    try {
      const result = await processAcceleratorDocumentContext({
        db,
        tenantId,
        portalId: payload.portalId,
        fileRef: processingFileRef,
        label: payload.label,
        contentType: payload.contentType ?? null,
        contentHash: payload.contentHash ?? null,
        documentAssetId: readString(payload.documentAssetId),
        managedObjectId: readString(payload.managedObjectId),
        memberId: readString(payload.memberId),
        sourceEventId: readString(payload.sourceEventId),
        accessPolicySnapshot: readRecord(payload.accessPolicySnapshot),
        documentClassification,
        portalGroup,
        contentOrigin,
        uploadedAt: readString(payload.uploadedAt),
        actorType: readString(payload.actorType),
      });

      await persistDocumentProcessingState({
        db,
        tenantId,
        portalId: payload.portalId,
        fileRef: payload.fileRef,
        status: result.status,
        processedAt: new Date().toISOString(),
        chunkCount: result.chunkCount,
        contentHash: result.contentHash,
        contextId: result.contextId,
        error: null,
        contentType: payload.contentType ?? null,
        sourceKind: readDocumentContextSourceKind(result.sourceKind),
        label: payload.label,
        portalGroup,
        documentClassification,
      });

      try {
        await linkAcceleratorRecordDocumentContext({
          db,
          tenantId,
          portalId: payload.portalId,
          portalSlug: null,
          portalName: context.portal.name,
          contextId: result.contextId,
          dataPack: context.snapshot.acceleratorDataPack,
          fileRef: processingFileRef,
          label: payload.label,
        });
      } catch (error) {
        console.error("[accelerator-document-context-process] records link failed:", error);
      }

      const durationMs = Date.now() - startedAt;
      const latencyBudget = evaluateImmigrationDocumentLatencyBudget({
        operation: "processing",
        durationMs,
      });

      if (runtimeFamily === "immigration") {
        await recordImmigrationDocumentGovernanceEvent({
          db,
          eventKind: "process_completed",
          tenantId,
          portalId: payload.portalId,
          portalSlug: readFounderDocumentPortalSlugFromFileRef(payload.fileRef) ?? payload.portalId,
          actorId: null,
          actorType: "system",
          resourceId: payload.fileRef,
          storagePath: extractFounderDocumentStoragePath(payload.fileRef),
          pathname: "/workers/queue/accelerator.document-context.process",
          canonicalPath: "/workers/queue/accelerator.document-context.process",
          purpose: "immigration_document_processing_job",
          statusCode: 200,
          allowed: true,
          documentClassification,
          accessMode: "worker",
          extra: {
            operation: "processing",
            durationMs,
            budgetMs: latencyBudget.budgetMs,
            budgetStatus: latencyBudget.status,
            jobId: job.id,
            attemptNumber: job.attempts,
            idempotencyKey: job.idempotencyKey,
            replayOfJobId: payload.replayOfJobId ?? null,
            replayReason: payload.replayReason ?? null,
            chunkCount: result.chunkCount,
            resultStatus: result.status,
            contextId: result.contextId,
          },
        });
      }

      return {
        jobId: job.id,
        tenantId,
        portalId: payload.portalId,
        fileRef: payload.fileRef,
        runtimeFamily,
        replayOfJobId: payload.replayOfJobId ?? null,
        replayReason: payload.replayReason ?? null,
        status: result.status,
        chunkCount: result.chunkCount,
        contextId: result.contextId,
        durationMs,
        budgetMs: latencyBudget.budgetMs,
        budgetStatus: latencyBudget.status,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Document processing failed.";
      await persistDocumentProcessingState({
        db,
        tenantId,
        portalId: payload.portalId,
        fileRef: payload.fileRef,
        status: "error",
        processedAt: new Date().toISOString(),
        chunkCount: null,
        contentHash: null,
        contextId: null,
        error: errorMessage,
        contentType: payload.contentType ?? null,
        sourceKind: null,
        label: payload.label,
        portalGroup,
        documentClassification,
      }).catch(() => undefined);

      if (runtimeFamily === "immigration") {
        const durationMs = Date.now() - startedAt;
        const latencyBudget = evaluateImmigrationDocumentLatencyBudget({
          operation: "processing",
          durationMs,
        });

        await recordImmigrationDocumentGovernanceEvent({
          db,
          eventKind: "process_failed",
          tenantId,
          portalId: payload.portalId,
          portalSlug: readFounderDocumentPortalSlugFromFileRef(payload.fileRef) ?? payload.portalId,
          actorId: null,
          actorType: "system",
          resourceId: payload.fileRef,
          storagePath: extractFounderDocumentStoragePath(payload.fileRef),
          pathname: "/workers/queue/accelerator.document-context.process",
          canonicalPath: "/workers/queue/accelerator.document-context.process",
          purpose: "immigration_document_processing_job",
          statusCode: 500,
          allowed: false,
          reason: errorMessage,
          documentClassification,
          accessMode: "worker",
          extra: {
            operation: "processing",
            durationMs,
            budgetMs: latencyBudget.budgetMs,
            budgetStatus: latencyBudget.status,
            jobId: job.id,
            attemptNumber: job.attempts,
            idempotencyKey: job.idempotencyKey,
            replayOfJobId: payload.replayOfJobId ?? null,
            replayReason: payload.replayReason ?? null,
          },
        }).catch(() => undefined);
      }

      throw error;
    }
  },
};
