import type { SupabaseClient } from "@supabase/supabase-js";
import {
  isMissingSupabaseRelationError,
  warnSupabaseMissingRelation,
} from "@/lib/accelerator/schema-fallback";
import type {
  NetworkingFeatureFlag,
  TenantRolloutConfig,
  TenantRolloutEvaluation,
} from "./schema";
import {
  applyFeatureEvaluations,
  buildDefaultTenantRolloutConfig,
  compareFeatureKeys,
  mapTenantRolloutControlRow,
  normalizeNetworkingFeatureFlag,
  normalizePlatformOverrideFeatureKey,
  readString,
  type TenantPlatformFeatureOverrideRow,
  type TenantRolloutControlRow,
} from "./tenant-rollout-helpers";
export {
  buildDefaultTenantRolloutConfig,
  normalizeNetworkingFeatureFlag,
  normalizeTenantRolloutState,
} from "./tenant-rollout-helpers";

export async function loadTenantRolloutConfig(args: {
  db: SupabaseClient;
  tenantId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_tenant_rollout_controls")
    .select("tenant_id, rollout_state, enabled_feature_keys, paused_feature_keys, experiment_controls_json, metadata_json, updated_by, updated_at, created_at")
    .eq("tenant_id", args.tenantId)
    .maybeSingle();

  if (error) {
    if (isMissingSupabaseRelationError(error, "accelerator_tenant_rollout_controls")) {
      warnSupabaseMissingRelation({
        error,
        table: "accelerator_tenant_rollout_controls",
        fallback: "default tenant rollout config",
      });
      return buildDefaultTenantRolloutConfig(args.tenantId);
    }

    throw new Error(error.message || "Failed to load accelerator tenant rollout config");
  }

  return mapTenantRolloutControlRow((data as TenantRolloutControlRow | null) ?? null, args.tenantId);
}

export async function loadTenantPlatformFeatureOverrides(args: {
  db: SupabaseClient;
  tenantId: string;
}) {
  const { data, error } = await args.db
    .from("tenant_admin_feature_overrides")
    .select("feature_key, enabled, reason, updated_at")
    .eq("tenant_id", args.tenantId);

  if (error) {
    if (isMissingSupabaseRelationError(error, "tenant_admin_feature_overrides")) {
      warnSupabaseMissingRelation({
        error,
        table: "tenant_admin_feature_overrides",
        fallback: "empty platform feature overrides",
      });
      return new Map<NetworkingFeatureFlag, boolean>();
    }

    throw new Error(error.message || "Failed to load tenant platform feature overrides");
  }

  const overrides = new Map<NetworkingFeatureFlag, boolean>();

  for (const row of (data ?? []) as TenantPlatformFeatureOverrideRow[]) {
    const featureKey = readString(row.feature_key);
    if (!featureKey) continue;
    const normalizedFeatureKey = normalizeNetworkingFeatureFlag(
      normalizePlatformOverrideFeatureKey(featureKey),
    );
    if (!normalizedFeatureKey) continue;
    overrides.set(normalizedFeatureKey, Boolean(row.enabled));
  }

  return overrides;
}

export async function loadTenantRolloutEvaluation(args: {
  db: SupabaseClient;
  tenantId: string;
}) : Promise<TenantRolloutEvaluation> {
  const [config, platformOverrides] = await Promise.all([
    loadTenantRolloutConfig(args),
    loadTenantPlatformFeatureOverrides(args),
  ]);

  return {
    tenantId: args.tenantId,
    rolloutState: config.rolloutState,
    features: applyFeatureEvaluations({
      rolloutState: config.rolloutState,
      enabledFeatureKeys: [...config.enabledFeatureKeys].sort(compareFeatureKeys),
      pausedFeatureKeys: [...config.pausedFeatureKeys].sort(compareFeatureKeys),
      platformOverrides,
    }),
    experimentControls: config.experimentControls,
    updatedAt: config.updatedAt,
  };
}

export async function persistTenantRolloutConfig(args: {
  db: SupabaseClient;
  config: TenantRolloutConfig;
  updatedBy?: string | null;
}) {
  const { error } = await args.db
    .from("accelerator_tenant_rollout_controls")
    .upsert({
      tenant_id: args.config.tenantId,
      rollout_state: args.config.rolloutState,
      enabled_feature_keys: [...new Set(args.config.enabledFeatureKeys)].sort(compareFeatureKeys),
      paused_feature_keys: [...new Set(args.config.pausedFeatureKeys)].sort(compareFeatureKeys),
      experiment_controls_json: args.config.experimentControls,
      metadata_json: args.config.metadata,
      updated_by: args.updatedBy ?? args.config.updatedBy ?? null,
    }, {
      onConflict: "tenant_id",
    });

  if (error) {
    throw new Error(error.message || "Failed to persist accelerator tenant rollout config");
  }

  return loadTenantRolloutConfig({
    db: args.db,
    tenantId: args.config.tenantId,
  });
}
