import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { AcceleratorResourceCard } from "@/components/accelerator/sections/types";
import { isAcceleratorDocumentRetentionExpired } from "@/lib/accelerator/document-security";
import { buildFounderPortalDocumentAccessUrl } from "@/lib/accelerator/founder-document-access";
import { loadFounderPortalEditingSession } from "@/lib/accelerator/founder-portal-session";
import { buildPortfolioDocumentProcessingKey } from "@/lib/accelerator/portfolio/provenance";
import { resolveAcceleratorSecurityProfile, isSensitiveDocumentSecurityProfile } from "@/lib/accelerator/security-profile";
import { loadAcceleratorPortalContext } from "@/lib/accelerator/update-packet/service";
import { getEngagementFileUrl } from "@/lib/engagement/storage";
import { resolveAcceleratorPortalAccessBySlug } from "@/lib/portal/accelerator-access";
import type { PortalRuntimeFamily } from "@/lib/portal/runtime-family";
import { resolvePublicRuntimeDocumentPolicyState } from "@/lib/public-runtime/contracts/document-policy-state";
import type { PortalAccessMode } from "@/lib/public-runtime/contracts/participant-access-state";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function resolveResourceStoragePath(resource: AcceleratorResourceCard) {
  return readString(resource.storagePath);
}

function resolveResourceThumbnailStoragePath(resource: AcceleratorResourceCard) {
  return readString(resource.thumbnailStoragePath);
}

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
      return { resource, isThumbnail: false as const };
    }

    if (resolveResourceThumbnailStoragePath(resource) === args.storagePath) {
      return { resource, isThumbnail: true as const };
    }
  }

  return null;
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

  const sessionResult = await loadFounderPortalEditingSession({
    db: args.db,
    slug: args.slug,
    user: args.user,
    token: args.token ?? null,
    invite: args.invite ?? null,
    host: args.host ?? null,
  });

  return sessionResult.ok && sessionResult.session.canEdit;
}

function buildSensitiveDocumentDeniedError(scanStatus: string | null) {
  switch (scanStatus) {
    case "pending":
      return "Sensitive document is still being scanned and processed.";
    case "unsupported":
      return "Sensitive document could not be processed safely.";
    case "failed":
    case "malformed":
      return "Sensitive document failed validation and is unavailable.";
    case "quarantined":
      return "Sensitive document has been quarantined and is unavailable.";
    default:
      return "Sensitive document access requires a verified portal owner session.";
  }
}

export async function resolveSecureFounderPortalDocumentAccess(args: {
  db: SupabaseClient;
  slug: string;
  storagePath: string;
  token?: string | null;
  invite?: string | null;
  host?: string | null;
  user?: User | null;
  runtimeFamily?: Extract<PortalRuntimeFamily, "accelerator" | "immigration"> | null;
}) {
  const access = await resolveAcceleratorPortalAccessBySlug({
    slug: args.slug,
    token: args.token ?? null,
    inviteToken: args.invite ?? null,
    hostname: args.host ?? null,
    expectedRuntimeFamily: args.runtimeFamily ?? "accelerator",
  });
  if (!access.ok) {
    return access;
  }

  const allowedPrefix = `engagements/${access.engagement.id}/documents/`;
  if (!args.storagePath.startsWith(allowedPrefix)) {
    return { ok: false as const, status: 404, error: "Document not found." };
  }

  const tenantId = readString(access.engagement.tenant_id);
  if (!tenantId) {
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
  if (!context) {
    return { ok: false as const, status: 404, error: "Document not found." };
  }

  const match = findFounderDocumentResource({
    documents: context.snapshot.acceleratorDataPack.documents,
    storagePath: args.storagePath,
  });
  if (!match) {
    return { ok: false as const, status: 404, error: "Document not found." };
  }

  const productConfig = context.template.productConfig ?? context.snapshot.template.productConfig ?? null;
  const securityProfile = resolveAcceleratorSecurityProfile(productConfig);
  const resource = match.resource;
  const canonicalStoragePath = resolveResourceStoragePath(resource) ?? args.storagePath;
  const fileRef = readString(resource.href) ?? buildFounderPortalDocumentAccessUrl({
    slug: args.slug,
    storagePath: canonicalStoragePath,
    runtimeFamily: args.runtimeFamily ?? null,
  });
  const processingRecord = context.snapshot.portfolioState?.documentProcessing?.[buildPortfolioDocumentProcessingKey(fileRef)] ?? null;
  const policy = resolvePublicRuntimeDocumentPolicyState({
    primary: resource,
    secondary: processingRecord?.policy ?? null,
    fallback: {
      sensitivity: isSensitiveDocumentSecurityProfile(securityProfile) ? "sensitive" : "standard",
      scanStatus: isSensitiveDocumentSecurityProfile(securityProfile)
        ? processingRecord?.status === "ready"
          ? "ready"
          : "pending"
        : "not_required",
      retentionPolicy: isSensitiveDocumentSecurityProfile(securityProfile)
        ? "sensitive_tenant_default"
        : "standard_portal_document",
      retentionExpiresAt: null,
      quarantinedAt: null,
      accessPolicy: isSensitiveDocumentSecurityProfile(securityProfile)
        ? "portal_owner_only"
        : "portal_link_access",
    },
  });

  if (isAcceleratorDocumentRetentionExpired(policy.retentionExpiresAt)) {
    return { ok: false as const, status: 410, error: "Document retention window has expired." };
  }

  if (isSensitiveDocumentSecurityProfile(securityProfile)) {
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

    if (!ownerAccess || policy.accessPolicy === "portal_owner_only" && !ownerAccess) {
      return {
        ok: false as const,
        status: 403,
        error: buildSensitiveDocumentDeniedError(policy.scanStatus),
      };
    }

    if (policy.scanStatus !== "ready") {
      return {
        ok: false as const,
        status: 403,
        error: buildSensitiveDocumentDeniedError(policy.scanStatus),
      };
    }
  }

  const signedUrl = await getEngagementFileUrl(args.db, args.storagePath, 300);

  try {
    await args.db.rpc("insert_engagement_event", {
      p_engagement_id: access.engagement.id,
      p_event_type: "founder_document_accessed",
      p_payload: {
        storagePath: args.storagePath,
        fileRef,
        label: resource.label,
        isThumbnail: match.isThumbnail,
        accessMode: access.accessMode,
        securityProfile,
        sensitivity: policy.sensitivity,
        scanStatus: policy.scanStatus,
        accessPolicy: policy.accessPolicy,
      },
      p_actor_id: access.accessMode === "tenant_member"
        ? access.participant?.userId ?? null
        : null,
      p_actor_type: access.accessMode === "token" ? "client" : "user",
      p_automation_account_id: null,
    });
  } catch (error) {
    console.error("[secure-founder-document-access] failed to record access audit:", error);
  }

  return {
    ok: true as const,
    signedUrl,
  };
}
