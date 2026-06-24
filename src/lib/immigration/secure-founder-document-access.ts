import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { AcceleratorResourceCard } from "@/lib/portal-system/section-types";
import { buildPortalDocumentAccessUrl } from "@/lib/immigration/portal-document-access";
import { loadImmigrationPortalEditingSession } from "@/lib/immigration/portal-editing-session";
import {
  buildImmigrationDocumentFallbackPolicy,
  evaluateImmigrationDocumentAccessPolicy,
  hasExplicitImmigrationSensitiveDocumentPolicy,
  isImmigrationSensitiveDocument,
  resolveImmigrationDocumentPolicyState,
} from "@/lib/immigration/document-policy";
import { recordImmigrationDocumentGovernanceEvent } from "@/lib/immigration/document-audit";
import { evaluateImmigrationDocumentLatencyBudget } from "@/lib/immigration/document-operations";
import { buildPortfolioDocumentProcessingKey } from "@/lib/immigration/portfolio";
import { resolveAcceleratorSecurityProfile } from "@/lib/immigration/security-profile";
import { loadAcceleratorPortalContext } from "@/lib/immigration/update-packet/service";
import { getEngagementFileUrl } from "@/lib/engagement/storage";
import { resolveImmigrationPortalAccessBySlug } from "@/lib/immigration/portal-access";
import {
  getFounderDocumentResourceKind,
  readFounderDocumentClassification,
} from "@/lib/immigration/founder-document-classification";
import {
  loadImmigrationWorkspacePublicSnapshot,
} from "@/lib/immigration/workspace/service";
import type { ImmigrationWorkspaceDocumentSummary } from "@/lib/immigration/workspace/types";
import type { PortalRuntimeFamily } from "@/lib/portal/runtime-family";
import type { PortalAccessMode } from "@/lib/public-runtime/contracts/participant-access-state";
import type { PublicRuntimeDocumentPolicyState } from "@/lib/public-runtime/contracts/document-policy-state";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function resolveResourceStoragePath(resource: AcceleratorResourceCard) {
  return readString(resource.storagePath);
}

function resolveResourceThumbnailStoragePath(resource: AcceleratorResourceCard) {
  return readString(resource.thumbnailStoragePath);
}

type FounderDocumentAccessMatch = {
  resource: AcceleratorResourceCard;
  isThumbnail: boolean;
  source: "portal_packet" | "immigration_workspace";
  workspaceScanStatus?: PublicRuntimeDocumentPolicyState["scanStatus"];
};

function findFounderDocumentResource(args: {
  documents: {
    deck: AcceleratorResourceCard | null;
    resources: AcceleratorResourceCard[];
  };
  storagePath: string;
}) {
  const resources = [
    args.documents.deck,
    ...args.documents.resources,
  ].filter((resource): resource is AcceleratorResourceCard => Boolean(resource));

  for (const resource of resources) {
    if (resolveResourceStoragePath(resource) === args.storagePath) {
      return {
        resource,
        isThumbnail: false,
        source: "portal_packet",
      } satisfies FounderDocumentAccessMatch;
    }

    if (resolveResourceThumbnailStoragePath(resource) === args.storagePath) {
      return {
        resource,
        isThumbnail: true,
        source: "portal_packet",
      } satisfies FounderDocumentAccessMatch;
    }
  }

  return null;
}

function inferWorkspaceDocumentContentType(document: ImmigrationWorkspaceDocumentSummary) {
  const source = `${document.fileName ?? ""} ${document.storagePath ?? ""}`.toLowerCase();

  if (source.includes(".pdf")) return "application/pdf";
  if (source.includes(".png")) return "image/png";
  if (source.includes(".jpg") || source.includes(".jpeg")) return "image/jpeg";
  if (source.includes(".docx")) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  if (source.includes(".doc")) return "application/msword";
  if (source.includes(".pptx")) return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
  if (source.includes(".ppt")) return "application/vnd.ms-powerpoint";
  if (source.includes(".xlsx")) return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  if (source.includes(".xls")) return "application/vnd.ms-excel";
  if (source.includes(".csv")) return "text/csv";

  return null;
}

