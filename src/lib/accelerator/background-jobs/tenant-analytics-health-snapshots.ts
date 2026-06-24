import type { SupabaseClient } from "@supabase/supabase-js";
import type { AnalyticsHealthSnapshot } from "@/lib/accelerator/analytics-health";
import {
  isMissingSupabaseRelationError,
  warnSupabaseMissingRelation,
} from "@/lib/accelerator/schema-fallback";

type AnalyticsHealthSnapshotRow = {
  tenant_id: string;
  definition_version?: string | null;
  snapshot_json?: unknown;
  generated_at?: string | null;
  refreshed_at?: string | null;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function isAnalyticsHealthSnapshot(value: unknown): value is AnalyticsHealthSnapshot {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  if (!record.tenant || typeof record.tenant !== "object" || Array.isArray(record.tenant)) return false;
  if (!record.metrics || typeof record.metrics !== "object" || Array.isArray(record.metrics)) return false;
  return typeof record.generatedAt === "string";
}

function mapSnapshotRow(row: AnalyticsHealthSnapshotRow | null) {
  if (!row || !isAnalyticsHealthSnapshot(row.snapshot_json)) {
    return null;
  }

  return {
    ...row.snapshot_json,
    definitionVersion: readString(row.definition_version) ?? row.snapshot_json.definitionVersion,
    generatedAt: readString(row.generated_at) ?? row.snapshot_json.generatedAt,
  } satisfies AnalyticsHealthSnapshot;
}

export async function loadPersistedTenantAnalyticsHealthSnapshot(args: {
  db: SupabaseClient;
  tenantId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_tenant_analytics_health_snapshots")
    .select("tenant_id, definition_version, snapshot_json, generated_at, refreshed_at")
    .eq("tenant_id", args.tenantId)
    .maybeSingle();

  if (error) {
    if (isMissingSupabaseRelationError(error, "accelerator_tenant_analytics_health_snapshots")) {
      warnSupabaseMissingRelation({
        error,
        table: "accelerator_tenant_analytics_health_snapshots",
        fallback: "live analytics summary derived from the workspace snapshot",
      });
      return null;
    }

    throw new Error(error.message || "Failed to load accelerator analytics-health snapshot");
  }

  return mapSnapshotRow((data as AnalyticsHealthSnapshotRow | null) ?? null);
}

export async function persistTenantAnalyticsHealthSnapshot(args: {
  db: SupabaseClient;
  snapshot: AnalyticsHealthSnapshot;
  reason?: string | null;
  triggerEventType?: string | null;
  portalId?: string | null;
}) {
  const refreshedAt = new Date().toISOString();
  const { error } = await args.db
    .from("accelerator_tenant_analytics_health_snapshots")
    .upsert({
      tenant_id: args.snapshot.tenant.id,
      tenant_slug: args.snapshot.tenant.slug,
      tenant_name: args.snapshot.tenant.name,
      definition_version: args.snapshot.definitionVersion,
      generated_at: args.snapshot.generatedAt,
      refreshed_at: refreshedAt,
      active_portal_count: args.snapshot.founderProfiles.length,
      network_ready_count: args.snapshot.founderProfiles.filter((profile) => profile.strongNetworkingProfile).length,
      stale_profile_count: args.snapshot.founderProfiles.filter((profile) => profile.stale).length,
      low_signal_profile_count: args.snapshot.founderProfiles.filter((profile) => profile.lowSignal).length,
      overall_health_score: args.snapshot.tenantHealthScore.overall,
      snapshot_json: args.snapshot,
      last_reason: args.reason ?? null,
      last_trigger_event_type: args.triggerEventType ?? null,
      last_portal_id: args.portalId ?? null,
    }, {
      onConflict: "tenant_id",
    });

  if (error) {
    throw new Error(error.message || "Failed to persist accelerator analytics-health snapshot");
  }

  return {
    refreshedAt,
    generatedAt: args.snapshot.generatedAt,
    overallHealthScore: args.snapshot.tenantHealthScore.overall,
    founderProfileCount: args.snapshot.founderProfiles.length,
  };
}
