import { NextRequest, NextResponse } from "next/server";
import { deriveProcessedDocumentScanStatus } from "@/lib/immigration/document-security";
import {
  assertImmigrationDocumentMutationContext,
  resolveImmigrationDocumentPolicyState,
} from "@/lib/immigration/document-policy";
import { recordImmigrationDocumentGovernanceEvent } from "@/lib/immigration/document-audit";
import { evaluateImmigrationDocumentLatencyBudget } from "@/lib/immigration/document-operations";
import {
  processImmigrationWorkspaceDocument,
} from "@/lib/immigration/workspace/write-service";
import { applyAtomicAcceleratorPortalMutation } from "@/lib/immigration/portfolio/apply-atomic-accelerator-portal-mutation";
import {
  applyPortfolioDocumentProcessingMutation,
  buildPortfolioDocumentProcessingKey,
} from "@/lib/immigration/portfolio";
import { processImmigrationDocumentContext } from "@/lib/immigration/document-context";
import type { FounderDocumentClassification } from "@/lib/immigration/founder-document-classification";
import { buildUpdatedAcceleratorPortalState } from "@/lib/immigration/update-packet/service";
import { resolveAcceleratorSecurityProfile } from "@/lib/immigration/security-profile";
import {
  buildPortalDocumentAccessUrl,
  extractPortalDocumentStoragePath,
} from "@/lib/immigration/portal-document-access";
import { loadImmigrationPortalEditingSession } from "@/lib/immigration/portal-editing-session";
import { getEngagementFileUrl } from "@/lib/engagement/storage";
import { withRequestObservability } from "@/lib/observability/logger";
import { getPortalServiceRoleDb } from "@/lib/portal/service-role-boundary";
import { createClient } from "@/lib/supabase/server";

