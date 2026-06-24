import { NextRequest, NextResponse } from "next/server";
import { assertImmigrationDocumentMutationContext } from "@/lib/immigration/document-policy";
import { recordImmigrationDocumentGovernanceEvent } from "@/lib/immigration/document-audit";
import { removePortfolioDocumentProcessingMutation } from "@/lib/immigration/portfolio";
import { applyAtomicAcceleratorPortalMutation } from "@/lib/immigration/portfolio/apply-atomic-accelerator-portal-mutation";
import {
  getFounderDocumentClassificationReference,
  readFounderDocumentClassification,
  type FounderDocumentClassification,
} from "@/lib/immigration/founder-document-classification";
import { extractPortalDocumentStoragePath } from "@/lib/immigration/portal-document-access";
import { loadImmigrationPortalEditingSession } from "@/lib/immigration/portal-editing-session";
import { buildUpdatedAcceleratorPortalState } from "@/lib/immigration/update-packet/service";
import { deleteEngagementFile } from "@/lib/engagement/storage";
import { withRequestObservability } from "@/lib/observability/logger";
import { getPortalServiceRoleDb, type PortalServiceRoleDb } from "@/lib/portal/service-role-boundary";
import { createClient } from "@/lib/supabase/server";

type Params = {
  params: Promise<{ slug: string }>;
};

