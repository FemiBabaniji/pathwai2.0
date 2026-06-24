import type { SupabaseClient } from "@supabase/supabase-js";
import {
  syncAcceleratorTenantProjectionsNow,
  type SyncAcceleratorTenantProjectionsNowResult,
} from "@/lib/accelerator/background-jobs/sync-tenant-projections";
import {
  groupAcceleratorDiscoveryIdentityCandidates,
} from "@/lib/accelerator/discovery-identity";
import {
  archivePortalForDataQuality,
  loadCleanupRecords,
  requireDemoAdminClient,
  resolveCleanupTenant,
  type DemoAdminClient,
} from "./bfn-directory-data-quality-operations";
import {
  buildDecision,
  BFN_DATA_QUALITY_CLEANUP_EVENT_TYPE,
  BFN_DATA_QUALITY_CLEANUP_REASON,
  isArchivedRecord,
  isDemoRecord,
  isPlaceholderRecord,
  isSoraHealthRecord,
  type BfnDirectoryDataQualityDecision,
  type BfnDirectoryDataQualityPreview,
  type BfnDirectoryDataQualityRecord,
} from "./bfn-directory-data-quality-shared";

export {
  BFN_DATA_QUALITY_CLEANUP_EVENT_TYPE,
  BFN_DATA_QUALITY_CLEANUP_REASON,
} from "./bfn-directory-data-quality-shared";
export type {
  BfnDirectoryDataQualityDecision,
  BfnDirectoryDataQualityDecisionAction,
  BfnDirectoryDataQualityPreview,
  BfnDirectoryDataQualityRecord,
  CleanupTenant,
} from "./bfn-directory-data-quality-shared";

export type BfnDirectoryDataQualityApplyResult = BfnDirectoryDataQualityPreview & {
  archivedPortalIds: string[];
  sync: SyncAcceleratorTenantProjectionsNowResult | null;
};

export function planBfnDirectoryDataQualityCleanup(
  records: readonly BfnDirectoryDataQualityRecord[],
) {
  const decisionsByPortalId = new Map<string, BfnDirectoryDataQualityDecision>();
  const duplicateCandidates = records.filter((record) => !isArchivedRecord(record) && !isPlaceholderRecord(record) && !isSoraHealthRecord(record));
  const duplicateGroups = groupAcceleratorDiscoveryIdentityCandidates(duplicateCandidates, (record) => ({
    portalId: record.portalId,
    founderName: record.founderName,
    startupName: record.startupName,
    portalSource: record.portalSource ?? null,
    intakeReviewStatus: record.intakeReviewStatus ?? null,
    updatedAt: record.updatedAt,
    publishedAt: record.createdAt ?? record.publishedAt,
  }));

  for (const record of records) {
    if (isArchivedRecord(record)) {
      decisionsByPortalId.set(record.portalId, buildDecision({
        record,
        action: "skip",
        reason: "already_archived",
      }));
      continue;
    }

    if (isDemoRecord(record)) {
      decisionsByPortalId.set(record.portalId, buildDecision({
        record,
        action: "skip",
        reason: "demo_seed_record",
      }));
      continue;
    }

    if (isPlaceholderRecord(record)) {
      decisionsByPortalId.set(record.portalId, buildDecision({
        record,
        action: "archive",
        reason: "placeholder_identity",
      }));
      continue;
    }

    if (isSoraHealthRecord(record)) {
      decisionsByPortalId.set(record.portalId, buildDecision({
        record,
        action: "archive",
        reason: "sora_test_record",
      }));
    }
  }

  for (const group of duplicateGroups) {
    const canonicalPortalId = group.keep.portalId;

    for (const record of group.items) {
      if (decisionsByPortalId.has(record.portalId)) {
        continue;
      }

      if (group.items.length === 1) {
        decisionsByPortalId.set(record.portalId, buildDecision({
          record,
          action: "keep",
          reason: "unique_identity",
          canonicalPortalId,
        }));
        continue;
      }

      if (record.portalId === canonicalPortalId) {
        decisionsByPortalId.set(record.portalId, buildDecision({
          record,
          action: "keep",
          reason: "canonical_duplicate",
          canonicalPortalId,
        }));
        continue;
      }

      if (isDemoRecord(record)) {
        decisionsByPortalId.set(record.portalId, buildDecision({
          record,
          action: "skip",
          reason: "demo_seed_record",
          canonicalPortalId,
        }));
        continue;
      }

      decisionsByPortalId.set(record.portalId, buildDecision({
        record,
        action: "archive",
        reason: "duplicate_identity",
        canonicalPortalId,
      }));
    }
  }

  return records.map((record) => (
    decisionsByPortalId.get(record.portalId)
    ?? buildDecision({
      record,
      action: "keep",
      reason: "unique_identity",
    })
  ));
}

export async function previewBfnDirectoryDataQualityCleanup(args?: {
  db?: DemoAdminClient | null;
  tenantSlug?: string | null;
}) : Promise<BfnDirectoryDataQualityPreview> {
  const db = await requireDemoAdminClient(args?.db);
  const tenant = await resolveCleanupTenant({
    db,
    tenantSlug: args?.tenantSlug,
  });
  const records = await loadCleanupRecords({
    db,
    tenant,
  });
  const decisions = planBfnDirectoryDataQualityCleanup(records);

  return {
    tenant,
    records,
    decisions,
  };
}
export async function applyBfnDirectoryDataQualityCleanup(args?: {
  db?: DemoAdminClient | null;
  tenantSlug?: string | null;
}) : Promise<BfnDirectoryDataQualityApplyResult> {
  const preview = await previewBfnDirectoryDataQualityCleanup(args);
  const db = await requireDemoAdminClient(args?.db);
  const archiveDecisions = preview.decisions.filter((decision) => decision.action === "archive");

  for (const decision of archiveDecisions) {
    await archivePortalForDataQuality({
      db,
      tenant: preview.tenant,
      decision,
    });
  }

  const sync = archiveDecisions.length > 0
    ? await syncAcceleratorTenantProjectionsNow({
        db: db as SupabaseClient,
        tenantId: preview.tenant.id,
        reason: BFN_DATA_QUALITY_CLEANUP_REASON,
        triggerEventType: BFN_DATA_QUALITY_CLEANUP_EVENT_TYPE,
      })
    : null;

  return {
    ...preview,
    archivedPortalIds: archiveDecisions.map((decision) => decision.portalId),
    sync,
  };
}
