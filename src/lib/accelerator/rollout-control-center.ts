import type { SupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";
import { loadPersistedTenantAnalyticsHealthSnapshot } from "@/lib/accelerator/background-jobs/tenant-analytics-health-snapshots";
import { loadAirtableFounderIntakeSummary } from "@/lib/accelerator/airtable-founder-intake-summary";
import { buildTenantRolloutHealthSummary, loadOperatorAutomationRules, loadTenantRolloutEvaluation } from "@/lib/accelerator/rollout-experiments";
import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import { buildRuntimeCacheKey, readThroughRuntimeCache } from "@/lib/server/runtime-cache";

const ROLLOUT_CONTROL_CENTER_TTL_MS = 15 * 1000;

type QueryableDb = SupabaseClient;
type RolloutSummary = NonNullable<OperatorWorkspaceSnapshot["rolloutSummary"]>;

async function loadTenantHostname(args: {
  db: QueryableDb;
  tenantId: string;
}) {
  const { data, error } = await args.db
    .from("tenant_domains")
    .select("hostname")
    .eq("tenant_id", args.tenantId)
    .eq("is_primary", true)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load tenant hostname for rollout controls.");
  }

  return typeof data?.hostname === "string" && data.hostname.trim().length > 0
    ? data.hostname.trim()
    : null;
}

async function buildRolloutControlCenterSummary(args: {
  db: QueryableDb;
  tenantId: string;
  tenantSlug: string;
}) : Promise<RolloutSummary> {
  const [analyticsSnapshot, rollout, automationRules, tenantHostname] = await Promise.all([
    loadPersistedTenantAnalyticsHealthSnapshot({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadTenantRolloutEvaluation({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadOperatorAutomationRules({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadTenantHostname({
      db: args.db,
      tenantId: args.tenantId,
    }),
  ]);

  const airtableFounderIntake = await loadAirtableFounderIntakeSummary({
    db: args.db,
    tenantHostname,
    tenantId: args.tenantId,
    tenantSlug: args.tenantSlug,
  });

  return {
    rollout,
    automationRules,
    health: buildTenantRolloutHealthSummary({
      snapshot: analyticsSnapshot,
      rollout,
    }),
    airtableFounderIntake,
  };
}

export const loadAcceleratorRolloutControlCenterSummary = cache(async (args: {
  db: QueryableDb;
  tenantId: string;
  tenantSlug: string;
}) => readThroughRuntimeCache(
  buildRuntimeCacheKey(["accelerator-rollout-control-center", args.tenantId]),
  ROLLOUT_CONTROL_CENTER_TTL_MS,
  () => buildRolloutControlCenterSummary(args),
));
