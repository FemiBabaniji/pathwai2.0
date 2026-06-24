import type { AcceleratorResourceCard } from "@/components/accelerator/sections/types";
import type { FounderDocumentClassification } from "@/lib/accelerator/founder-document-classification";
import { buildFounderDocumentUploadSummary } from "@/lib/accelerator/founder-document-classification";
import { applyAtomicAcceleratorPortalMutation } from "@/lib/accelerator/portfolio/apply-atomic-accelerator-portal-mutation";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance";
import { linkAcceleratorRecordDocumentContext } from "@/lib/accelerator/records/service";
import { buildAcceleratorDocumentBlockStream } from "@/lib/accelerator/portal-block-stream";
import {
  createBestEffortSupabaseWorkflowRunStore,
  createProductionSupabasePrimitiveRunStore,
  resolveProductionAcceleratorPrimitiveRecordingMode,
  runAcceleratorPrimitive,
} from "@/lib/accelerator/primitives";
import {
  buildUpdatedAcceleratorPortalStateWriteBundle,
  type AcceleratorPortalContext,
} from "@/lib/accelerator/update-packet/service";
import { revalidateAcceleratorPrimitiveCacheTags } from "@/lib/server/next-data-cache";
import type { PortalServiceRoleDb } from "@/lib/portal/service-role-boundary";
import { startAcceleratorDocumentUploadTemporalWorkflow } from "./upload-temporal";

type UploadedFounderDocument = {
  fileName: string;
  mimeType?: string | null;
  storagePath: string;
};

type InlineDocumentProcessing = {
  contextId: string;
} | null;

type PersistFounderDocumentUploadMutationArgs = {
  db: PortalServiceRoleDb;
  context: AcceleratorPortalContext;
  slug: string;
  tenantId: string;
  actorId: string;
  profile: { founderName?: string | null; startupName?: string | null } | null | undefined;
  upload: UploadedFounderDocument;
  fileRef: string;
  processingFileRef: string;
  contentHash: string | null;
  documentClassification: FounderDocumentClassification;
  resource: AcceleratorResourceCard;
  nextResources: AcceleratorResourceCard[];
  savedBucket: "deck" | "documents";
  nextPortfolioState: PortfolioStoredState | null;
  uploadedAt: string;
  updatedAt: string;
  documentContextId: string | null;
  effectiveDocumentProcessing: unknown | null;
  inlineDocumentProcessing: InlineDocumentProcessing;
};

type DocumentUploadBlockStream = ReturnType<typeof buildAcceleratorDocumentBlockStream>;

export async function persistFounderDocumentUploadMutation(args: PersistFounderDocumentUploadMutationArgs) {
  return runAcceleratorPrimitive<unknown, DocumentUploadBlockStream>({
    primitiveId: "accelerator.ingest.document_upload",
    actor: {
      actorId: args.actorId,
      actorClass: "founder",
      tenantId: args.tenantId,
      portalId: args.context.portal.id,
    },
    scope: {
      tenantId: args.tenantId,
      portalId: args.context.portal.id,
      requestedSurface: "portal",
      sourceEventId: `document-upload:${args.upload.storagePath}`,
    },
    input: {
      action: "uploaded",
      fileRef: args.fileRef,
      storagePath: args.upload.storagePath,
      contentHash: args.contentHash,
      documentClassification: args.documentClassification,
      updatedAt: args.updatedAt,
    },
    store: createProductionSupabasePrimitiveRunStore(args.db),
    recordingMode: resolveProductionAcceleratorPrimitiveRecordingMode(),
    workflow: {
      store: createBestEffortSupabaseWorkflowRunStore(args.db),
      workflowDefinitionId: "accelerator.workflow.document_upload",
      blockType: "document_upload.ingest",
      parentPocketRef: `community/${args.tenantId}/portal/${args.context.portal.id}/documents`,
    },
    invalidateCache: revalidateAcceleratorPrimitiveCacheTags,
    handler: () => persistFounderDocumentUploadMutationImpl(args),
  });
}

async function persistFounderDocumentUploadMutationImpl(args: PersistFounderDocumentUploadMutationArgs) {
  const portalId = args.context.portal.id;
  const portalBlockStream = buildUploadDocumentBlockStream(args);
  const portalStateBundle = buildUpdatedAcceleratorPortalStateWriteBundle({
    context: args.context,
    patch: buildStreamedDocumentPatch(args, portalBlockStream),
    portalName: args.context.portal.name,
    updateSource: "founder_portal_update",
    portfolioState: args.nextPortfolioState,
  });

  await applyAtomicAcceleratorPortalMutation({
    db: args.db,
    engagementId: portalId,
    tenantId: args.tenantId,
    portalName: args.context.portal.name,
    portalState: portalStateBundle.portalState,
    portalStateGated: portalStateBundle.portalStateGated,
    events: [buildUploadEvent(args, portalBlockStream)],
    backgroundJobs: [
      ...buildDocumentProcessingJobs(args),
      buildTenantIndexRefreshJob(args),
    ],
  });

  await linkInlineDocumentContext(args, portalId);
  await startAcceleratorDocumentUploadTemporalWorkflow({
    actorId: args.actorId,
    contentHash: args.contentHash,
    db: args.db,
    fileRef: args.fileRef,
    processingFileRef: args.processingFileRef,
    resource: args.resource,
    tenantId: args.tenantId,
    portalId,
    updatedAt: args.updatedAt,
    upload: args.upload,
  });

  return portalBlockStream;
}

