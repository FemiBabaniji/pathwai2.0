import type { AcceleratorResourceCard } from "@/components/accelerator/sections/types";
import { extractFounderDocumentStoragePath } from "@/lib/accelerator/founder-document-access";
import {
  getFounderDocumentClassificationReference,
  readFounderDocumentClassification,
} from "@/lib/accelerator/founder-document-classification";
import type { PortfolioStoredState } from "@/lib/accelerator/portfolio/provenance";
import { deleteEngagementFile } from "@/lib/engagement/storage";
import type { PortalServiceRoleDb } from "@/lib/portal/service-role-boundary";

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function uniqueStrings(values: ReadonlyArray<string | null | undefined>) {
  return Array.from(new Set(values.filter((value): value is string => typeof value === "string" && value.trim().length > 0)));
}

export function readDocumentStoragePath(resource: Pick<AcceleratorResourceCard, "href" | "storagePath"> | null | undefined) {
  return readString(resource?.storagePath) ?? extractFounderDocumentStoragePath(resource?.href ?? null);
}

export function matchesDocumentIdentity(args: {
  fileRef: unknown;
  candidateFileRefs: readonly string[];
  candidateStoragePaths: readonly string[];
}) {
  const normalizedFileRef = normalizeHref(args.fileRef);
  if (normalizedFileRef && args.candidateFileRefs.some((fileRef) => normalizeHref(fileRef) === normalizedFileRef)) {
    return true;
  }

  const storagePath = extractFounderDocumentStoragePath(readString(args.fileRef));
  return Boolean(storagePath && args.candidateStoragePaths.includes(storagePath));
}

export function buildDocumentRemovalSummary(documentClassification: string | null | undefined) {
  return `Founder removed a ${getFounderDocumentClassificationReference(readFounderDocumentClassification(documentClassification))}.`;
}

export function resolveFounderDocumentDeleteTarget(args: {
  documents: { deck: AcceleratorResourceCard | null; resources: AcceleratorResourceCard[] };
  portfolioState?: PortfolioStoredState | null;
  requestedFileRef: string;
}) {
  const requestedStoragePath = extractFounderDocumentStoragePath(args.requestedFileRef);
  const matchedDeck = matchesRequestedDocument({
    resource: args.documents.deck,
    requestedFileRef: args.requestedFileRef,
    requestedStoragePath,
  }) ? args.documents.deck : null;
  const matchedResource = args.documents.resources.find((resource) => matchesRequestedDocument({
    resource,
    requestedFileRef: args.requestedFileRef,
    requestedStoragePath,
  })) ?? null;
  const targetResource = matchedDeck ?? matchedResource;
  if (!targetResource) return null;

  const nextDeck = matchedDeck ? null : args.documents.deck;
  const nextResources = args.documents.resources.filter((resource) => !matchesRequestedDocument({
    resource,
    requestedFileRef: args.requestedFileRef,
    requestedStoragePath,
  }));
  const candidateFileRefs = uniqueStrings([args.requestedFileRef, readString(targetResource.href)]);
  const candidateStoragePaths = uniqueStrings([
    requestedStoragePath,
    readDocumentStoragePath(targetResource),
    readString(targetResource.thumbnailStoragePath),
    extractFounderDocumentStoragePath(targetResource.thumbnailUrl ?? null),
  ]);
  const processingKeysToRemove = Object.keys(args.portfolioState?.documentProcessing ?? {})
    .filter((fileRef) => matchesDocumentIdentity({ fileRef, candidateFileRefs, candidateStoragePaths }));
  const candidateContextIds = uniqueStrings(processingKeysToRemove.map((fileRef) => (
    readString(args.portfolioState?.documentProcessing?.[fileRef]?.contextId)
  )));
  const storagePathsToDelete = uniqueStrings([
    readDocumentStoragePath(targetResource),
    readString(targetResource.thumbnailStoragePath),
    extractFounderDocumentStoragePath(targetResource.thumbnailUrl ?? null),
  ]);

  return {
    targetResource,
    nextDeck,
    nextResources,
    candidateFileRefs,
    candidateStoragePaths,
    processingKeysToRemove,
    candidateContextIds,
    storagePathsToDelete,
  };
}

export async function cleanupDocumentContexts(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  candidateFileRefs: readonly string[];
  candidateStoragePaths: readonly string[];
  candidateContextIds: readonly string[];
  remainingDocumentProcessing?: Record<string, { contextId?: string | null } | null> | null;
}) {
  const { data, error } = await args.db.from("accelerator_document_contexts").select("id, file_ref").eq("portal_id", args.portalId);
  if (error) throw new Error(error.message || "Failed to load accelerator document contexts.");

  const matchingContextIds = uniqueStrings([
    ...args.candidateContextIds,
    ...(Array.isArray(data) ? data : [])
      .filter((row) => matchesDocumentIdentity({
        fileRef: row.file_ref,
        candidateFileRefs: args.candidateFileRefs,
        candidateStoragePaths: args.candidateStoragePaths,
      }))
      .map((row) => row.id)
      .filter((value): value is string => typeof value === "string" && value.length > 0),
  ]).filter((contextId) => !Object.values(args.remainingDocumentProcessing ?? {}).some((record) => (
    readString(record?.contextId) === contextId
  )));

  if (matchingContextIds.length === 0) return 0;

  const chunkDelete = await args.db.from("accelerator_document_context_chunks").delete().in("context_id", matchingContextIds);
  if (chunkDelete.error) throw new Error(chunkDelete.error.message || "Failed to delete accelerator document context chunks.");

  const contextDelete = await args.db.from("accelerator_document_contexts").delete().in("id", matchingContextIds);
  if (contextDelete.error) throw new Error(contextDelete.error.message || "Failed to delete accelerator document contexts.");

  return matchingContextIds.length;
}

