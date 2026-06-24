import type { AcceleratorResourceCard } from "@/components/accelerator/sections/types";
import { applyAtomicAcceleratorPortalMutation } from "@/lib/accelerator/portfolio/apply-atomic-accelerator-portal-mutation";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance";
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
import { buildDocumentRemovalSummary, readDocumentStoragePath } from "./delete-repository-primitives";

type PersistFounderDocumentDeleteMutationArgs = {
  db: PortalServiceRoleDb;
  context: AcceleratorPortalContext;
  tenantId: string;
  actorId: string;
  profile: { founderName?: string | null; startupName?: string | null } | null | undefined;
  requestedFileRef: string;
  targetResource: AcceleratorResourceCard;
  nextDeck: AcceleratorResourceCard | null;
  nextResources: AcceleratorResourceCard[];
  nextPortfolioState: PortfolioStoredState | null;
  updatedAt: string;
};

export async function persistFounderDocumentDeleteMutation(args: PersistFounderDocumentDeleteMutationArgs) {
  return runAcceleratorPrimitive({
    primitiveId: "accelerator.ingest.document_delete",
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
      sourceEventId: `document-delete:${args.requestedFileRef}`,
    },
    input: {
      action: "removed",
      fileRef: args.requestedFileRef,
      targetLabel: args.targetResource.label,
      updatedAt: args.updatedAt,
    },
    store: createProductionSupabasePrimitiveRunStore(args.db),
    recordingMode: resolveProductionAcceleratorPrimitiveRecordingMode(),
    workflow: {
      store: createBestEffortSupabaseWorkflowRunStore(args.db),
      workflowDefinitionId: "accelerator.workflow.document_delete",
      blockType: "document_delete.ingest",
      parentPocketRef: `community/${args.tenantId}/portal/${args.context.portal.id}/documents`,
    },
    invalidateCache: revalidateAcceleratorPrimitiveCacheTags,
    handler: () => persistFounderDocumentDeleteMutationImpl(args),
  });
}

async function persistFounderDocumentDeleteMutationImpl(args: PersistFounderDocumentDeleteMutationArgs) {
  const portalId = args.context.portal.id;
  const storagePath = readDocumentStoragePath(args.targetResource);
  const portalStateBundle = buildUpdatedAcceleratorPortalStateWriteBundle({
    context: args.context,
    patch: {
      documents: {
        deck: args.nextDeck,
        resources: args.nextResources,
      },
    },
    portalName: args.context.portal.name,
    updateSource: "founder_portal_update",
    portfolioState: args.nextPortfolioState,
  });
  const portalBlockStream = buildAcceleratorDocumentBlockStream({
    portalId,
    tenantId: args.tenantId,
    action: "removed",
    fileName: args.targetResource.label,
    fileRef: args.requestedFileRef,
    storagePath,
    documentClassification: args.targetResource.documentClassification ?? null,
    generatedAt: args.updatedAt,
  });

  await applyAtomicAcceleratorPortalMutation({
    db: args.db,
    engagementId: portalId,
    tenantId: args.tenantId,
    portalName: args.context.portal.name,
    portalState: portalStateBundle.portalState,
    portalStateGated: portalStateBundle.portalStateGated,
    events: [{
      eventType: "founder_portal_updated",
      payload: {
        widgetId: "documents",
        summary: buildDocumentRemovalSummary(args.targetResource.documentClassification),
        founderName: args.profile?.founderName ?? null,
        startupName: args.profile?.startupName || args.context.portal.name,
        source: "founder_claimed_portal",
        sections: ["documents"],
        fileName: args.targetResource.label,
        fileRef: args.requestedFileRef,
        storagePath,
        documentClassification: args.targetResource.documentClassification ?? null,
        portalBlockStream,
        portalBlockStreamVersion: portalBlockStream.version,
      },
      actorId: args.actorId,
      actorType: "user",
    }],
    backgroundJobs: [{
      jobType: "accelerator.tenant-index.refresh" as const,
      payload: {
        tenantId: args.tenantId,
        portalId,
        reason: "founder_portal_updated",
        triggerEventType: "founder_portal_updated",
      },
      tenantId: args.tenantId,
      idempotencyKey: `accelerator.tenant-index.refresh:${portalId}:${args.updatedAt}:founder-document-delete`,
    }],
  });

  return portalBlockStream;
}