function resolveWorkspaceDocumentScanStatus(
  document: ImmigrationWorkspaceDocumentSummary,
): PublicRuntimeDocumentPolicyState["scanStatus"] {
  if (document.uploadStatus !== "uploaded") {
    return "pending";
  }

  if (
    document.processingOutcome === "unsupported_document"
    || document.verificationStatus === "rejected"
    || document.reviewStatus === "rejected"
  ) {
    return "unsupported";
  }

  if (document.reviewStatus === "pending" && document.verificationStatus === "unverified") {
    return "pending";
  }

  return "ready";
}

function findImmigrationWorkspaceDocumentResource(args: {
  documents: readonly ImmigrationWorkspaceDocumentSummary[];
  slug: string;
  storagePath: string;
}) {
  const document = args.documents.find((entry) => (
    entry.uploadStatus === "uploaded"
    && readString(entry.storagePath) === args.storagePath
  ));
  if (!document) return null;

  const classification = readFounderDocumentClassification(document.classification);
  return {
    resource: {
      label: document.label,
      href: buildPortalDocumentAccessUrl({
        slug: args.slug,
        storagePath: args.storagePath,
        runtimeFamily: "immigration",
      }),
      storagePath: args.storagePath,
      kind: getFounderDocumentResourceKind(classification),
      documentClassification: classification,
      contentOrigin: "upload",
      uploadedAt: document.updatedAt ?? null,
      actorType: document.uploadedVia === "operator" ? "consultant" : "user",
      contentType: inferWorkspaceDocumentContentType(document),
    },
    isThumbnail: false,
    source: "immigration_workspace",
    workspaceScanStatus: resolveWorkspaceDocumentScanStatus(document),
  } satisfies FounderDocumentAccessMatch;
}

function buildWorkspaceDocumentPolicySource(args: {
  resource: AcceleratorResourceCard;
  securityProfile: Parameters<typeof buildImmigrationDocumentFallbackPolicy>[0]["securityProfile"];
  scanStatus?: PublicRuntimeDocumentPolicyState["scanStatus"];
}) {
  if (!args.scanStatus) return args.resource;

  return {
    ...args.resource,
    ...buildImmigrationDocumentFallbackPolicy({
      securityProfile: args.securityProfile,
      classification: args.resource.documentClassification ?? null,
      at: args.resource.uploadedAt ?? new Date().toISOString(),
    }),
    scanStatus: args.scanStatus,
  };
}

async function hasSensitiveOwnerAccess(args: {
  db: SupabaseClient;
  slug: string;
  token?: string | null;
  invite?: string | null;
  host?: string | null;
  user?: User | null;
  accessMode: PortalAccessMode;
  participantRole?: string | null;
}) {
  if (args.accessMode === "tenant_member") {
    return true;
  }

  if (args.accessMode === "participant") {
    return args.participantRole === "client_contact";
  }

  if (!args.user) {
    return false;
  }

  const sessionResult = await loadImmigrationPortalEditingSession({
    db: args.db,
    slug: args.slug,
    user: args.user,
    token: args.token ?? null,
    invite: args.invite ?? null,
    host: args.host ?? null,
  });

  return sessionResult.ok && sessionResult.session.canEdit;
}

