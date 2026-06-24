import type { AcceleratorTenantSecurityProfile } from "@/lib/accelerator/productization";
import { isAcceleratorDocumentRetentionExpired, isImmigrationSensitiveDocumentClassification } from "@/lib/portal-system/document-security";
import { isSensitiveDocumentSecurityProfile } from "@/lib/portal-system/security-profile";
import type { FounderDocumentClassification } from "@/lib/immigration/founder-document-classification";
import { readPublicRuntimeDocumentPolicyPatch, resolvePublicRuntimeDocumentPolicyState, type PublicRuntimeDocumentPolicyState } from "@/lib/public-runtime/contracts/document-policy-state";

export const IMMIGRATION_SENSITIVE_DOCUMENT_SIGNED_URL_TTL_SECONDS = 60;
export const STANDARD_PUBLIC_DOCUMENT_SIGNED_URL_TTL_SECONDS = 300;

function addDaysIso(at: string, days: number) {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return null;
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString();
}

export function isImmigrationSensitiveDocument(args: { classification?: FounderDocumentClassification | null; policy?: Pick<PublicRuntimeDocumentPolicyState, "sensitivity"> | null }) {
  if (args.policy?.sensitivity === "sensitive") {
    return true;
  }

  return isImmigrationSensitiveDocumentClassification(args.classification ?? null);
}

export function buildImmigrationDocumentFallbackPolicy(args: { securityProfile: AcceleratorTenantSecurityProfile; classification: FounderDocumentClassification | null; at: string }): PublicRuntimeDocumentPolicyState {
  if (!isSensitiveDocumentSecurityProfile(args.securityProfile)) {
    return {
      sensitivity: "standard",
      scanStatus: "not_required",
      retentionPolicy: "standard_portal_document",
      retentionExpiresAt: null,
      quarantinedAt: null,
      accessPolicy: "portal_link_access",
    };
  }

  const retentionPolicy = isImmigrationSensitiveDocumentClassification(args.classification)
    ? "immigration_identity_record"
    : args.classification === "financial_proof"
      ? "immigration_financial_record"
      : args.classification === "immigration_form"
        ? "immigration_case_record"
        : "sensitive_tenant_default";

  return {
    sensitivity: "sensitive",
    scanStatus: "pending",
    retentionPolicy,
    retentionExpiresAt: addDaysIso(args.at, 730),
    quarantinedAt: null,
    accessPolicy: "portal_owner_only",
  };
}

export function resolveImmigrationDocumentPolicyState(args: { securityProfile: AcceleratorTenantSecurityProfile; classification: FounderDocumentClassification | null; at: string; primary?: Record<string, unknown> | null; secondary?: Record<string, unknown> | null }) {
  return resolvePublicRuntimeDocumentPolicyState({
    primary: args.primary ?? null,
    secondary: args.secondary ?? null,
    fallback: buildImmigrationDocumentFallbackPolicy({
      securityProfile: args.securityProfile,
      classification: args.classification,
      at: args.at,
    }),
  });
}

export function hasExplicitImmigrationSensitiveDocumentPolicy(args: { primary?: Record<string, unknown> | null; secondary?: Record<string, unknown> | null }) {
  const primary = readPublicRuntimeDocumentPolicyPatch(args.primary ?? null);
  const secondary = readPublicRuntimeDocumentPolicyPatch(args.secondary ?? null);

  const sensitivity = primary.sensitivity ?? secondary.sensitivity ?? null;
  const scanStatus = primary.scanStatus ?? secondary.scanStatus ?? null;
  const retentionPolicy = primary.retentionPolicy ?? secondary.retentionPolicy ?? null;
  const retentionExpiresAt = primary.retentionExpiresAt ?? secondary.retentionExpiresAt ?? null;
  const accessPolicy = primary.accessPolicy ?? secondary.accessPolicy ?? null;

  return Boolean(sensitivity && scanStatus && retentionPolicy && retentionExpiresAt && accessPolicy);
}

function buildSensitiveDocumentDeniedError(scanStatus: PublicRuntimeDocumentPolicyState["scanStatus"]) {
  switch (scanStatus) {
    case "pending":
      return "Sensitive immigration document is still being scanned and processed.";
    case "unsupported":
      return "Sensitive immigration document could not be processed safely.";
    case "failed":
    case "malformed":
      return "Sensitive immigration document failed validation and is unavailable.";
    case "quarantined":
      return "Sensitive immigration document has been quarantined and is unavailable.";
    default:
      return "Sensitive immigration document access requires a verified portal owner session.";
  }
}

