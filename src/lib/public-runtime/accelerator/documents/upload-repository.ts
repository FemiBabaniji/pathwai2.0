import { NextRequest, NextResponse } from "next/server";
import { findReusableAcceleratorDocumentContext } from "@/lib/accelerator/document-context";
import { buildAcceleratorDocumentSecurityMetadata, deriveProcessedDocumentScanStatus, validateAcceleratorDocumentUpload } from "@/lib/accelerator/document-security";
import { applyPortfolioDocumentProcessingMutation } from "@/lib/accelerator/portfolio/provenance";
import { classifyFounderDocument, getFounderDocumentClassificationLabel, getFounderDocumentPortalBucket, readFounderDocumentClassification } from "@/lib/accelerator/founder-document-classification";
import { loadFounderPortalEditingSession } from "@/lib/accelerator/founder-portal-session";
import { resolvePortfolioContextSource } from "@/lib/accelerator/portfolio/resolve-context-source";
import { resolveAcceleratorSecurityProfile } from "@/lib/accelerator/security-profile";
import { buildAcceleratorDocumentResource } from "@/lib/accelerator/update-packet/service";
import { buildFounderPortalDocumentAccessUrl } from "@/lib/accelerator/founder-document-access";
import { getEngagementFileUrl, uploadEngagementFile } from "@/lib/engagement/storage";
import { getPortalServiceRoleDb } from "@/lib/portal/service-role-boundary";
import { resolvePublicRuntimeDocumentPolicyState } from "@/lib/public-runtime/contracts/document-policy-state";
import { attemptInlineFounderDocumentProcessing, buildFounderDocumentRequestDescription, hashFounderDocumentFile, isRequestScopedFounderDocumentUpload, readBoolean, readDocumentContextSourceKind, readString, uploadFounderDocumentThumbnail } from "./upload-repository-primitives";
import { persistFounderDocumentUploadMutation } from "./upload-repository-mutation";
import { isAcceleratorDocumentUploadTemporalStartError } from "./upload-temporal";
import { createClient } from "@/lib/supabase/server";

type Params = { params: Promise<{ slug: string }> };