export async function resolveSecureFounderPortalDocumentAccess(args: {
  db: SupabaseClient;
  slug: string;
  storagePath: string;
  pathname?: string | null;
  token?: string | null;
  invite?: string | null;
  host?: string | null;
  user?: User | null;
  runtimeFamily?: Extract<PortalRuntimeFamily, "accelerator" | "immigration"> | null;
}) {
  const startedAt = Date.now();
  const runtimeFamily = args.runtimeFamily ?? "immigration";
  const pathname = args.pathname ?? null;
  const readLatencyBudget = () => {
    const durationMs = Date.now() - startedAt;
    const latencyBudget = evaluateImmigrationDocumentLatencyBudget({
      operation: "access",
      durationMs,
    });
    return {
      durationMs,
      budgetMs: latencyBudget.budgetMs,
      budgetStatus: latencyBudget.status,
    };
  };
  const access = await resolveImmigrationPortalAccessBySlug({
    slug: args.slug,
    token: args.token ?? null,
    inviteToken: args.invite ?? null,
    hostname: args.host ?? null,
    expectedRuntimeFamily: runtimeFamily,
  });
  if (!access.ok) {
    return access;
  }

  const tenantId = readString(access.engagement.tenant_id);
  if (!tenantId) {
    return { ok: false as const, status: 404, error: "Document not found." };
  }

  const allowedPrefix = `engagements/${access.engagement.id}/`;
  if (!args.storagePath.startsWith(allowedPrefix)) {
    await recordImmigrationDocumentGovernanceEvent({
      db: args.db,
      eventKind: "access_denied",
      tenantId,
      portalId: access.engagement.id,
      portalSlug: args.slug,
      actorId: args.user?.id ?? access.participant?.userId ?? null,
      actorType: access.accessMode === "token" ? "client" : "user",
      resourceId: args.storagePath,
      storagePath: args.storagePath,
      pathname: pathname ?? buildPortalDocumentAccessUrl({
        slug: args.slug,
        storagePath: args.storagePath,
        runtimeFamily,
      }),
      canonicalPath: buildPortalDocumentAccessUrl({
        slug: args.slug,
        storagePath: args.storagePath,
        runtimeFamily,
      }),
      purpose: "immigration_document_access",
      statusCode: 404,
      allowed: false,
      reason: "cross_tenant_storage_path",
      accessMode: access.accessMode,
      ...readLatencyBudget(),
    });
    return { ok: false as const, status: 404, error: "Document not found." };
  }

  const context = await loadAcceleratorPortalContext({
    db: args.db,
    tenantId,
    portalId: access.engagement.id,
    viewer: {
      actorClass: "founder",
    },
  });
  const workspaceSnapshot = runtimeFamily === "immigration"
    ? await loadImmigrationWorkspacePublicSnapshot({
        db: args.db,
        portalId: access.engagement.id,
      }).catch(() => null)
    : null;

  if (!context && !workspaceSnapshot) {
    return { ok: false as const, status: 404, error: "Document not found." };
  }

  const match = context
    ? findFounderDocumentResource({
        documents: context.snapshot.acceleratorDataPack.documents,
        storagePath: args.storagePath,
      }) ?? (workspaceSnapshot
        ? findImmigrationWorkspaceDocumentResource({
            documents: workspaceSnapshot.workspace.documents,
            slug: args.slug,
            storagePath: args.storagePath,
          })
        : null)
    : workspaceSnapshot
      ? findImmigrationWorkspaceDocumentResource({
          documents: workspaceSnapshot.workspace.documents,
          slug: args.slug,
          storagePath: args.storagePath,
        })
      : null;
  if (!match) {
    await recordImmigrationDocumentGovernanceEvent({
      db: args.db,
      eventKind: "access_denied",
      tenantId,
      portalId: access.engagement.id,
      portalSlug: args.slug,
      actorId: args.user?.id ?? access.participant?.userId ?? null,
      actorType: access.accessMode === "token" ? "client" : "user",
      resourceId: args.storagePath,
      storagePath: args.storagePath,
      pathname: pathname ?? buildPortalDocumentAccessUrl({
        slug: args.slug,
        storagePath: args.storagePath,
        runtimeFamily,
      }),
      canonicalPath: buildPortalDocumentAccessUrl({
        slug: args.slug,
        storagePath: args.storagePath,
        runtimeFamily,
      }),
      purpose: "immigration_document_access",
      statusCode: 404,
      allowed: false,
      reason: "document_not_found",
      accessMode: access.accessMode,
      ...readLatencyBudget(),
    });
    return { ok: false as const, status: 404, error: "Document not found." };
  }

  const productConfig = match.source === "immigration_workspace"
    ? workspaceSnapshot?.template.productConfig ?? context?.template.productConfig ?? context?.snapshot.template.productConfig ?? null
    : context?.template.productConfig ?? context?.snapshot.template.productConfig ?? null;
  const securityProfile = resolveAcceleratorSecurityProfile(productConfig);
  const resource = match.resource;
  const policySource = match.source === "immigration_workspace"
    ? buildWorkspaceDocumentPolicySource({
        resource,
        securityProfile,
        scanStatus: match.workspaceScanStatus,
      })
    : resource;
  const canonicalStoragePath = resolveResourceStoragePath(resource) ?? args.storagePath;
  const fileRef = readString(resource.href) ?? buildPortalDocumentAccessUrl({
    slug: args.slug,
    storagePath: canonicalStoragePath,
    runtimeFamily,
  });
  const processingRecord = context?.snapshot.portfolioState?.documentProcessing?.[buildPortfolioDocumentProcessingKey(fileRef)] ?? null;
  const policy = resolveImmigrationDocumentPolicyState({
    securityProfile,
    classification: resource.documentClassification ?? null,
    at: new Date().toISOString(),
    primary: policySource,
    secondary: processingRecord?.policy ?? null,
  });
  const explicitSensitivePolicy = hasExplicitImmigrationSensitiveDocumentPolicy({
    primary: policySource,
    secondary: processingRecord?.policy ?? null,
  });
  const sensitive = isImmigrationSensitiveDocument({
    classification: resource.documentClassification ?? null,
    policy,
  });
  const ownerAccess = await hasSensitiveOwnerAccess({
    db: args.db,
    slug: args.slug,
    token: args.token ?? null,
    invite: args.invite ?? null,
    host: args.host ?? null,
    user: args.user ?? null,
    accessMode: access.accessMode,
    participantRole: access.participant?.role ?? null,
  });

  const evaluation = sensitive && !explicitSensitivePolicy
    ? {
        ok: false as const,
        status: 403,
        error: "Sensitive immigration document policy is incomplete.",
        reason: "sensitivity_policy_mismatch" as const,
        sensitive: true,
        policy,
      }
    : evaluateImmigrationDocumentAccessPolicy({
        classification: resource.documentClassification ?? null,
        policy,
        hasOwnerAccess: ownerAccess,
      });

  const canonicalPath = buildPortalDocumentAccessUrl({
    slug: args.slug,
    storagePath: canonicalStoragePath,
    runtimeFamily,
  });
  const actorId = args.user?.id ?? access.participant?.userId ?? null;
  const actorType = access.accessMode === "token" ? "client" : "user";

  if (!evaluation.ok) {
    await recordImmigrationDocumentGovernanceEvent({
      db: args.db,
      eventKind: "access_denied",
      tenantId,
      portalId: access.engagement.id,
      portalSlug: args.slug,
      actorId,
      actorType,
      resourceId: fileRef,
      storagePath: canonicalStoragePath,
      pathname: pathname ?? canonicalPath,
      canonicalPath,
      purpose: "immigration_document_access",
      statusCode: evaluation.status,
      allowed: false,
      reason: evaluation.reason,
      documentClassification: resource.documentClassification ?? null,
      policy: evaluation.policy,
      accessMode: access.accessMode,
      ...readLatencyBudget(),
      extra: {
        isThumbnail: match.isThumbnail,
        ownerAccess,
      },
    });

    return {
      ok: false as const,
      status: evaluation.status,
      error: evaluation.error,
    };
  }

  const signedUrl = await getEngagementFileUrl(
    args.db,
    args.storagePath,
    evaluation.signedUrlTtlSeconds,
  );

  await recordImmigrationDocumentGovernanceEvent({
    db: args.db,
    eventKind: "access_granted",
    tenantId,
    portalId: access.engagement.id,
    portalSlug: args.slug,
    actorId,
    actorType,
    resourceId: fileRef,
    storagePath: canonicalStoragePath,
    pathname: pathname ?? canonicalPath,
    canonicalPath,
    purpose: "immigration_document_access",
    statusCode: 302,
    allowed: true,
    documentClassification: resource.documentClassification ?? null,
    policy: evaluation.policy,
    accessMode: access.accessMode,
    ...readLatencyBudget(),
    extra: {
      isThumbnail: match.isThumbnail,
      ownerAccess,
      signedUrlTtlSeconds: evaluation.signedUrlTtlSeconds,
    },
  });

  return {
    ok: true as const,
    signedUrl,
  };
}