export type ImmigrationDocumentAccessPolicyResult =
  | {
      ok: true; signedUrlTtlSeconds: number; sensitive: boolean; policy: PublicRuntimeDocumentPolicyState;
    }
  | {
      ok: false; status: number; error: string;
      reason: "retention_expired" | "retention_missing" | "owner_access_required" | "sensitivity_policy_mismatch" | "access_policy_violation" | "quarantined" | "scan_incomplete";
      sensitive: boolean; policy: PublicRuntimeDocumentPolicyState;
    };

export function evaluateImmigrationDocumentAccessPolicy(args: {
  classification: FounderDocumentClassification | null;
  policy: PublicRuntimeDocumentPolicyState;
  hasOwnerAccess: boolean;
}): ImmigrationDocumentAccessPolicyResult {
  const sensitive = isImmigrationSensitiveDocument({
    classification: args.classification,
    policy: args.policy,
  });

  if (!sensitive) {
    return {
      ok: true,
      signedUrlTtlSeconds: STANDARD_PUBLIC_DOCUMENT_SIGNED_URL_TTL_SECONDS,
      sensitive: false,
      policy: args.policy,
    };
  }

  if (args.policy.sensitivity !== "sensitive") {
    return {
      ok: false,
      status: 403,
      error: "Sensitive immigration document policy is incomplete.",
      reason: "sensitivity_policy_mismatch",
      sensitive: true,
      policy: args.policy,
    };
  }

  if (!args.policy.retentionExpiresAt) {
    return {
      ok: false,
      status: 403,
      error: "Sensitive immigration document retention policy is incomplete.",
      reason: "retention_missing",
      sensitive: true,
      policy: args.policy,
    };
  }

  if (isAcceleratorDocumentRetentionExpired(args.policy.retentionExpiresAt)) {
    return {
      ok: false,
      status: 410,
      error: "Document retention window has expired.",
      reason: "retention_expired",
      sensitive: true,
      policy: args.policy,
    };
  }

  if (!args.hasOwnerAccess) {
    return {
      ok: false,
      status: 403,
      error: buildSensitiveDocumentDeniedError(args.policy.scanStatus),
      reason: "owner_access_required",
      sensitive: true,
      policy: args.policy,
    };
  }

  if (args.policy.accessPolicy !== "portal_owner_only") {
    return {
      ok: false,
      status: 403,
      error: "Sensitive immigration document access policy is unsafe.",
      reason: "access_policy_violation",
      sensitive: true,
      policy: args.policy,
    };
  }

  if (args.policy.quarantinedAt || args.policy.scanStatus === "quarantined") {
    return {
      ok: false,
      status: 403,
      error: buildSensitiveDocumentDeniedError("quarantined"),
      reason: "quarantined",
      sensitive: true,
      policy: args.policy,
    };
  }

  if (args.policy.scanStatus !== "ready") {
    return {
      ok: false,
      status: 403,
      error: buildSensitiveDocumentDeniedError(args.policy.scanStatus),
      reason: "scan_incomplete",
      sensitive: true,
      policy: args.policy,
    };
  }

  return {
    ok: true,
    signedUrlTtlSeconds: IMMIGRATION_SENSITIVE_DOCUMENT_SIGNED_URL_TTL_SECONDS,
    sensitive: true,
    policy: args.policy,
  };
}

export type ImmigrationDocumentMutationContext = { tenantId: string; portalId: string; actorId: string; purpose: string; resourceId: string };

export function assertImmigrationDocumentMutationContext(
  args: Partial<ImmigrationDocumentMutationContext>,
): ImmigrationDocumentMutationContext {
  if (!args.tenantId) {
    throw new Error("Document mutation requires tenantId.");
  }
  if (!args.portalId) {
    throw new Error("Document mutation requires portalId.");
  }
  if (!args.actorId) {
    throw new Error("Document mutation requires actorId.");
  }
  if (!args.purpose) {
    throw new Error("Document mutation requires purpose.");
  }
  if (!args.resourceId) {
    throw new Error("Document mutation requires resourceId.");
  }

  return {
    tenantId: args.tenantId,
    portalId: args.portalId,
    actorId: args.actorId,
    purpose: args.purpose,
    resourceId: args.resourceId,
  };
}
