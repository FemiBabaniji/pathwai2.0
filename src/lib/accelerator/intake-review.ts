import type { SupabaseClient } from "@supabase/supabase-js";
import { buildRuntimeCacheKey, readThroughRuntimeCache } from "@/lib/server/runtime-cache";
import type { AcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import {
  isMissingSupabaseRelationError,
  warnSupabaseMissingRelation,
} from "@/lib/accelerator/schema-fallback";
import type { TenantPortfolioIndex, TenantPortfolioIndexRecord } from "@/lib/accelerator/tenant-controller/schema";
import {
  mapAcceleratorPortalIntakeReviewRow,
  normalizeAcceleratorPortalIntakeReviewStatus,
  readString,
} from "@/lib/accelerator/intake-review-helpers";
import {
  ACCELERATOR_PORTAL_INTAKE_REVIEW_STATUSES,
  type AcceleratorPortalIntakeReviewRecord,
  type AcceleratorPortalIntakeReviewStatus,
  type IntakeReviewRow,
  type JsonRecord,
} from "@/lib/accelerator/intake-review-types";
export {
  ACCELERATOR_PORTAL_INTAKE_REVIEW_STATUSES,
};
export type {
  AcceleratorPortalIntakeReviewRecord,
  AcceleratorPortalIntakeReviewStatus,
};

type QueryableDb = SupabaseClient;
const ACCELERATOR_INTAKE_REVIEW_TTL_MS = 15 * 1000;
export { normalizeAcceleratorPortalIntakeReviewStatus };

export async function loadAcceleratorPortalIntakeReviews(args: {
  db: QueryableDb;
  tenantId: string;
  portalIds?: readonly string[];
}) {
  const portalIds = [...new Set((args.portalIds ?? []).map((portalId) => portalId.trim()).filter(Boolean))];
  return readThroughRuntimeCache(
    buildRuntimeCacheKey([
      "accelerator-intake-reviews",
      args.tenantId,
      portalIds.sort().join(","),
    ]),
    ACCELERATOR_INTAKE_REVIEW_TTL_MS,
    async () => {
      let query = args.db
        .from("accelerator_portal_intake_reviews")
        .select([
          "id",
          "tenant_id",
          "portal_id",
          "status",
          "source_kind",
          "source_record_id",
          "review_note",
          "metadata_json",
          "reviewed_by",
          "reviewed_at",
          "last_synced_at",
          "created_at",
          "updated_at",
        ].join(", "))
        .eq("tenant_id", args.tenantId);

      if (portalIds.length > 0) {
        query = query.in("portal_id", portalIds);
      }

      const { data, error } = await query.order("updated_at", { ascending: false });

      if (error) {
        if (isMissingSupabaseRelationError(error, "accelerator_portal_intake_reviews")) {
          warnSupabaseMissingRelation({
            error,
            table: "accelerator_portal_intake_reviews",
            fallback: "legacy always-approved intake visibility",
          });
          return [] as AcceleratorPortalIntakeReviewRecord[];
        }

        throw new Error(error.message || "Failed to load accelerator intake reviews.");
      }

      return ((data ?? []) as unknown as IntakeReviewRow[])
        .map((row) => mapAcceleratorPortalIntakeReviewRow(row))
        .filter((row): row is AcceleratorPortalIntakeReviewRecord => Boolean(row));
    },
  );
}

export async function loadAcceleratorPortalIntakeReviewByPortalId(args: {
  db: QueryableDb;
  tenantId: string;
  portalId: string;
}) {
  const rows = await loadAcceleratorPortalIntakeReviews({
    db: args.db,
    tenantId: args.tenantId,
    portalIds: [args.portalId],
  });
  return rows[0] ?? null;
}

export function buildAcceleratorPortalIntakeReviewMap(
  reviews: readonly AcceleratorPortalIntakeReviewRecord[],
) {
  return new Map(reviews.map((review) => [review.portalId, review] as const));
}

export function isAcceleratorPortalApprovedForVisibility(args: {
  settings?: AcceleratorAdminSettings | null;
  intakeReviewStatus?: AcceleratorPortalIntakeReviewStatus | null;
}) {
  if (!args.settings?.reviewBeforePublish) {
    return true;
  }

  // Legacy portals without a durable review row stay visible until they are
  // resynced into the explicit intake-review lifecycle.
  if (!args.intakeReviewStatus) {
    return true;
  }

  return args.intakeReviewStatus === "approved";
}

export function filterAcceleratorRecordsByIntakeReview<T extends {
  intakeReviewStatus?: AcceleratorPortalIntakeReviewStatus | null;
}>(
  records: readonly T[],
  settings?: AcceleratorAdminSettings | null,
) {
  return records.filter((record) => isAcceleratorPortalApprovedForVisibility({
    settings,
    intakeReviewStatus: record.intakeReviewStatus ?? null,
  }));
}

export function applyAcceleratorPortalIntakeReviewsToRecord<T extends TenantPortfolioIndexRecord>(
  record: T,
  intakeReviewByPortalId: ReadonlyMap<string, AcceleratorPortalIntakeReviewRecord>,
) {
  return {
    ...record,
    intakeReviewStatus: intakeReviewByPortalId.get(record.portalId)?.status ?? null,
  } as T;
}

export function applyAcceleratorPortalIntakeReviewsToIndex(
  index: TenantPortfolioIndex,
  reviews: readonly AcceleratorPortalIntakeReviewRecord[],
) {
  const intakeReviewByPortalId = buildAcceleratorPortalIntakeReviewMap(reviews);
  return {
    ...index,
    records: index.records.map((record) => applyAcceleratorPortalIntakeReviewsToRecord(record, intakeReviewByPortalId)),
  } satisfies TenantPortfolioIndex;
}

export async function upsertAcceleratorPortalIntakeReview(args: {
  db: QueryableDb;
  tenantId: string;
  portalId: string;
  status: AcceleratorPortalIntakeReviewStatus;
  actorUserId?: string | null;
  reviewNote?: string | null;
  sourceKind?: string | null;
  sourceRecordId?: string | null;
  lastSyncedAt?: string | null;
  metadata?: JsonRecord;
}) {
  const reviewedAt = args.status === "pending" ? null : new Date().toISOString();
  const { data, error } = await args.db
    .from("accelerator_portal_intake_reviews")
    .upsert({
      tenant_id: args.tenantId,
      portal_id: args.portalId,
      status: args.status,
      source_kind: readString(args.sourceKind) ?? "airtable_ingestion",
      source_record_id: readString(args.sourceRecordId),
      review_note: readString(args.reviewNote),
      metadata_json: args.metadata ?? {},
      reviewed_by: args.status === "pending" ? null : args.actorUserId ?? null,
      reviewed_at: reviewedAt,
      last_synced_at: args.lastSyncedAt ?? null,
    }, {
      onConflict: "tenant_id,portal_id",
    })
    .select([
      "id",
      "tenant_id",
      "portal_id",
      "status",
      "source_kind",
      "source_record_id",
      "review_note",
      "metadata_json",
      "reviewed_by",
      "reviewed_at",
      "last_synced_at",
      "created_at",
      "updated_at",
    ].join(", "))
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to save accelerator intake review.");
  }

  const row = mapAcceleratorPortalIntakeReviewRow(data as unknown as IntakeReviewRow);
  if (!row) {
    throw new Error("Failed to normalize accelerator intake review.");
  }

  return row;
}
