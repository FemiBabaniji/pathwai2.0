import { describe, expect, it, vi } from "vitest";
import {
  buildDefaultTenantRolloutConfig,
  loadTenantRolloutEvaluation,
  persistTenantRolloutConfig,
  resolveNetworkingExperimentAssignments,
  type TenantRolloutConfig,
  type TenantRolloutEvaluation,
} from "@/lib/accelerator/rollout-experiments";

function createDb(args?: {
  rolloutConfig?: Record<string, unknown> | null;
  featureOverrides?: Array<Record<string, unknown>>;
}) {
  const rolloutUpsert = vi.fn(async () => ({ error: null }));
  return {
    rolloutUpsert,
    from(table: string) {
      if (table === "accelerator_tenant_rollout_controls") {
        return {
          select() {
            return {
              eq() {
                return {
                  maybeSingle: vi.fn(async () => ({
                    data: args?.rolloutConfig ?? null,
                    error: null,
                  })),
                };
              },
            };
          },
          upsert: rolloutUpsert,
        };
      }

      if (table === "tenant_admin_feature_overrides") {
        return {
          select() {
            return {
              eq: vi.fn(async () => ({
                data: args?.featureOverrides ?? [],
                error: null,
              })),
            };
          },
        };
      }

      throw new Error(`Unexpected table ${table}`);
    },
  };
}

describe("accelerator rollout controls", () => {
  it("defaults accelerator networking tenants to enabled rollout without extra flags", async () => {
    const evaluation = await loadTenantRolloutEvaluation({
      db: createDb() as never,
      tenantId: "tenant-1",
    });

    expect(evaluation.rolloutState).toBe("enabled");
    expect(evaluation.features.founder_context_agent.enabled).toBe(true);
    expect(evaluation.features.operator_recommendation_panel.enabled).toBe(true);
    expect(evaluation.features.mentor_matching.enabled).toBe(false);
  });

  it("supports paused tenants while preserving internal observability panels", async () => {
    const evaluation = await loadTenantRolloutEvaluation({
      db: createDb({
        rolloutConfig: {
          tenant_id: "tenant-1",
          rollout_state: "paused",
          enabled_feature_keys: [],
          paused_feature_keys: [],
          experiment_controls_json: [],
          metadata_json: {},
        },
      }) as never,
      tenantId: "tenant-1",
    });

    expect(evaluation.features.founder_context_agent.enabled).toBe(false);
    expect(evaluation.features.founder_intro_recommendations.enabled).toBe(false);
    expect(evaluation.features.network_health_dashboard.enabled).toBe(true);
  });

  it("lets platform overrides act as kill switches", async () => {
    const evaluation = await loadTenantRolloutEvaluation({
      db: createDb({
        featureOverrides: [
          {
            feature_key: "accelerator.networking.founder_ai_search",
            enabled: false,
          },
        ],
      }) as never,
      tenantId: "tenant-1",
    });

    expect(evaluation.features.founder_ai_search.enabled).toBe(false);
    expect(evaluation.features.founder_ai_search.source).toBe("platform_override");
  });

  it("stably assigns active experiments by portal", () => {
    const config: TenantRolloutConfig = {
      ...buildDefaultTenantRolloutConfig("tenant-1"),
      experimentControls: [
        {
          key: "context_refresh_prompt",
          status: "running",
          variantKeys: [],
          note: null,
          startedAt: null,
        },
      ],
    };

    const rollout: TenantRolloutEvaluation = {
      tenantId: "tenant-1",
      rolloutState: "enabled" as const,
      updatedAt: null,
      experimentControls: config.experimentControls,
      features: {
        founder_context_agent: {
          key: "founder_context_agent",
          enabled: true,
          rolloutState: "enabled" as const,
          source: "default" as const,
          reason: "",
        },
        founder_ai_search: {
          key: "founder_ai_search",
          enabled: true,
          rolloutState: "enabled" as const,
          source: "default" as const,
          reason: "",
        },
        founder_intro_recommendations: {
          key: "founder_intro_recommendations",
          enabled: true,
          rolloutState: "enabled" as const,
          source: "default" as const,
          reason: "",
        },
        mentor_matching: {
          key: "mentor_matching",
          enabled: false,
          rolloutState: "enabled" as const,
          source: "default" as const,
          reason: "",
        },
        operator_recommendation_panel: {
          key: "operator_recommendation_panel",
          enabled: true,
          rolloutState: "enabled" as const,
          source: "default" as const,
          reason: "",
        },
        proposal_review_v2: {
          key: "proposal_review_v2",
          enabled: true,
          rolloutState: "enabled" as const,
          source: "default" as const,
          reason: "",
        },
        network_health_dashboard: {
          key: "network_health_dashboard",
          enabled: true,
          rolloutState: "enabled" as const,
          source: "default" as const,
          reason: "",
        },
      },
    };

    const first = resolveNetworkingExperimentAssignments({
      rollout,
      tenantId: "tenant-1",
      portalId: "portal-1",
    });
    const second = resolveNetworkingExperimentAssignments({
      rollout,
      tenantId: "tenant-1",
      portalId: "portal-1",
    });
    const third = resolveNetworkingExperimentAssignments({
      rollout,
      tenantId: "tenant-1",
      portalId: "portal-2",
    });

    expect(first).toEqual(second);
    expect(first[0]?.variant).not.toBeNull();
    expect(first[0]?.subjectId).toBe("portal-1");
    expect(third[0]?.subjectId).toBe("portal-2");
  });

  it("persists normalized feature arrays", async () => {
    const db = createDb({
      rolloutConfig: {
        tenant_id: "tenant-1",
        rollout_state: "pilot",
        enabled_feature_keys: ["founder_context_agent"],
        paused_feature_keys: ["founder_ai_search"],
        experiment_controls_json: [],
        metadata_json: {},
      },
    });

    const config: TenantRolloutConfig = {
      tenantId: "tenant-1",
      rolloutState: "pilot",
      enabledFeatureKeys: ["founder_context_agent", "founder_context_agent"],
      pausedFeatureKeys: ["founder_ai_search"],
      experimentControls: [],
      metadata: {},
      updatedBy: null,
      updatedAt: null,
      createdAt: null,
    };

    await persistTenantRolloutConfig({
      db: db as never,
      config,
    });

    expect(db.rolloutUpsert).toHaveBeenCalled();
  });
});
