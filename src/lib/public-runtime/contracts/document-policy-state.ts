import {
  readAcceleratorDocumentAccessPolicy,
  readAcceleratorDocumentRetentionPolicy,
  readAcceleratorDocumentScanStatus,
  readAcceleratorDocumentSensitivity,
  type AcceleratorDocumentAccessPolicy,
  type AcceleratorDocumentRetentionPolicy,
  type AcceleratorDocumentScanStatus,
  type AcceleratorDocumentSensitivity,
} from "@/lib/accelerator/document-metadata";

export type PublicRuntimeDocumentPolicyState = {
  sensitivity: AcceleratorDocumentSensitivity;
  scanStatus: AcceleratorDocumentScanStatus;
  retentionPolicy: AcceleratorDocumentRetentionPolicy;
  retentionExpiresAt: string | null;
  quarantinedAt: string | null;
  accessPolicy: AcceleratorDocumentAccessPolicy;
};

type DocumentPolicyStateLike = {
  sensitivity?: unknown;
  scanStatus?: unknown;
  scan_status?: unknown;
  retentionPolicy?: unknown;
  retention_policy?: unknown;
  retentionExpiresAt?: unknown;
  retention_expires_at?: unknown;
  quarantinedAt?: unknown;
  quarantined_at?: unknown;
  accessPolicy?: unknown;
  access_policy?: unknown;
};

function readOptionalString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function readPublicRuntimeDocumentPolicyPatch(
  value: DocumentPolicyStateLike | null | undefined,
): Partial<PublicRuntimeDocumentPolicyState> {
  if (!value) {
    return {};
  }

  return {
    sensitivity: readAcceleratorDocumentSensitivity(value.sensitivity) ?? undefined,
    scanStatus: readAcceleratorDocumentScanStatus(value.scanStatus ?? value.scan_status) ?? undefined,
    retentionPolicy: readAcceleratorDocumentRetentionPolicy(value.retentionPolicy ?? value.retention_policy) ?? undefined,
    retentionExpiresAt: readOptionalString(value.retentionExpiresAt ?? value.retention_expires_at),
    quarantinedAt: readOptionalString(value.quarantinedAt ?? value.quarantined_at),
    accessPolicy: readAcceleratorDocumentAccessPolicy(value.accessPolicy ?? value.access_policy) ?? undefined,
  };
}

export function normalizePublicRuntimeDocumentPolicyState(
  value: DocumentPolicyStateLike | null | undefined,
): PublicRuntimeDocumentPolicyState | null {
  const patch = readPublicRuntimeDocumentPolicyPatch(value);
  if (!patch.sensitivity || !patch.scanStatus || !patch.retentionPolicy || !patch.accessPolicy) {
    return null;
  }

  return {
    sensitivity: patch.sensitivity,
    scanStatus: patch.scanStatus,
    retentionPolicy: patch.retentionPolicy,
    retentionExpiresAt: patch.retentionExpiresAt ?? null,
    quarantinedAt: patch.quarantinedAt ?? null,
    accessPolicy: patch.accessPolicy,
  };
}

export function serializePublicRuntimeDocumentPolicyState(
  policy: PublicRuntimeDocumentPolicyState | null | undefined,
) {
  if (!policy) {
    return {
      sensitivity: null,
      scanStatus: null,
      retentionPolicy: null,
      retentionExpiresAt: null,
      quarantinedAt: null,
      accessPolicy: null,
    };
  }

  return {
    sensitivity: policy.sensitivity,
    scanStatus: policy.scanStatus,
    retentionPolicy: policy.retentionPolicy,
    retentionExpiresAt: policy.retentionExpiresAt,
    quarantinedAt: policy.quarantinedAt,
    accessPolicy: policy.accessPolicy,
  };
}

export function resolvePublicRuntimeDocumentPolicyState(args: {
  primary?: DocumentPolicyStateLike | null;
  secondary?: DocumentPolicyStateLike | null;
  fallback: PublicRuntimeDocumentPolicyState;
}): PublicRuntimeDocumentPolicyState {
  const primary = readPublicRuntimeDocumentPolicyPatch(args.primary);
  const secondary = readPublicRuntimeDocumentPolicyPatch(args.secondary);

  return {
    sensitivity: primary?.sensitivity ?? secondary?.sensitivity ?? args.fallback.sensitivity,
    scanStatus: primary?.scanStatus ?? secondary?.scanStatus ?? args.fallback.scanStatus,
    retentionPolicy: primary?.retentionPolicy ?? secondary?.retentionPolicy ?? args.fallback.retentionPolicy,
    retentionExpiresAt: primary?.retentionExpiresAt ?? secondary?.retentionExpiresAt ?? args.fallback.retentionExpiresAt,
    quarantinedAt: primary?.quarantinedAt ?? secondary?.quarantinedAt ?? args.fallback.quarantinedAt,
    accessPolicy: primary?.accessPolicy ?? secondary?.accessPolicy ?? args.fallback.accessPolicy,
  };
}
