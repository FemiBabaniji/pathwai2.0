export type JsonRecord = Record<string, unknown>;

export const ACCELERATOR_PORTAL_INTAKE_REVIEW_STATUSES = [
  "pending",
  "approved",
  "needs_changes",
  "rejected",
] as const;

export type AcceleratorPortalIntakeReviewStatus =
  typeof ACCELERATOR_PORTAL_INTAKE_REVIEW_STATUSES[number];

export type AcceleratorPortalIntakeReviewRecord = {
  id: string;
  tenantId: string;
  portalId: string;
  status: AcceleratorPortalIntakeReviewStatus;
  sourceKind: string;
  sourceRecordId: string | null;
  reviewNote: string | null;
  metadata: JsonRecord;
  reviewedBy: string | null;
  reviewedAt: string | null;
  lastSyncedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type IntakeReviewRow = {
  id: string;
  tenant_id: string;
  portal_id: string;
  status: string;
  source_kind?: string | null;
  source_record_id?: string | null;
  review_note?: string | null;
  metadata_json?: unknown;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  last_synced_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};
