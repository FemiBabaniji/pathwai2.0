import type { SupabaseClient } from "@supabase/supabase-js";
import { loadAcceleratorPortalIntakeReviews } from "@/lib/accelerator/intake-review";
import { loadTenantVertical } from "@/lib/tenant/load-tenant-vertical";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { resolveTenantBySlug } from "@/lib/tenant/resolve";
import {
  asCleanupTenant,
  buildRecordFromRow,
  BFN_DATA_QUALITY_CLEANUP_REASON,
  type BfnDirectoryDataQualityDecision,
  type CleanupTenant,
  type EngagementRow,
} from "./bfn-directory-data-quality-shared";

export type DemoAdminClient = NonNullable<ReturnType<typeof getDemoAdminClient>>;

const DEFAULT_TENANT_SLUG = "bfn-uoft";

export async function requireDemoAdminClient(db?: DemoAdminClient | null) {
  const client = db ?? getDemoAdminClient();
  if (!client) {
    throw new Error("Supabase service role not configured.");
  }

  return client;
}

export async function resolveCleanupTenant(args: {
  db: DemoAdminClient;
  tenantSlug?: string | null;
}) {
  const tenantSlug = (args.tenantSlug ?? "").trim().toLowerCase() || DEFAULT_TENANT_SLUG;
  const tenant = asCleanupTenant(await resolveTenantBySlug(tenantSlug));

  if (!tenant) {
    throw new Error(`Tenant "${tenantSlug}" could not be resolved.`);
  }

  const vertical = await loadTenantVertical(args.db, tenant.id);
  if (vertical !== "accelerator") {
    throw new Error(`Tenant "${tenantSlug}" is not an accelerator tenant.`);
  }

  return tenant;
}

export async function loadCleanupRecords(args: {
  db: DemoAdminClient;
  tenant: CleanupTenant;
}) {
  const { data, error } = await args.db
    .from("engagements")
    .select("id, slug, name, source, phase, updated_at, created_at, portal_state, portal_state_gated")
    .eq("tenant_id", args.tenant.id)
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(error.message || "Failed to load tenant engagements for data-quality cleanup.");
  }

  const rows = (data ?? []) as EngagementRow[];
  const reviews = await loadAcceleratorPortalIntakeReviews({
    db: args.db as SupabaseClient,
    tenantId: args.tenant.id,
    portalIds: rows.map((row) => row.id),
  });
  const reviewByPortalId = new Map(reviews.map((review) => [review.portalId, review.status] as const));

  return rows.map((row) => buildRecordFromRow({
    tenantId: args.tenant.id,
    row,
    intakeReviewStatus: reviewByPortalId.get(row.id) ?? null,
  }));
}

export async function archivePortalForDataQuality(args: {
  db: DemoAdminClient;
  tenant: CleanupTenant;
  decision: BfnDirectoryDataQualityDecision;
}) {
  const { error } = await args.db
    .from("engagements")
    .update({ phase: "archived" })
    .eq("tenant_id", args.tenant.id)
    .eq("id", args.decision.portalId);

  if (error) {
    throw new Error(error.message || `Failed to archive portal ${args.decision.portalId}.`);
  }

  await args.db.from("engagement_phase_transitions").insert({
    engagement_id: args.decision.portalId,
    from_phase: args.decision.phase ?? "published",
    to_phase: "archived",
    transitioned_by: args.tenant.ownerUserId,
    reason: `${BFN_DATA_QUALITY_CLEANUP_REASON}:${args.decision.reason}`,
  });

  await args.db.rpc("insert_engagement_event", {
    p_engagement_id: args.decision.portalId,
    p_event_type: "engagement_archived",
    p_payload: {
      reason: BFN_DATA_QUALITY_CLEANUP_REASON,
      cleanupReason: args.decision.reason,
      canonicalPortalId: args.decision.canonicalPortalId,
      fingerprint: args.decision.fingerprint,
    },
    p_actor_id: args.tenant.ownerUserId,
    p_actor_type: args.tenant.ownerUserId ? "user" : "system",
    p_automation_account_id: null,
  });
}