export async function cleanupPendingDocumentJobs(args: {
  db: PortalServiceRoleDb;
  tenantId: string;
  portalId: string;
  candidateFileRefs: readonly string[];
  candidateStoragePaths: readonly string[];
}) {
  const { data, error } = await args.db
    .from("background_jobs")
    .select("id, payload, status")
    .eq("tenant_id", args.tenantId)
    .eq("job_type", "accelerator.document-context.process");
  if (error) throw new Error(error.message || "Failed to load pending document jobs.");

  const matchingJobIds = (Array.isArray(data) ? data : [])
    .filter((row) => row.status !== "completed" && matchesPendingJobPayload(row.payload, args))
    .map((row) => row.id)
    .filter((value): value is string => typeof value === "string" && value.length > 0);

  if (matchingJobIds.length === 0) return 0;

  const deleteResult = await args.db.from("background_jobs").delete().in("id", matchingJobIds);
  if (deleteResult.error) throw new Error(deleteResult.error.message || "Failed to delete pending document jobs.");

  return matchingJobIds.length;
}

export async function cleanupStoredFiles(args: { db: PortalServiceRoleDb; storagePaths: readonly string[] }) {
  const errors: string[] = [];

  for (const storagePath of args.storagePaths) {
    try {
      await deleteEngagementFile(args.db, storagePath);
    } catch (error) {
      errors.push(error instanceof Error ? error.message : `Failed to delete ${storagePath}`);
    }
  }

  if (errors.length > 0) throw new Error(errors.join(" | "));
  return args.storagePaths.length;
}

export async function cleanupFounderDocumentDeleteArtifacts(args: {
  db: PortalServiceRoleDb;
  tenantId: string;
  portalId: string;
  slug: string;
  requestedFileRef: string;
  deleteTarget: NonNullable<ReturnType<typeof resolveFounderDocumentDeleteTarget>>;
  remainingDocumentProcessing?: Record<string, { contextId?: string | null } | null> | null;
}) {
  const cleanupErrors: string[] = [];

  try {
    await cleanupPendingDocumentJobs({
      db: args.db,
      tenantId: args.tenantId,
      portalId: args.portalId,
      candidateFileRefs: args.deleteTarget.candidateFileRefs,
      candidateStoragePaths: args.deleteTarget.candidateStoragePaths,
    });
  } catch (error) {
    cleanupErrors.push(error instanceof Error ? error.message : "Failed to clean up document jobs.");
  }

  try {
    await cleanupDocumentContexts({
      db: args.db,
      portalId: args.portalId,
      candidateFileRefs: args.deleteTarget.candidateFileRefs,
      candidateStoragePaths: args.deleteTarget.candidateStoragePaths,
      candidateContextIds: args.deleteTarget.candidateContextIds,
      remainingDocumentProcessing: args.remainingDocumentProcessing,
    });
  } catch (error) {
    cleanupErrors.push(error instanceof Error ? error.message : "Failed to clean up document contexts.");
  }

  try {
    await cleanupStoredFiles({
      db: args.db,
      storagePaths: args.deleteTarget.storagePathsToDelete,
    });
  } catch (error) {
    cleanupErrors.push(error instanceof Error ? error.message : "Failed to delete stored document files.");
  }

  if (cleanupErrors.length > 0) {
    console.error("[founder-document-delete] cleanup completed with errors:", {
      slug: args.slug,
      requestedFileRef: args.requestedFileRef,
      cleanupErrors,
    });
  }
}

function normalizeHref(value: unknown) {
  const href = readString(value);
  return href ? href.toLowerCase() : null;
}

function matchesRequestedDocument(args: {
  resource: AcceleratorResourceCard | null | undefined;
  requestedFileRef: string;
  requestedStoragePath: string | null;
}) {
  if (!args.resource) return false;

  const resourceHref = normalizeHref(args.resource.href);
  const requestedHref = normalizeHref(args.requestedFileRef);
  if (resourceHref && requestedHref && resourceHref === requestedHref) return true;

  const resourceStoragePath = readDocumentStoragePath(args.resource);
  return Boolean(resourceStoragePath && args.requestedStoragePath && resourceStoragePath === args.requestedStoragePath);
}

function matchesPendingJobPayload(payloadValue: unknown, args: {
  portalId: string;
  candidateFileRefs: readonly string[];
  candidateStoragePaths: readonly string[];
}) {
  const payload = payloadValue && typeof payloadValue === "object" && !Array.isArray(payloadValue)
    ? payloadValue as Record<string, unknown>
    : null;
  if (!payload || payload.portalId !== args.portalId) return false;

  return matchesDocumentIdentity({ fileRef: payload.fileRef, ...args })
    || matchesDocumentIdentity({ fileRef: payload.processingFileRef, ...args });
}
