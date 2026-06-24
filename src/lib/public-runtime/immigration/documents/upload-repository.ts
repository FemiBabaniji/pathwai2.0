import { NextRequest, NextResponse } from "next/server";
import {
  buildAcceleratorDocumentSecurityMetadata,
  deriveProcessedDocumentScanStatus,
  validateAcceleratorDocumentUpload,
} from "@/lib/immigration/document-security";
import {
  isImmigrationDocumentContextBudgetExceededError,
  processImmigrationDocumentContext,
} from "@/lib/immigration/document-context";
import { assertImmigrationDocumentMutationContext } from "@/lib/immigration/document-policy";
import { recordImmigrationDocumentGovernanceEvent } from "@/lib/immigration/document-audit";
import { evaluateImmigrationDocumentLatencyBudget } from "@/lib/immigration/document-operations";
import {
  uploadImmigrationWorkspaceDocument,
} from "@/lib/immigration/workspace/write-service";
import { applyPortfolioDocumentProcessingMutation } from "@/lib/immigration/portfolio";
import { applyAtomicAcceleratorPortalMutation } from "@/lib/immigration/portfolio/apply-atomic-accelerator-portal-mutation";
import {
  buildFounderDocumentUploadSummary,
  classifyFounderDocument,
  getFounderDocumentClassificationLabel,
  getFounderDocumentPortalBucket,
} from "@/lib/immigration/founder-document-classification";
import { loadImmigrationPortalEditingSession } from "@/lib/immigration/portal-editing-session";
import { resolvePortfolioContextSource } from "@/lib/immigration/portfolio/resolve-context-source";
import { resolveAcceleratorSecurityProfile } from "@/lib/immigration/security-profile";
import {
  buildAcceleratorDocumentResource,
  buildUpdatedAcceleratorPortalState,
} from "@/lib/immigration/update-packet/service";
import { buildPortalDocumentAccessUrl } from "@/lib/immigration/portal-document-access";
import { getEngagementFileUrl, uploadEngagementFile } from "@/lib/engagement/storage";
import { generateThumbnail } from "@/lib/ingest/extract";
import { withRequestObservability } from "@/lib/observability/logger";
import { getPortalServiceRoleDb, type PortalServiceRoleDb } from "@/lib/portal/service-role-boundary";
import { resolvePublicRuntimeDocumentPolicyState } from "@/lib/public-runtime/contracts/document-policy-state";
import {
  INLINE_FOUNDER_DOCUMENT_UPLOAD_BUDGET_MS,
  looksLikePdf,
  resolveInlineFounderPdfContextSource,
  shouldInlineFounderDocumentProcessing,
} from "@/lib/public-runtime/shared/inline-founder-document-processing";
import { linkAcceleratorRecordDocumentContext } from "@/lib/shared/document-context-record-link";
import { createClient } from "@/lib/supabase/server";

type Params = {
  params: Promise<{ slug: string }>;
};

function readString(value: FormDataEntryValue | null) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readBoolean(value: FormDataEntryValue | null, fallback: boolean) {
  if (typeof value !== "string") return fallback;
  const normalized = value.trim().toLowerCase();
  if (normalized === "true") return true;
  if (normalized === "false") return false;
  return fallback;
}

async function uploadFounderDocumentThumbnail(args: {
  db: PortalServiceRoleDb;
  storagePath: string;
  fileBuffer: ArrayBuffer | null;
  fileName: string;
  mimeType?: string | null;
}) {
  if (!args.fileBuffer || !looksLikePdf({ fileName: args.fileName, mimeType: args.mimeType })) {
    return null;
  }

  try {
    const thumbnail = await generateThumbnail(args.fileBuffer);
    if (!thumbnail) return null;

    const thumbnailPath = `${args.storagePath}.thumbnail.png`;
    const { error } = await args.db.storage
      .from("engagement-files")
      .upload(thumbnailPath, thumbnail, {
        contentType: "image/png",
        cacheControl: "3600",
        upsert: true,
      });

    if (error) {
      console.error("[founder-document-upload] thumbnail upload error:", error);
      return null;
    }

    return thumbnailPath;
  } catch (error) {
    console.error("[founder-document-upload] thumbnail generation error:", error);
    return null;
  }
}