function buildUploadDocumentBlockStream(args: PersistFounderDocumentUploadMutationArgs) {
  return buildAcceleratorDocumentBlockStream({
    portalId: args.context.portal.id,
    tenantId: args.tenantId,
    action: "uploaded",
    fileName: args.upload.fileName,
    fileRef: args.fileRef,
    storagePath: args.upload.storagePath,
    documentClassification: args.documentClassification,
    portalGroup: args.resource.portalGroup ?? null,
    contentType: args.upload.mimeType ?? null,
    contentHash: args.contentHash,
    contextId: args.documentContextId,
    generatedAt: args.updatedAt,
  });
}

function buildStreamedDocumentPatch(args: PersistFounderDocumentUploadMutationArgs, portalBlockStream: DocumentUploadBlockStream) {
  const streamedResource = {
    ...args.resource,
    portalBlockStreamVersion: portalBlockStream.version,
    portalBlockStream,
  };
  const streamedNextResources = args.nextResources.map((item) => (
    (item.href ?? "").toLowerCase() === args.fileRef.toLowerCase() ? streamedResource : item
  ));

  return args.savedBucket === "deck"
    ? { documents: { deck: streamedResource } }
    : { documents: { resources: streamedNextResources } };
}

function buildUploadEvent(args: PersistFounderDocumentUploadMutationArgs, portalBlockStream: DocumentUploadBlockStream) {
  return {
    eventType: "founder_portal_updated" as const,
    payload: {
      widgetId: "documents",
      summary: buildFounderDocumentUploadSummary(args.documentClassification),
      founderName: args.profile?.founderName ?? null,
      startupName: args.profile?.startupName || args.context.portal.name,
      source: "founder_claimed_portal",
      sections: ["documents"],
      fileName: args.upload.fileName,
      fileRef: args.fileRef,
      storagePath: args.upload.storagePath,
      documentClassification: args.documentClassification,
      portalBlockStream,
      portalBlockStreamVersion: portalBlockStream.version,
    },
    actorId: args.actorId,
    actorType: "user" as const,
  };
}

function buildDocumentProcessingJobs(args: PersistFounderDocumentUploadMutationArgs) {
  if (args.effectiveDocumentProcessing) return [];

  return [{
    jobType: "accelerator.document-context.process" as const,
    payload: {
      tenantId: args.tenantId,
      portalId: args.context.portal.id,
      fileRef: args.fileRef,
      processingFileRef: args.processingFileRef,
      contentHash: args.contentHash,
      label: args.upload.fileName,
      contentType: args.upload.mimeType ?? null,
      documentClassification: args.documentClassification,
      portalGroup: args.resource.portalGroup ?? null,
      contentOrigin: "upload" as const,
      uploadedAt: args.uploadedAt,
      actorType: "user",
      runtimeFamily: "accelerator" as const,
    },
    tenantId: args.tenantId,
    idempotencyKey: `accelerator.document-context.process:${args.context.portal.id}:${args.upload.storagePath}`,
  }];
}

function buildTenantIndexRefreshJob(args: PersistFounderDocumentUploadMutationArgs) {
  return {
    jobType: "accelerator.tenant-index.refresh" as const,
    payload: {
      tenantId: args.tenantId,
      portalId: args.context.portal.id,
      reason: "founder_portal_updated",
      triggerEventType: "founder_portal_updated",
    },
    tenantId: args.tenantId,
    idempotencyKey: `accelerator.tenant-index.refresh:${args.context.portal.id}:${args.updatedAt}:founder-document-upload`,
  };
}

async function linkInlineDocumentContext(args: PersistFounderDocumentUploadMutationArgs, portalId: string) {
  if (!args.inlineDocumentProcessing) return;

  await linkAcceleratorRecordDocumentContext({
    db: args.db,
    tenantId: args.tenantId,
    portalId,
    portalSlug: args.slug,
    portalName: args.context.portal.name,
    contextId: args.inlineDocumentProcessing.contextId,
    fileRef: args.processingFileRef,
    label: args.upload.fileName,
  }).catch((error) => {
    console.error("[founder-document-upload] inline records link failed:", error);
    return null;
  });
}
