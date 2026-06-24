import type {
  AcceleratorPortalIntakeReviewRecord,
  AcceleratorPortalIntakeReviewStatus,
  IntakeReviewRow,
  JsonRecord,
} from "@/lib/accelerator/intake-review-types";

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function normalizeAcceleratorPortalIntakeReviewStatus(
  value: unknown,
): AcceleratorPortalIntakeReviewStatus | null {
  switch (value) {
    case "pending":
    case "approved":
    case "needs_changes":
    case "rejected":
      return value;
    default:
      return null;
  }
}

export function mapAcceleratorPortalIntakeReviewRow(
  row: IntakeReviewRow | null,
): AcceleratorPortalIntakeReviewRecord | null {
  if (!row) return null;
  const status = normalizeAcceleratorPortalIntakeReviewStatus(row.status);
  const tenantId = readString(row.tenant_id);
  const portalId = readString(row.portal_id);
  if (!status || !tenantId || !portalId) {
    return null;
  }

  return {
    id: row.id,
    tenantId,
    portalId,
    status,
    sourceKind: readString(row.source_kind) ?? "airtable_ingestion",
    sourceRecordId: readString(row.source_record_id),
    reviewNote: readString(row.review_note),
    metadata: asRecord(row.metadata_json),
    reviewedBy: readString(row.reviewed_by),
    reviewedAt: readString(row.reviewed_at),
    lastSyncedAt: readString(row.last_synced_at),
    createdAt: readString(row.created_at),
    updatedAt: readString(row.updated_at),
  };
}