async function attemptInlineFounderDocumentProcessing(args: {
  db: PortalServiceRoleDb;
  tenantId: string;
  portalId: string;
  fileRef: string;
  fileName: string;
  contentType?: string | null;
  fileBuffer: ArrayBuffer | null;
  saveToDocuments: boolean;
  fileSize: number;
  documentClassification: ReturnType<typeof classifyFounderDocument>;
  portalGroup: string | null;
  uploadedAt: string;
  actorType: string;
}) {
  if (!shouldInlineFounderDocumentProcessing({
    saveToDocuments: args.saveToDocuments,
    fileSize: args.fileSize,
    fileName: args.fileName,
    mimeType: args.contentType,
  })) {
    return null;
  }

  const inlineStartedAt = Date.now();
  const inlineSource = await resolveInlineFounderPdfContextSource({
    fileBuffer: args.fileBuffer,
    fileRef: args.fileRef,
    fileName: args.fileName,
    contentType: args.contentType ?? null,
  }).catch((error) => {
    console.error("[founder-document-upload] inline document probe failed:", error);
    return null;
  });

  if (!inlineSource || inlineSource.status !== "ready") {
    return null;
  }

  const remainingBudgetMs = INLINE_FOUNDER_DOCUMENT_UPLOAD_BUDGET_MS - (Date.now() - inlineStartedAt);
  if (remainingBudgetMs <= 0) {
    return null;
  }

  try {
    return await processImmigrationDocumentContext({
      db: args.db,
      tenantId: args.tenantId,
      portalId: args.portalId,
      fileRef: args.fileRef,
      label: args.fileName,
      contentType: args.contentType ?? null,
      documentClassification: args.documentClassification,
      portalGroup: args.portalGroup as "pitch_investor" | "pilot_results" | "reference" | null,
      contentOrigin: "upload",
      uploadedAt: args.uploadedAt,
      actorType: args.actorType,
      resolvedSource: inlineSource.resolvedSource,
      maxDurationMs: remainingBudgetMs,
    });
  } catch (error) {
    if (!isImmigrationDocumentContextBudgetExceededError(error)) {
      console.error("[founder-document-upload] inline document context processing failed:", error);
    }
    return null;
  }
}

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

      let formData: FormData;
      try {
        formData = await request.formData();
      } catch {
        return NextResponse.json({ error: "Invalid multipart body" }, { status: 400 });
      }

      const file = formData.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "A document file is required" }, { status: 400 });
      }

      const requestId = readString(formData.get("requestId"));
      if (requestId) {
        const immigrationWorkspaceResult = await uploadImmigrationWorkspaceDocument({
          db,
          request,
          slug,
          user,
          token: readString(formData.get("token")),
          invite: readString(formData.get("invite")),
          requestId,
          file,
        });

        if (immigrationWorkspaceResult.ok) {
          return NextResponse.json({
            documentId: immigrationWorkspaceResult.result.documentId,
            fileRef: immigrationWorkspaceResult.result.fileRef,
            fileName: immigrationWorkspaceResult.result.fileName,
            processingOutcome: immigrationWorkspaceResult.result.processingOutcome,
            requestId: immigrationWorkspaceResult.result.requestId,
            requestStatus: immigrationWorkspaceResult.result.requestStatus,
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

      const saveToDocuments = readBoolean(formData.get("saveToDocuments"), true);
      const sessionResult = await loadImmigrationPortalEditingSession({
        db,
        slug,
        user,
        token: readString(formData.get("token")),
        invite: readString(formData.get("invite")),
        host: request.headers.get("x-forwarded-host") || request.headers.get("host"),
      });

      if (!sessionResult.ok) {
        return NextResponse.json({ error: sessionResult.error }, { status: sessionResult.status });
      }

      if (!sessionResult.session.canEdit) {
        return NextResponse.json(
          {
            error: sessionResult.session.reason ?? "Only the portal owner account can upload founder documents.",
          },
          { status: 403 },
        );
      }

      const securityProfile = resolveAcceleratorSecurityProfile(
        sessionResult.session.context.template?.productConfig
          ?? sessionResult.session.context.snapshot.template?.productConfig
          ?? null,
      );
      const existingLabels = [
        sessionResult.session.context.snapshot.acceleratorDataPack.documents.deck?.label ?? null,
        ...sessionResult.session.context.snapshot.acceleratorDataPack.documents.resources.map((resource) => resource.label),
      ].filter((label): label is string => typeof label === "string" && label.trim().length > 0);
      const uploadValidation = validateAcceleratorDocumentUpload({
        securityProfile,
        fileName: file.name,
        mimeType: file.type,
        fileSize: file.size,
        existingLabels,
      });
      if (!uploadValidation.ok) {
        return NextResponse.json({ error: uploadValidation.error }, { status: uploadValidation.status });
      }

      const fileBuffer = await file.arrayBuffer().catch((error) => {
        console.error("[founder-document-upload] file buffer error:", error);
        return null;
      });

      const upload = await uploadEngagementFile(
        db,
        file,
        sessionResult.session.context.portal.id,
        "documents",
      ).catch((error) => {
        console.error("[founder-document-upload] storage upload error:", error);
        return null;
      });

      if (!upload) {
        return NextResponse.json({ error: "Failed to upload founder document" }, { status: 500 });
      }

      const tenantId = typeof sessionResult.session.context.portal.tenant_id === "string"
        ? sessionResult.session.context.portal.tenant_id
        : null;
      if (!tenantId) {
        return NextResponse.json({ error: "Portal tenant could not be resolved" }, { status: 500 });
      }

      const fileRef = buildPortalDocumentAccessUrl({
        slug,
        storagePath: upload.storagePath,
        runtimeFamily: "immigration",
      });
      const mutationContext = assertImmigrationDocumentMutationContext({
        tenantId,
        portalId: sessionResult.session.context.portal.id,
        actorId: user.id,
        purpose: "immigration_document_upload",
        resourceId: fileRef,
      });
      const processingFileRef = await getEngagementFileUrl(db, upload.storagePath).catch((error) => {
        console.error("[founder-document-upload] signed URL resolution error:", error);
        return null;
      });

      if (!processingFileRef) {
        return NextResponse.json({ error: "Failed to resolve uploaded document URL" }, { status: 500 });
      }

      const thumbnailStoragePath = await uploadFounderDocumentThumbnail({
        db,
        storagePath: upload.storagePath,
        fileBuffer,
        fileName: upload.fileName,
        mimeType: upload.mimeType ?? null,
      });
      const thumbnailUrl = thumbnailStoragePath
        ? buildPortalDocumentAccessUrl({
            slug,
            storagePath: thumbnailStoragePath,
            runtimeFamily: "immigration",
          })
        : null;

      const resolvedContext = await resolvePortfolioContextSource(processingFileRef).catch((error) => {
        console.error("[founder-document-upload] source resolution error:", error);
        return null;
      });
      const documentClassification = classifyFounderDocument({
        fileName: upload.fileName,
        mimeType: upload.mimeType ?? null,
        resolvedContext,
      });
      const documentSecurity = buildAcceleratorDocumentSecurityMetadata({
        securityProfile,
        classification: documentClassification,
        at: new Date().toISOString(),
      });
      const documentClassificationLabel = getFounderDocumentClassificationLabel(documentClassification);
      const savedBucket = getFounderDocumentPortalBucket(documentClassification);

      if (!saveToDocuments) {
        const durationMs = Date.now() - requestStartedAt;
        const latencyBudget = evaluateImmigrationDocumentLatencyBudget({
          operation: "upload",
          durationMs,
        });
        await recordImmigrationDocumentGovernanceEvent({
          db,
          eventKind: "upload_saved",
          tenantId: mutationContext.tenantId,
          portalId: mutationContext.portalId,
          portalSlug: slug,
          actorId: mutationContext.actorId,
          actorType: "user",
          resourceId: mutationContext.resourceId,
          storagePath: upload.storagePath,
          pathname: request.nextUrl.pathname,
          canonicalPath: request.nextUrl.pathname,
          purpose: mutationContext.purpose,
          statusCode: 200,
          allowed: true,
          documentClassification,
          policy: documentSecurity,
          durationMs,
          budgetMs: latencyBudget.budgetMs,
          budgetStatus: latencyBudget.status,
          extra: {
            fileName: upload.fileName,
            savedToDocuments: false,
            savedBucket,
          },
        });

        return NextResponse.json({
          fileRef,
          fileName: upload.fileName,
          thumbnailUrl,
          storagePath: upload.storagePath,
          thumbnailStoragePath,
          contentType: upload.mimeType ?? null,
          documentClassification,
          documentClassificationLabel,
          sensitivity: documentSecurity.sensitivity,
          scanStatus: documentSecurity.scanStatus,
          retentionPolicy: documentSecurity.retentionPolicy,
          retentionExpiresAt: documentSecurity.retentionExpiresAt,
          accessPolicy: documentSecurity.accessPolicy,
          savedBucket,
          savedToDocuments: false,
        });
      }

      const resource = buildAcceleratorDocumentResource({
        fileName: upload.fileName,
        mimeType: upload.mimeType,
        href: fileRef,
        thumbnailUrl,
        storagePath: upload.storagePath,
        thumbnailStoragePath,
        documentClassification,
        contentOrigin: "upload",
        uploadedAt: new Date().toISOString(),
        actorType: "user",
        policy: documentSecurity,
      });
      const existingResources = sessionResult.session.context.snapshot.acceleratorDataPack.documents.resources;
      const nextResources = [
        ...existingResources.filter((existing) => (
          (existing.href ?? "").toLowerCase() !== fileRef.toLowerCase()
          && existing.label.toLowerCase() !== upload.fileName.toLowerCase()
        )),
        resource,
      ];
      const inlineDocumentProcessing = await attemptInlineFounderDocumentProcessing({
        db,
        tenantId,
        portalId: sessionResult.session.context.portal.id,
        fileRef: processingFileRef,
        fileName: upload.fileName,
        contentType: upload.mimeType ?? null,
        fileBuffer,
        saveToDocuments,
        fileSize: file.size,
        documentClassification,
        portalGroup: resource.portalGroup ?? null,
        uploadedAt: resource.uploadedAt ?? new Date().toISOString(),
        actorType: resource.actorType ?? "user",
      });
      const documentPolicy = inlineDocumentProcessing
        ? resolvePublicRuntimeDocumentPolicyState({
            primary: {
              scanStatus: deriveProcessedDocumentScanStatus({
                securityProfile,
                status: inlineDocumentProcessing.status,
                currentScanStatus: documentSecurity.scanStatus,
              }),
            },
            secondary: documentSecurity,
            fallback: documentSecurity,
          })
        : documentSecurity;
      const nextPortfolioState = applyPortfolioDocumentProcessingMutation({
        storedState: sessionResult.session.context.snapshot.portfolioState ?? null,
        fileRef,
        status: inlineDocumentProcessing?.status ?? "processing",
        updatedAt: uploadedAt,
        processedAt: inlineDocumentProcessing ? new Date().toISOString() : null,
        chunkCount: inlineDocumentProcessing?.chunkCount ?? null,
        contentHash: inlineDocumentProcessing?.contentHash ?? null,
        contextId: inlineDocumentProcessing?.contextId ?? null,
        error: null,
        contentType: upload.mimeType ?? null,
        sourceKind: inlineDocumentProcessing?.sourceKind ?? null,
        label: upload.fileName,
        portalGroup: resource.portalGroup ?? null,
        documentClassification,
        policy: documentPolicy,
      });
      const portalState = buildUpdatedAcceleratorPortalState({
        context: sessionResult.session.context,
        patch: savedBucket === "deck"
          ? {
              documents: {
                deck: resource,
              },
            }
          : {
              documents: {
                resources: nextResources,
              },
            },
        portalName: sessionResult.session.context.portal.name,
        updateSource: "founder_portal_update",
        portfolioState: nextPortfolioState,
      });
      const updatedAt = new Date().toISOString();

      try {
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
                summary: buildFounderDocumentUploadSummary(documentClassification),
                founderName: sessionResult.session.profile?.founderName ?? null,
                startupName: sessionResult.session.profile?.startupName || sessionResult.session.context.portal.name,
                source: "founder_claimed_portal",
                sections: ["documents"],
                fileName: upload.fileName,
                fileRef,
                storagePath: upload.storagePath,
                documentClassification,
                runtimeFamily: "immigration",
                purpose: mutationContext.purpose,
                resourceId: mutationContext.resourceId,
              },
              actorId: user.id,
              actorType: "user",
            },
          ],
          backgroundJobs: [
            ...(
              inlineDocumentProcessing
                ? []
                : [{
                    jobType: "accelerator.document-context.process" as const,
                    payload: {
                      tenantId,
                      portalId: sessionResult.session.context.portal.id,
                      fileRef,
                      processingFileRef,
                      label: upload.fileName,
                      contentType: upload.mimeType ?? null,
                      documentClassification,
                      portalGroup: resource.portalGroup ?? null,
                      contentOrigin: "upload" as const,
                      uploadedAt: resource.uploadedAt ?? null,
                      actorType: resource.actorType ?? "user",
                      runtimeFamily: "immigration" as const,
                    },
                    tenantId,
                    idempotencyKey: `accelerator.document-context.process:${sessionResult.session.context.portal.id}:${upload.storagePath}`,
                  }]
            ),
            {
              jobType: "accelerator.tenant-index.refresh",
              payload: {
                tenantId,
                portalId: sessionResult.session.context.portal.id,
                reason: "founder_portal_updated",
                triggerEventType: "founder_portal_updated",
              },
              tenantId,
              idempotencyKey: `accelerator.tenant-index.refresh:${sessionResult.session.context.portal.id}:${updatedAt}:founder-document-upload`,
            },
          ],
        });
      } catch (error) {
        console.error("[founder-document-upload] failed to update portal state:", error);
        return NextResponse.json(
          { error: "Document uploaded, but the founder portal did not refresh." },
          { status: 500 },
        );
      }

      if (inlineDocumentProcessing) {
        await linkAcceleratorRecordDocumentContext({
          db,
          tenantId,
          portalId: sessionResult.session.context.portal.id,
          portalSlug: slug,
          portalName: sessionResult.session.context.portal.name,
          fileRef: processingFileRef,
          label: upload.fileName,
        }).catch((error) => {
          console.error("[founder-document-upload] inline records link failed:", error);
          return null;
        });

        const processingDurationMs = Date.now() - requestStartedAt;
        const processingLatencyBudget = evaluateImmigrationDocumentLatencyBudget({
          operation: "processing",
          durationMs: processingDurationMs,
        });

        await recordImmigrationDocumentGovernanceEvent({
          db,
          eventKind: "process_completed",
          tenantId: mutationContext.tenantId,
          portalId: mutationContext.portalId,
          portalSlug: slug,
          actorId: mutationContext.actorId,
          actorType: "user",
          resourceId: mutationContext.resourceId,
          storagePath: upload.storagePath,
          pathname: request.nextUrl.pathname,
          canonicalPath: request.nextUrl.pathname,
          purpose: mutationContext.purpose,
          statusCode: 200,
          allowed: true,
          documentClassification,
          policy: documentPolicy,
          durationMs: processingDurationMs,
          budgetMs: processingLatencyBudget.budgetMs,
          budgetStatus: processingLatencyBudget.status,
          extra: {
            fileName: upload.fileName,
            chunkCount: inlineDocumentProcessing.chunkCount,
            resultStatus: inlineDocumentProcessing.status,
            contextId: inlineDocumentProcessing.contextId,
          },
        });
      }

      const durationMs = Date.now() - requestStartedAt;
      const latencyBudget = evaluateImmigrationDocumentLatencyBudget({
        operation: "upload",
        durationMs,
      });

      await recordImmigrationDocumentGovernanceEvent({
        db,
        eventKind: "upload_saved",
        tenantId: mutationContext.tenantId,
        portalId: mutationContext.portalId,
        portalSlug: slug,
        actorId: mutationContext.actorId,
        actorType: "user",
        resourceId: mutationContext.resourceId,
        storagePath: upload.storagePath,
        pathname: request.nextUrl.pathname,
        canonicalPath: request.nextUrl.pathname,
        purpose: mutationContext.purpose,
        statusCode: 200,
        allowed: true,
        documentClassification,
        policy: documentSecurity,
        durationMs,
        budgetMs: latencyBudget.budgetMs,
        budgetStatus: latencyBudget.status,
        extra: {
          fileName: upload.fileName,
          savedToDocuments: true,
          savedBucket,
        },
      });

      return NextResponse.json({
        fileRef,
        fileName: upload.fileName,
        thumbnailUrl,
        storagePath: upload.storagePath,
        thumbnailStoragePath,
        contentType: upload.mimeType ?? null,
        documentClassification,
        documentClassificationLabel,
        sensitivity: documentSecurity.sensitivity,
        scanStatus: documentSecurity.scanStatus,
        retentionPolicy: documentSecurity.retentionPolicy,
        retentionExpiresAt: documentSecurity.retentionExpiresAt,
        accessPolicy: documentSecurity.accessPolicy,
        savedBucket,
        savedToDocuments: true,
      });
    },
  );
}