type Params = {
  params: Promise<{ slug: string }>;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

type ProcessableDocument = {
  label: string;
  fileRef: string;
  processingFileRef: string;
  contentType: string | null;
  documentClassification: FounderDocumentClassification | null;
  portalGroup: "pitch_investor" | "pilot_results" | "reference" | null;
  contentOrigin: "upload" | "external" | null;
  uploadedAt: string | null;
  actorType: string | null;
};

export async function POST(request: NextRequest, { params }: Params) {
  return withRequestObservability(
    {
      headers: request.headers,
      route: request.nextUrl.pathname,
    },
    async () => {
      const requestStartedAt = Date.now();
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
      const documentId = readString(body?.documentId);
      const requestId = readString(body?.requestId);
      if (documentId || requestId) {
        const immigrationWorkspaceResult = await processImmigrationWorkspaceDocument({
          db,
          request,
          slug,
          user,
          token: readString(body?.token),
          invite: readString(body?.invite),
          documentId,
          requestId,
        });

        if (immigrationWorkspaceResult.ok) {
          return NextResponse.json({
            document: immigrationWorkspaceResult.result.document,
            portal: {
              id: "immigration-workspace",
              portalState: immigrationWorkspaceResult.result.portalState,
            },
          });
        }

        if (immigrationWorkspaceResult.status !== 409) {
          return NextResponse.json(
            { error: immigrationWorkspaceResult.error },
            { status: immigrationWorkspaceResult.status },
          );
        }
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
            error: sessionResult.session.reason ?? "Only the portal owner account can process founder documents.",
          },
          { status: 403 },
        );
      }

      const tenantId = readString(sessionResult.session.context.portal.tenant_id);
      if (!tenantId) {
        return NextResponse.json({ error: "Portal tenant could not be resolved" }, { status: 500 });
      }
      const securityProfile = resolveAcceleratorSecurityProfile(
        sessionResult.session.context.template?.productConfig
          ?? sessionResult.session.context.snapshot.template?.productConfig
          ?? null,
      );

      const documents = sessionResult.session.context.snapshot.acceleratorDataPack.documents;
      const storedState = sessionResult.session.context.snapshot.portfolioState ?? null;
      const processableDocuments: ProcessableDocument[] = [];
      let patchedDeck = documents.deck;
      let patchedResources = documents.resources;
      let resourcesPatched = false;

      const collectProcessableDocument = async <T extends {
    label: string;
    href?: string | null;
    storagePath?: string | null;
    thumbnailUrl?: string | null;
    thumbnailStoragePath?: string | null;
    contentType?: string | null;
    documentClassification?: FounderDocumentClassification | null;
    portalGroup?: "pitch_investor" | "pilot_results" | "reference" | null;
    contentOrigin?: "upload" | "external" | null;
    uploadedAt?: string | null;
    actorType?: string | null;
    kind: string;
      }>(resource: T) => {
    if (resource.kind === "link") return resource;

    const storagePath = readString(resource.storagePath) ?? extractPortalDocumentStoragePath(resource.href ?? null);
    const canonicalHref = storagePath
      ? buildPortalDocumentAccessUrl({ slug, storagePath, runtimeFamily: "immigration" })
      : readString(resource.href);
    const thumbnailStoragePath = readString(resource.thumbnailStoragePath)
      ?? extractPortalDocumentStoragePath(resource.thumbnailUrl ?? null);
    const canonicalThumbnailUrl = thumbnailStoragePath
      ? buildPortalDocumentAccessUrl({ slug, storagePath: thumbnailStoragePath, runtimeFamily: "immigration" })
      : readString(resource.thumbnailUrl);

    const nextResource = storagePath || canonicalHref !== resource.href || canonicalThumbnailUrl !== resource.thumbnailUrl
      ? {
          ...resource,
          href: canonicalHref,
          storagePath: storagePath ?? resource.storagePath ?? null,
          thumbnailUrl: canonicalThumbnailUrl,
          thumbnailStoragePath: thumbnailStoragePath ?? resource.thumbnailStoragePath ?? null,
        }
      : resource;

    const fileRef = canonicalHref;
    if (!fileRef) {
      return nextResource;
    }

    const existingStatus = storedState?.documentProcessing?.[buildPortfolioDocumentProcessingKey(fileRef)]?.status ?? null;
    if (existingStatus === "ready") {
      return nextResource;
    }

    let processingFileRef = storagePath
      ? await getEngagementFileUrl(db, storagePath).catch(() => null)
      : null;
    if (!processingFileRef) {
      processingFileRef = fileRef;
    }

    processableDocuments.push({
      label: resource.label,
      fileRef,
      processingFileRef,
      contentType: readString(resource.contentType),
      documentClassification: resource.documentClassification ?? null,
      portalGroup: resource.portalGroup ?? null,
      contentOrigin: resource.contentOrigin ?? "upload",
      uploadedAt: readString(resource.uploadedAt) ?? null,
      actorType: readString(resource.actorType) ?? (resource.contentOrigin === "external" ? "system" : "user"),
    });

    return nextResource;
      };

      if (documents.deck) {
        patchedDeck = await collectProcessableDocument(documents.deck);
      }

      patchedResources = await Promise.all(documents.resources.map(async (resource) => {
        const nextResource = await collectProcessableDocument(resource);
        if (nextResource !== resource) {
          resourcesPatched = true;
        }
        return nextResource;
      }));

      const dedupedDocuments = processableDocuments.filter((document, index, collection) => (
        collection.findIndex((candidate) => candidate.fileRef === document.fileRef) === index
      ));

      if (dedupedDocuments.length === 0 && !resourcesPatched && patchedDeck === documents.deck) {
        return NextResponse.json({
          processed: 0,
          succeeded: 0,
          failed: 0,
          skipped: 0,
          message: "All saved documents are already processed.",
        });
      }

      let nextPortfolioState = storedState;
      let succeeded = 0;
      let failed = 0;
      const results: Array<{
    label: string;
    fileRef: string;
    status: "ready" | "unsupported" | "error";
    chunkCount: number | null;
    error: string | null;
      }> = [];

      for (const document of dedupedDocuments) {
        try {
          const result = await processImmigrationDocumentContext({
            db,
            tenantId,
            portalId: sessionResult.session.context.portal.id,
            fileRef: document.processingFileRef,
            label: document.label,
            contentType: document.contentType,
            documentClassification: document.documentClassification,
            portalGroup: document.portalGroup,
            contentOrigin: document.contentOrigin,
            uploadedAt: document.uploadedAt,
            actorType: document.actorType,
          });
          const processedAt = new Date().toISOString();

          nextPortfolioState = applyPortfolioDocumentProcessingMutation({
            storedState: nextPortfolioState,
            fileRef: document.fileRef,
            status: result.status,
            updatedAt: processedAt,
            processedAt,
            chunkCount: result.chunkCount,
            contentHash: result.contentHash,
            contextId: result.contextId,
            error: null,
            contentType: document.contentType,
            sourceKind: result.sourceKind,
            label: document.label,
            portalGroup: document.portalGroup,
            documentClassification: document.documentClassification,
            policy: resolveImmigrationDocumentPolicyState({
              securityProfile,
              classification: document.documentClassification,
              at: new Date().toISOString(),
              primary: {
                scanStatus: deriveProcessedDocumentScanStatus({
                  securityProfile,
                  status: result.status,
                  currentScanStatus: nextPortfolioState?.documentProcessing?.[
                    buildPortfolioDocumentProcessingKey(document.fileRef)
                  ]?.policy?.scanStatus ?? null,
                }),
              },
              secondary: nextPortfolioState?.documentProcessing?.[
                buildPortfolioDocumentProcessingKey(document.fileRef)
              ]?.policy ?? null,
            }),
          });

          results.push({
            label: document.label,
            fileRef: document.fileRef,
            status: result.status,
            chunkCount: result.chunkCount,
            error: null,
          });
          succeeded += 1;
        } catch (error) {
          const message = error instanceof Error ? error.message : "Document processing failed.";
          const processedAt = new Date().toISOString();
          nextPortfolioState = applyPortfolioDocumentProcessingMutation({
            storedState: nextPortfolioState,
            fileRef: document.fileRef,
            status: "error",
            updatedAt: processedAt,
            processedAt,
            chunkCount: null,
            contentHash: null,
            contextId: null,
            error: message,
            contentType: document.contentType,
            sourceKind: null,
            label: document.label,
            portalGroup: document.portalGroup,
            documentClassification: document.documentClassification,
            policy: resolveImmigrationDocumentPolicyState({
              securityProfile,
              classification: document.documentClassification,
              at: new Date().toISOString(),
              primary: {
                scanStatus: deriveProcessedDocumentScanStatus({
                  securityProfile,
                  status: "error",
                  currentScanStatus: nextPortfolioState?.documentProcessing?.[
                    buildPortfolioDocumentProcessingKey(document.fileRef)
                  ]?.policy?.scanStatus ?? null,
                }),
              },
              secondary: nextPortfolioState?.documentProcessing?.[
                buildPortfolioDocumentProcessingKey(document.fileRef)
              ]?.policy ?? null,
            }),
          });

          results.push({
            label: document.label,
            fileRef: document.fileRef,
            status: "error",
            chunkCount: null,
            error: message,
          });
          failed += 1;
        }
      }

      const patch = resourcesPatched || patchedDeck !== documents.deck
        ? {
            documents: {
              deck: patchedDeck,
              resources: patchedResources,
            },
          }
        : undefined;

      const portalState = buildUpdatedAcceleratorPortalState({
        context: sessionResult.session.context,
        patch,
        portalName: sessionResult.session.context.portal.name,
        updateSource: "founder_portal_update",
        portfolioState: nextPortfolioState,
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
              summary: `Founder processed ${dedupedDocuments.length} saved document${dedupedDocuments.length === 1 ? "" : "s"}.`,
              founderName: sessionResult.session.profile?.founderName ?? null,
              startupName: sessionResult.session.profile?.startupName || sessionResult.session.context.portal.name,
              source: "founder_claimed_portal",
              sections: ["documents"],
              processed: dedupedDocuments.length,
              succeeded,
              failed,
              runtimeFamily: "immigration",
              purpose: "immigration_document_process",
            },
            actorId: user.id,
            actorType: "user",
          },
        ],
      });

      for (const result of results) {
        const mutationContext = assertImmigrationDocumentMutationContext({
          tenantId,
          portalId: sessionResult.session.context.portal.id,
          actorId: user.id,
          purpose: "immigration_document_process",
          resourceId: result.fileRef,
        });
        const policy = nextPortfolioState?.documentProcessing?.[
          buildPortfolioDocumentProcessingKey(result.fileRef)
        ]?.policy ?? null;
        const durationMs = Date.now() - requestStartedAt;
        const latencyBudget = evaluateImmigrationDocumentLatencyBudget({
          operation: "processing",
          durationMs,
        });

        await recordImmigrationDocumentGovernanceEvent({
          db,
          eventKind: result.status === "error" ? "process_failed" : "process_completed",
          tenantId: mutationContext.tenantId,
          portalId: mutationContext.portalId,
          portalSlug: slug,
          actorId: mutationContext.actorId,
          actorType: "user",
          resourceId: mutationContext.resourceId,
          storagePath: extractPortalDocumentStoragePath(result.fileRef),
          pathname: request.nextUrl.pathname,
          canonicalPath: request.nextUrl.pathname,
          purpose: mutationContext.purpose,
          statusCode: result.status === "error" ? 500 : 200,
          allowed: result.status !== "error",
          reason: result.error,
          documentClassification: dedupedDocuments.find((document) => document.fileRef === result.fileRef)?.documentClassification ?? null,
          policy,
          durationMs,
          budgetMs: latencyBudget.budgetMs,
          budgetStatus: latencyBudget.status,
          extra: {
            label: result.label,
            chunkCount: result.chunkCount,
            resultStatus: result.status,
          },
        });
      }

      return NextResponse.json({
        processed: dedupedDocuments.length,
        succeeded,
        failed,
        skipped: 0,
        results,
      });
    },
  );
}