export async function POST(request: NextRequest, { params }: Params) {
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

  const saveToDocuments = readBoolean(formData.get("saveToDocuments"), true);
  const requestDescription = buildFounderDocumentRequestDescription(formData);
  const requestScopedUpload = isRequestScopedFounderDocumentUpload(formData);
  const sessionResult = await loadFounderPortalEditingSession({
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
  const uploadedDocumentContentHash = hashFounderDocumentFile(fileBuffer);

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

  const fileRef = buildFounderPortalDocumentAccessUrl({
    slug,
    storagePath: upload.storagePath,
    runtimeFamily: "accelerator",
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
    ? buildFounderPortalDocumentAccessUrl({
        slug,
        storagePath: thumbnailStoragePath,
        runtimeFamily: "accelerator",
      })
    : null;

  const reusableDocumentContext = saveToDocuments && uploadedDocumentContentHash
    ? await findReusableAcceleratorDocumentContext({
        db,
        portalId: sessionResult.session.context.portal.id,
        contentHash: uploadedDocumentContentHash,
      }).catch((error) => {
        console.error("[founder-document-upload] content-hash lookup error:", error);
        return null;
      })
    : null;
  const resolvedContext = reusableDocumentContext
    ? null
    : await resolvePortfolioContextSource(processingFileRef).catch((error) => {
        console.error("[founder-document-upload] source resolution error:", error);
        return null;
      });
  const documentClassification = readFounderDocumentClassification(reusableDocumentContext?.document_classification)
    ?? classifyFounderDocument({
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
  const savedBucket = requestScopedUpload
    ? "documents"
    : getFounderDocumentPortalBucket(documentClassification);

  if (!saveToDocuments) {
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

  const tenantId = typeof sessionResult.session.context.portal.tenant_id === "string"
    ? sessionResult.session.context.portal.tenant_id
    : null;
  if (!tenantId) {
    return NextResponse.json({ error: "Portal tenant could not be resolved" }, { status: 500 });
  }

  const uploadedAt = new Date().toISOString();

  const resource = buildAcceleratorDocumentResource({
    fileName: upload.fileName,
    mimeType: upload.mimeType,
    href: fileRef,
    thumbnailUrl,
    storagePath: upload.storagePath,
    thumbnailStoragePath,
    documentClassification,
    contentOrigin: "upload",
    uploadedAt,
    actorType: "user",
    requestDescription,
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
  const reusedDocumentProcessing = reusableDocumentContext
    ? {
        status: reusableDocumentContext.processing_status === "unsupported" ? "unsupported" as const : "ready" as const,
        processedAt: reusableDocumentContext.processed_at ?? null,
        chunkCount: reusableDocumentContext.processing_status === "ready"
          ? reusableDocumentContext.chunk_count ?? 0
          : 0,
        contentHash: reusableDocumentContext.content_hash ?? uploadedDocumentContentHash,
        contextId: reusableDocumentContext.id,
        sourceKind: readDocumentContextSourceKind(reusableDocumentContext.source_kind),
      }
    : null;
  const inlineDocumentProcessing = reusedDocumentProcessing
    ? null
    : await attemptInlineFounderDocumentProcessing({
        db,
        tenantId,
        portalId: sessionResult.session.context.portal.id,
        fileRef: processingFileRef,
        fileName: upload.fileName,
        contentType: upload.mimeType ?? null,
        contentHash: uploadedDocumentContentHash,
        fileBuffer,
        saveToDocuments,
        fileSize: file.size,
        documentClassification,
        portalGroup: resource.portalGroup ?? null,
        uploadedAt,
        actorType: "user",
      });
  const effectiveDocumentProcessing = reusedDocumentProcessing ?? inlineDocumentProcessing;
  const effectiveProcessedAt = reusedDocumentProcessing?.processedAt
    ?? (inlineDocumentProcessing ? new Date().toISOString() : null);
  const documentPolicy = effectiveDocumentProcessing
    ? resolvePublicRuntimeDocumentPolicyState({
        primary: {
          scanStatus: deriveProcessedDocumentScanStatus({
            securityProfile,
            status: effectiveDocumentProcessing.status,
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
    status: effectiveDocumentProcessing?.status ?? "processing",
    updatedAt: effectiveProcessedAt ?? uploadedAt,
    processedAt: effectiveProcessedAt,
    chunkCount: effectiveDocumentProcessing?.chunkCount ?? null,
    contentHash: effectiveDocumentProcessing?.contentHash ?? uploadedDocumentContentHash ?? null,
    contextId: effectiveDocumentProcessing?.contextId ?? null,
    error: null,
    contentType: upload.mimeType ?? null,
    sourceKind: readDocumentContextSourceKind(effectiveDocumentProcessing?.sourceKind) ?? null,
    label: upload.fileName,
    portalGroup: resource.portalGroup ?? null,
    documentClassification,
    policy: documentPolicy,
  });
  const updatedAt = new Date().toISOString();
  try {
    await persistFounderDocumentUploadMutation({
      db,
      context: sessionResult.session.context,
      slug,
      tenantId,
      actorId: user.id,
      profile: sessionResult.session.profile,
      upload,
      fileRef,
      processingFileRef,
      contentHash: uploadedDocumentContentHash,
      documentClassification,
      resource,
      nextResources,
      savedBucket,
      nextPortfolioState,
      uploadedAt,
      updatedAt,
      documentContextId: effectiveDocumentProcessing?.contextId ?? null,
      effectiveDocumentProcessing,
      inlineDocumentProcessing,
    });
  } catch (error) {
    if (isAcceleratorDocumentUploadTemporalStartError(error)) {
      console.error("[founder-document-upload] temporal workflow start error:", error);
      return NextResponse.json(
        { error: error.message, retryable: error.retryable },
        { status: error.status },
      );
    }

    console.error("[founder-document-upload] failed to update portal state:", error);
    return NextResponse.json(
      { error: "Document uploaded, but the founder portal did not refresh." },
      { status: 500 },
    );
  }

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
}