type FounderDocumentRecord = {
  label: string;
  href?: string | null;
  storagePath?: string | null;
  thumbnailUrl?: string | null;
  thumbnailStoragePath?: string | null;
  documentClassification?: FounderDocumentClassification | null;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function normalizeHref(value: unknown) {
  const href = readString(value);
  return href ? href.toLowerCase() : null;
}

function uniqueStrings(values: ReadonlyArray<string | null | undefined>) {
  return Array.from(new Set(values.filter((value): value is string => typeof value === "string" && value.trim().length > 0)));
}

function readDocumentStoragePath(resource: FounderDocumentRecord | null | undefined) {
  return readString(resource?.storagePath) ?? extractPortalDocumentStoragePath(resource?.href ?? null);
}

function matchesRequestedDocument(args: {
  resource: FounderDocumentRecord | null | undefined;
  requestedFileRef: string;
  requestedStoragePath: string | null;
}) {
  if (!args.resource) return false;

  const resourceHref = normalizeHref(args.resource.href);
  const requestedHref = normalizeHref(args.requestedFileRef);
  if (resourceHref && requestedHref && resourceHref === requestedHref) {
    return true;
  }

  const resourceStoragePath = readDocumentStoragePath(args.resource);
  return Boolean(resourceStoragePath && args.requestedStoragePath && resourceStoragePath === args.requestedStoragePath);
}

function matchesDocumentIdentity(args: {
  fileRef: unknown;
  candidateFileRefs: readonly string[];
  candidateStoragePaths: readonly string[];
}) {
  const normalizedFileRef = normalizeHref(args.fileRef);
  if (normalizedFileRef && args.candidateFileRefs.some((fileRef) => normalizeHref(fileRef) === normalizedFileRef)) {
    return true;
  }

  const storagePath = extractPortalDocumentStoragePath(readString(args.fileRef));
  return Boolean(storagePath && args.candidateStoragePaths.includes(storagePath));
}

function buildDocumentRemovalSummary(documentClassification: string | null | undefined) {
  return `Founder removed a ${getFounderDocumentClassificationReference(readFounderDocumentClassification(documentClassification))}.`;
}

async function cleanupDocumentContexts(args: {
  db: PortalServiceRoleDb;
  portalId: string;
  candidateFileRefs: readonly string[];
  candidateStoragePaths: readonly string[];
}) {
  const { data, error } = await args.db
    .from("accelerator_document_contexts")
    .select("id, file_ref")
    .eq("portal_id", args.portalId);

  if (error) {
    throw new Error(error.message || "Failed to load accelerator document contexts.");
  }

  const matchingContextIds = (Array.isArray(data) ? data : [])
    .filter((row) => matchesDocumentIdentity({
      fileRef: row.file_ref,
      candidateFileRefs: args.candidateFileRefs,
      candidateStoragePaths: args.candidateStoragePaths,
    }))
    .map((row) => row.id)
    .filter((value): value is string => typeof value === "string" && value.length > 0);

  if (matchingContextIds.length === 0) {
    return 0;
  }

  const chunkDelete = await args.db
    .from("accelerator_document_context_chunks")
    .delete()
    .in("context_id", matchingContextIds);

  if (chunkDelete.error) {
    throw new Error(chunkDelete.error.message || "Failed to delete accelerator document context chunks.");
  }

  const contextDelete = await args.db
    .from("accelerator_document_contexts")
    .delete()
    .in("id", matchingContextIds);

  if (contextDelete.error) {
    throw new Error(contextDelete.error.message || "Failed to delete accelerator document contexts.");
  }

  return matchingContextIds.length;
}

async function cleanupPendingDocumentJobs(args: {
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

  if (error) {
    throw new Error(error.message || "Failed to load pending document jobs.");
  }

  const matchingJobIds = (Array.isArray(data) ? data : [])
    .filter((row) => {
      if (row.status === "completed") return false;
      const payload = row.payload && typeof row.payload === "object" && !Array.isArray(row.payload)
        ? row.payload as Record<string, unknown>
        : null;
      if (!payload || payload.portalId !== args.portalId) {
        return false;
      }

      return matchesDocumentIdentity({
        fileRef: payload.fileRef,
        candidateFileRefs: args.candidateFileRefs,
        candidateStoragePaths: args.candidateStoragePaths,
      }) || matchesDocumentIdentity({
        fileRef: payload.processingFileRef,
        candidateFileRefs: args.candidateFileRefs,
        candidateStoragePaths: args.candidateStoragePaths,
      });
    })
    .map((row) => row.id)
    .filter((value): value is string => typeof value === "string" && value.length > 0);

  if (matchingJobIds.length === 0) {
    return 0;
  }

  const deleteResult = await args.db
    .from("background_jobs")
    .delete()
    .in("id", matchingJobIds);

  if (deleteResult.error) {
    throw new Error(deleteResult.error.message || "Failed to delete pending document jobs.");
  }

  return matchingJobIds.length;
}

async function cleanupStoredFiles(args: {
  db: PortalServiceRoleDb;
  storagePaths: readonly string[];
}) {
  let deletedCount = 0;
  const errors: string[] = [];

  for (const storagePath of args.storagePaths) {
    try {
      await deleteEngagementFile(args.db, storagePath);
      deletedCount += 1;
    } catch (error) {
      errors.push(error instanceof Error ? error.message : `Failed to delete ${storagePath}`);
    }
  }

  if (errors.length > 0) {
    throw new Error(errors.join(" | "));
  }

  return deletedCount;
}

export async function POST(request: NextRequest, { params }: Params) {
  return withRequestObservability(
    {
      headers: request.headers,
      route: request.nextUrl.pathname,
    },
    async () => {
      const { slug } = await params;
      const db = getPortalServiceRoleDb();
      if (!db) {
        return NextResponse.json({ error: "Database not configured" }, { status: 500 });
      }

      const supabase = await createClient(request.headers.get("host"));
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        return NextResponse.json({ error: "Authentication required" }, { status: 401 });
      }

      const body = await request.json().catch(() => null);
      const requestedFileRef = readString(body?.fileRef);
      if (!requestedFileRef) {
        return NextResponse.json({ error: "A document file reference is required." }, { status: 400 });
      }

      const sessionResult = await loadImmigrationPortalEditingSession({
        db,
        slug,
        user,
        token: readString(body?.token),
        invite: readString(body?.invite),
        host: request.headers.get("x-forwarded-host") || request.headers.get("host"),
      });

      if (!sessionResult.ok) {
        return NextResponse.json({ error: sessionResult.error }, { status: sessionResult.status });
      }

      if (!sessionResult.session.canEdit) {
        return NextResponse.json(
          {
            error: sessionResult.session.reason ?? "Only the portal owner account can delete founder documents.",
          },
          { status: 403 },
        );
      }

      const tenantId = readString(sessionResult.session.context.portal.tenant_id);
      if (!tenantId) {
        return NextResponse.json({ error: "Portal tenant could not be resolved" }, { status: 500 });
      }

      const documents = sessionResult.session.context.snapshot.acceleratorDataPack.documents;
      const requestedStoragePath = extractPortalDocumentStoragePath(requestedFileRef);
      const matchedDeck = matchesRequestedDocument({
        resource: documents.deck,
        requestedFileRef,
        requestedStoragePath,
      }) ? documents.deck : null;
      const matchedResource = documents.resources.find((resource) => matchesRequestedDocument({
        resource,
        requestedFileRef,
        requestedStoragePath,
      })) ?? null;
      const targetResource = matchedDeck ?? matchedResource;

      if (!targetResource) {
        return NextResponse.json({ error: "Document not found." }, { status: 404 });
      }

      const nextDeck = matchedDeck ? null : documents.deck;
      const nextResources = documents.resources.filter((resource) => !matchesRequestedDocument({
        resource,
        requestedFileRef,
        requestedStoragePath,
      }));

      const candidateFileRefs = uniqueStrings([
        requestedFileRef,
        readString(targetResource.href),
      ]);
      const candidateStoragePaths = uniqueStrings([
        requestedStoragePath,
        readDocumentStoragePath(targetResource),
        readString(targetResource.thumbnailStoragePath),
        extractPortalDocumentStoragePath(targetResource.thumbnailUrl ?? null),
      ]);
      const processingKeysToRemove = Object.keys(
        sessionResult.session.context.snapshot.portfolioState?.documentProcessing ?? {},
      ).filter((fileRef) => matchesDocumentIdentity({
        fileRef,
        candidateFileRefs,
        candidateStoragePaths,
      }));
      const updatedAt = new Date().toISOString();
      const nextPortfolioState = removePortfolioDocumentProcessingMutation({
        storedState: sessionResult.session.context.snapshot.portfolioState ?? null,
        fileRefs: processingKeysToRemove,
        updatedAt,
      });

      const portalState = buildUpdatedAcceleratorPortalState({
        context: sessionResult.session.context,
        patch: {
          documents: {
            deck: nextDeck,
            resources: nextResources,
          },
        },
        portalName: sessionResult.session.context.portal.name,
        updateSource: "founder_portal_update",
        portfolioState: nextPortfolioState,
      });
      const mutationContext = assertImmigrationDocumentMutationContext({
        tenantId,
        portalId: sessionResult.session.context.portal.id,
        actorId: user.id,
        purpose: "immigration_document_delete",
        resourceId: requestedFileRef,
      });

      await applyAtomicAcceleratorPortalMutation({
        db,
        engagementId: sessionResult.session.context.portal.id,
        tenantId,
        portalName: sessionResult.session.context.portal.name,
        portalState,
        events: [
          {
            eventType: "founder_portal_updated",
            payload: {
              widgetId: "documents",
              summary: buildDocumentRemovalSummary(targetResource.documentClassification),
              founderName: sessionResult.session.profile?.founderName ?? null,
              startupName: sessionResult.session.profile?.startupName || sessionResult.session.context.portal.name,
              source: "founder_claimed_portal",
              sections: ["documents"],
              fileName: targetResource.label,
              fileRef: requestedFileRef,
              storagePath: readDocumentStoragePath(targetResource),
              documentClassification: targetResource.documentClassification ?? null,
              runtimeFamily: "immigration",
              purpose: mutationContext.purpose,
              resourceId: mutationContext.resourceId,
            },
            actorId: user.id,
            actorType: "user",
          },
        ],
        backgroundJobs: [
          {
            jobType: "accelerator.tenant-index.refresh",
            payload: {
              tenantId,
              portalId: sessionResult.session.context.portal.id,
              reason: "founder_portal_updated",
              triggerEventType: "founder_portal_updated",
            },
            tenantId,
            idempotencyKey: `accelerator.tenant-index.refresh:${sessionResult.session.context.portal.id}:${updatedAt}:founder-document-delete`,
          },
        ],
      });

      const cleanupErrors: string[] = [];
      const storagePathsToDelete = uniqueStrings([
        readDocumentStoragePath(targetResource),
        readString(targetResource.thumbnailStoragePath),
        extractPortalDocumentStoragePath(targetResource.thumbnailUrl ?? null),
      ]);

      try {
        await cleanupPendingDocumentJobs({
          db,
          tenantId,
          portalId: sessionResult.session.context.portal.id,
          candidateFileRefs,
          candidateStoragePaths,
        });
      } catch (error) {
        cleanupErrors.push(error instanceof Error ? error.message : "Failed to clean up document jobs.");
      }

      try {
        await cleanupDocumentContexts({
          db,
          portalId: sessionResult.session.context.portal.id,
          candidateFileRefs,
          candidateStoragePaths,
        });
      } catch (error) {
        cleanupErrors.push(error instanceof Error ? error.message : "Failed to clean up document contexts.");
      }

      try {
        await cleanupStoredFiles({
          db,
          storagePaths: storagePathsToDelete,
        });
      } catch (error) {
        cleanupErrors.push(error instanceof Error ? error.message : "Failed to delete stored document files.");
      }

      if (cleanupErrors.length > 0) {
        console.error("[founder-document-delete] cleanup completed with errors:", {
          slug,
          requestedFileRef,
          cleanupErrors,
        });
      }

      await recordImmigrationDocumentGovernanceEvent({
        db,
        eventKind: "deleted",
        tenantId: mutationContext.tenantId,
        portalId: mutationContext.portalId,
        portalSlug: slug,
        actorId: mutationContext.actorId,
        actorType: "user",
        resourceId: mutationContext.resourceId,
        storagePath: readDocumentStoragePath(targetResource),
        pathname: request.nextUrl.pathname,
        canonicalPath: request.nextUrl.pathname,
        purpose: mutationContext.purpose,
        statusCode: cleanupErrors.length > 0 ? 207 : 200,
        allowed: true,
        reason: cleanupErrors.length > 0 ? cleanupErrors.join(" | ") : null,
        documentClassification: targetResource.documentClassification ?? null,
        policy: null,
        extra: {
          label: targetResource.label,
          cleanupErrors,
        },
      });

      return NextResponse.json({
        deleted: true,
        fileRef: requestedFileRef,
        label: targetResource.label,
      });
    },
  );
}
