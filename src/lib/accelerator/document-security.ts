import type { FounderDocumentClassification } from "@/lib/accelerator/founder-document-classification";
import type {
  AcceleratorDocumentAccessPolicy,
  AcceleratorDocumentRetentionPolicy,
  AcceleratorDocumentScanStatus,
  AcceleratorDocumentSensitivity,
} from "@/lib/accelerator/document-metadata";
import type { AcceleratorTenantSecurityProfile } from "@/lib/accelerator/productization";
import { isSensitiveDocumentSecurityProfile } from "@/lib/accelerator/security-profile";
import type { PublicRuntimeDocumentPolicyState } from "@/lib/public-runtime/contracts/document-policy-state";

const SENSITIVE_UPLOAD_EXTENSIONS = new Set([
  "pdf",
  "png",
  "jpg",
  "jpeg",
  "webp",
]);

const SENSITIVE_UPLOAD_MIME_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
]);

const SENSITIVE_UPLOAD_MAX_BYTES = 25 * 1024 * 1024;

const IMMIGRATION_IDENTITY_CLASSIFICATIONS = new Set<FounderDocumentClassification>([
  "passport",
  "police_certificate",
  "id_document",
]);

function readFileExtension(fileName: string) {
  const normalized = fileName.trim().toLowerCase();
  const lastDot = normalized.lastIndexOf(".");
  return lastDot >= 0 ? normalized.slice(lastDot + 1) : "";
}

function addDaysIso(at: string, days: number) {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return null;
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString();
}

export function isImmigrationSensitiveDocumentClassification(
  classification: FounderDocumentClassification | null | undefined,
) {
  return Boolean(classification && (
    IMMIGRATION_IDENTITY_CLASSIFICATIONS.has(classification)
    || classification === "financial_proof"
    || classification === "immigration_form"
  ));
}

export function validateAcceleratorDocumentUpload(args: {
  securityProfile: AcceleratorTenantSecurityProfile;
  fileName: string;
  mimeType?: string | null;
  fileSize: number;
  existingLabels?: readonly string[];
}) {
  if (!isSensitiveDocumentSecurityProfile(args.securityProfile)) {
    return { ok: true as const };
  }

  const extension = readFileExtension(args.fileName);
  const mimeType = (args.mimeType ?? "").trim().toLowerCase();
  if (!SENSITIVE_UPLOAD_EXTENSIONS.has(extension) || !SENSITIVE_UPLOAD_MIME_TYPES.has(mimeType)) {
    return {
      ok: false as const,
      status: 400,
      error: "Sensitive-document tenants only allow PDF, PNG, JPG, JPEG, or WEBP uploads.",
    };
  }

  if (args.fileSize > SENSITIVE_UPLOAD_MAX_BYTES) {
    return {
      ok: false as const,
      status: 400,
      error: "Sensitive-document uploads must be 25 MB or smaller.",
    };
  }

  const existing = new Set((args.existingLabels ?? []).map((label) => label.trim().toLowerCase()).filter(Boolean));
  if (existing.has(args.fileName.trim().toLowerCase())) {
    return {
      ok: false as const,
      status: 409,
      error: "A document with this filename is already on file for this portal.",
    };
  }

  return { ok: true as const };
}

export function buildAcceleratorDocumentSecurityMetadata(args: {
  securityProfile: AcceleratorTenantSecurityProfile;
  classification: FounderDocumentClassification | null;
  at: string;
}): PublicRuntimeDocumentPolicyState {
  if (!isSensitiveDocumentSecurityProfile(args.securityProfile)) {
    return {
      sensitivity: "standard" as AcceleratorDocumentSensitivity,
      scanStatus: "not_required" as AcceleratorDocumentScanStatus,
      retentionPolicy: "standard_portal_document" as AcceleratorDocumentRetentionPolicy,
      retentionExpiresAt: null,
      quarantinedAt: null,
      accessPolicy: "portal_link_access" as AcceleratorDocumentAccessPolicy,
    };
  }

  const retentionPolicy: AcceleratorDocumentRetentionPolicy = IMMIGRATION_IDENTITY_CLASSIFICATIONS.has(
    args.classification ?? "supporting_document",
  )
    ? "immigration_identity_record"
    : args.classification === "financial_proof"
      ? "immigration_financial_record"
      : args.classification === "immigration_form"
        ? "immigration_case_record"
        : "sensitive_tenant_default";

  return {
    sensitivity: "sensitive" as AcceleratorDocumentSensitivity,
    scanStatus: "pending" as AcceleratorDocumentScanStatus,
    retentionPolicy,
    retentionExpiresAt: addDaysIso(args.at, 730),
    quarantinedAt: null,
    accessPolicy: "portal_owner_only" as AcceleratorDocumentAccessPolicy,
  };
}

export function deriveProcessedDocumentScanStatus(args: {
  securityProfile: AcceleratorTenantSecurityProfile;
  status: "pending" | "processing" | "ready" | "unsupported" | "error";
  currentScanStatus?: AcceleratorDocumentScanStatus | null;
}) : AcceleratorDocumentScanStatus {
  if (!isSensitiveDocumentSecurityProfile(args.securityProfile)) {
    return "not_required";
  }

  switch (args.status) {
    case "ready":
      return "ready";
    case "unsupported":
      return "unsupported";
    case "error":
      return args.currentScanStatus === "malformed" || args.currentScanStatus === "quarantined"
        ? args.currentScanStatus
        : "failed";
    case "processing":
    case "pending":
    default:
      return "pending";
  }
}

export function isAcceleratorDocumentRetentionExpired(retentionExpiresAt?: string | null) {
  if (!retentionExpiresAt) return false;
  const expiresAt = new Date(retentionExpiresAt).getTime();
  if (Number.isNaN(expiresAt)) return false;
  return expiresAt < Date.now();
}
