import { NETWORKING_FEATURE_INVENTORY, NETWORKING_FEATURE_INVENTORY_BY_KEY } from "./feature-flags";
import { normalizeTenantExperimentControl } from "./experiments";
import type {
  NetworkingFeatureFlag,
  TenantRolloutConfig,
  TenantRolloutFeatureEvaluation,
  TenantRolloutState,
} from "./schema";

export type TenantRolloutControlRow = {
  tenant_id: string;
  rollout_state?: string | null;
  enabled_feature_keys?: unknown;
  paused_feature_keys?: unknown;
  experiment_controls_json?: unknown;
  metadata_json?: unknown;
  updated_by?: string | null;
  updated_at?: string | null;
  created_at?: string | null;
};

export type TenantPlatformFeatureOverrideRow = {
  feature_key?: string | null;
  enabled?: boolean | null;
  reason?: string | null;
  updated_at?: string | null;
};

const ROLLOUT_STATE_RANK: Record<Exclude<TenantRolloutState, "paused">, number> = {
  disabled: 0,
  internal_only: 1,
  pilot: 2,
  enabled: 3,
};

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [] as string[];
  return value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

export function normalizeNetworkingFeatureFlag(value: unknown): NetworkingFeatureFlag | null {
  const featureKey = readString(value);
  return featureKey && NETWORKING_FEATURE_INVENTORY_BY_KEY.has(featureKey as NetworkingFeatureFlag)
    ? featureKey as NetworkingFeatureFlag
    : null;
}

export function normalizeTenantRolloutState(value: unknown): TenantRolloutState {
  switch (value) {
    case "disabled":
    case "internal_only":
    case "pilot":
    case "enabled":
    case "paused":
      return value;
    default:
      return "enabled";
  }
}

export function buildDefaultTenantRolloutConfig(tenantId: string): TenantRolloutConfig {
  return {
    tenantId,
    rolloutState: "enabled",
    enabledFeatureKeys: [],
    pausedFeatureKeys: [],
    experimentControls: [],
    metadata: {},
    updatedBy: null,
    updatedAt: null,
    createdAt: null,
  };
}

export function mapTenantRolloutControlRow(
  row: TenantRolloutControlRow | null,
  tenantId: string,
): TenantRolloutConfig {
  if (!row) {
    return buildDefaultTenantRolloutConfig(tenantId);
  }

  return {
    tenantId,
    rolloutState: normalizeTenantRolloutState(row.rollout_state),
    enabledFeatureKeys: readStringArray(row.enabled_feature_keys)
      .map((featureKey) => normalizeNetworkingFeatureFlag(featureKey))
      .filter((featureKey): featureKey is NetworkingFeatureFlag => Boolean(featureKey)),
    pausedFeatureKeys: readStringArray(row.paused_feature_keys)
      .map((featureKey) => normalizeNetworkingFeatureFlag(featureKey))
      .filter((featureKey): featureKey is NetworkingFeatureFlag => Boolean(featureKey)),
    experimentControls: Array.isArray(row.experiment_controls_json)
      ? row.experiment_controls_json
          .map((entry) => normalizeTenantExperimentControl(entry))
          .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
      : [],
    metadata: asRecord(row.metadata_json),
    updatedBy: readString(row.updated_by),
    updatedAt: readString(row.updated_at),
    createdAt: readString(row.created_at),
  };
}

export function normalizePlatformOverrideFeatureKey(featureKey: string) {
  const trimmed = featureKey.trim();
  if (trimmed.startsWith("accelerator.networking.")) {
    return trimmed.slice("accelerator.networking.".length);
  }
  return trimmed;
}

export function compareFeatureKeys(left: NetworkingFeatureFlag, right: NetworkingFeatureFlag) {
  return left.localeCompare(right);
}

function isFeatureEnabledByRolloutState(args: {
  key: NetworkingFeatureFlag;
  rolloutState: TenantRolloutState;
}) {
  const feature = NETWORKING_FEATURE_INVENTORY_BY_KEY.get(args.key);
  if (!feature || !feature.defaultEnabled) {
    return false;
  }

  if (args.rolloutState === "paused") {
    return Boolean(feature.allowWhilePaused);
  }

  return ROLLOUT_STATE_RANK[feature.minimumRolloutState] <= ROLLOUT_STATE_RANK[args.rolloutState];
}

function buildFeatureReason(args: {
  source: TenantRolloutFeatureEvaluation["source"];
  rolloutState: TenantRolloutState;
}) {
  switch (args.source) {
    case "platform_override":
      return "A platform override is controlling this networking capability.";
    case "tenant_pause":
      return "This feature is paused for the tenant.";
    case "paused_state":
      return "The tenant networking rollout is paused.";
    case "tenant_control":
      return "The tenant rollout configuration explicitly enables this capability.";
    default:
      return `This capability follows the tenant rollout state (${args.rolloutState}).`;
  }
}

export function applyFeatureEvaluations(args: {
  rolloutState: TenantRolloutState;
  enabledFeatureKeys: readonly NetworkingFeatureFlag[];
  pausedFeatureKeys: readonly NetworkingFeatureFlag[];
  platformOverrides: ReadonlyMap<NetworkingFeatureFlag, boolean>;
}) {
  const enabledSet = new Set(args.enabledFeatureKeys);
  const pausedSet = new Set(args.pausedFeatureKeys);
  const evaluations = {} as Record<NetworkingFeatureFlag, TenantRolloutFeatureEvaluation>;

  for (const feature of NETWORKING_FEATURE_INVENTORY) {
    let enabled = isFeatureEnabledByRolloutState({
      key: feature.key,
      rolloutState: args.rolloutState,
    });
    let source: TenantRolloutFeatureEvaluation["source"] = "default";

    if (args.rolloutState === "paused" && !feature.allowWhilePaused) {
      enabled = false;
      source = "paused_state";
    } else if (pausedSet.has(feature.key)) {
      enabled = false;
      source = "tenant_pause";
    } else if (enabledSet.has(feature.key)) {
      enabled = true;
      source = "tenant_control";
    }

    if (args.platformOverrides.has(feature.key)) {
      enabled = Boolean(args.platformOverrides.get(feature.key));
      source = "platform_override";
    }

    evaluations[feature.key] = {
      key: feature.key,
      enabled,
      rolloutState: args.rolloutState,
      source,
      reason: buildFeatureReason({
        source,
        rolloutState: args.rolloutState,
      }),
    };
  }

  return evaluations;
}
