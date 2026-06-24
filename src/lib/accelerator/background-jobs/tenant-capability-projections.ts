import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  TenantControllerInsight,
  TenantControllerRecommendation,
  TenantFounderMatchEdge,
} from "@/lib/accelerator/tenant-controller/schema";
import {
  isMissingSupabaseRelationError,
  warnSupabaseMissingRelation,
} from "@/lib/accelerator/schema-fallback";

type TenantCapabilityProjectionRow = {
  tenant_id: string;
  index_generated_at?: string | null;
  generated_at?: string | null;
  record_count?: number | null;
  match_edge_count?: number | null;
  insight_count?: number | null;
  recommendation_count?: number | null;
  match_edges_json?: unknown;
  insights_json?: unknown;
  recommendations_json?: unknown;
  last_reason?: string | null;
};

export type TenantCapabilityProjection = {
  tenantId: string;
  indexGeneratedAt: string | null;
  generatedAt: string | null;
  recordCount: number;
  matchEdges: readonly TenantFounderMatchEdge[];
  insights: readonly TenantControllerInsight[];
  recommendations: readonly TenantControllerRecommendation[];
  lastReason: string | null;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

function normalizeMatchEdge(value: unknown): TenantFounderMatchEdge | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const edge = value as Record<string, unknown>;
  const tenantId = readString(edge.tenantId);
  const sourcePortalId = readString(edge.sourcePortalId);
  const targetPortalId = readString(edge.targetPortalId);
  const inferenceMode = edge.inferenceMode;

  if (!tenantId || !sourcePortalId || !targetPortalId || typeof edge.score !== "number") {
    return null;
  }

  if (inferenceMode !== "rules" && inferenceMode !== "ai" && inferenceMode !== "hybrid") {
    return null;
  }

  return {
    tenantId,
    sourcePortalId,
    targetPortalId,
    score: edge.score,
    confidence: typeof edge.confidence === "number" ? edge.confidence : null,
    matchedSignals: readStringArray(edge.matchedSignals),
    reasons: readStringArray(edge.reasons),
    generatedAt: readString(edge.generatedAt),
    inferenceMode,
    inferenceProvider: readString(edge.inferenceProvider),
    inferenceModel: readString(edge.inferenceModel),
  };
}

function normalizeInsight(value: unknown): TenantControllerInsight | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const insight = value as Record<string, unknown>;
  const tenantId = readString(insight.tenantId);
  const capability = insight.capability;
  const priority = insight.priority;
  const inferenceMode = insight.inferenceMode;
  const title = readString(insight.title);
  const summary = readString(insight.summary);

  if (!tenantId || !title || !summary) return null;
  if (
    capability !== "founder_matching"
    && capability !== "mentor_matching"
    && capability !== "cohort_gap_analysis"
    && capability !== "portfolio_search"
    && capability !== "operator_alerts"
    && capability !== "investor_shortlists"
  ) {
    return null;
  }
  if (priority !== "low" && priority !== "medium" && priority !== "high") return null;
  if (inferenceMode !== "rules" && inferenceMode !== "ai" && inferenceMode !== "hybrid") return null;

  return {
    tenantId,
    capability,
    title,
    summary,
    priority,
    relatedPortalIds: readStringArray(insight.relatedPortalIds),
    generatedAt: readString(insight.generatedAt),
    inferenceMode,
  };
}

function normalizeRecommendation(value: unknown): TenantControllerRecommendation | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const recommendation = value as Record<string, unknown>;
  const tenantId = readString(recommendation.tenantId);
  const capability = recommendation.capability;
  const action = readString(recommendation.action);
  const rationale = readString(recommendation.rationale);
  const writePolicy = recommendation.writePolicy;

  if (!tenantId || !action || !rationale) return null;
  if (
    capability !== "founder_matching"
    && capability !== "mentor_matching"
    && capability !== "cohort_gap_analysis"
    && capability !== "portfolio_search"
    && capability !== "operator_alerts"
    && capability !== "investor_shortlists"
  ) {
    return null;
  }
  if (writePolicy !== "read_only" && writePolicy !== "propose_only" && writePolicy !== "apply_via_portal_event") {
    return null;
  }

  return {
    tenantId,
    capability,
    action,
    rationale,
    relatedPortalIds: readStringArray(recommendation.relatedPortalIds),
    targetWidgetId: readString(recommendation.targetWidgetId),
    generatedAt: readString(recommendation.generatedAt),
    writePolicy,
    confidence: typeof recommendation.confidence === "number" ? recommendation.confidence : null,
  };
}

function mapProjectionRow(row: TenantCapabilityProjectionRow | null): TenantCapabilityProjection | null {
  if (!row) return null;

  return {
    tenantId: row.tenant_id,
    indexGeneratedAt: readString(row.index_generated_at),
    generatedAt: readString(row.generated_at),
    recordCount: typeof row.record_count === "number" ? row.record_count : 0,
    matchEdges: Array.isArray(row.match_edges_json)
      ? row.match_edges_json
          .map((edge) => normalizeMatchEdge(edge))
          .filter((edge): edge is TenantFounderMatchEdge => Boolean(edge))
      : [],
    insights: Array.isArray(row.insights_json)
      ? row.insights_json
          .map((insight) => normalizeInsight(insight))
          .filter((insight): insight is TenantControllerInsight => Boolean(insight))
      : [],
    recommendations: Array.isArray(row.recommendations_json)
      ? row.recommendations_json
          .map((recommendation) => normalizeRecommendation(recommendation))
          .filter((recommendation): recommendation is TenantControllerRecommendation => Boolean(recommendation))
      : [],
    lastReason: readString(row.last_reason),
  };
}

export async function loadPersistedTenantCapabilityProjection(args: {
  db: SupabaseClient;
  tenantId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_tenant_capability_projections")
    .select("tenant_id, index_generated_at, generated_at, record_count, match_edge_count, insight_count, recommendation_count, match_edges_json, insights_json, recommendations_json, last_reason")
    .eq("tenant_id", args.tenantId)
    .maybeSingle();

  if (error) {
    if (isMissingSupabaseRelationError(error, "accelerator_tenant_capability_projections")) {
      warnSupabaseMissingRelation({
        error,
        table: "accelerator_tenant_capability_projections",
        fallback: "empty tenant capability projection",
      });
      return null;
    }

    throw new Error(error.message || "Failed to load accelerator tenant capability projection");
  }

  return mapProjectionRow((data as TenantCapabilityProjectionRow | null) ?? null);
}

export async function persistTenantCapabilityProjection(args: {
  db: SupabaseClient;
  tenantId: string;
  indexGeneratedAt?: string | null;
  recordCount: number;
  matchEdges: readonly TenantFounderMatchEdge[];
  insights: readonly TenantControllerInsight[];
  recommendations: readonly TenantControllerRecommendation[];
  reason?: string | null;
}) {
  const generatedAt = new Date().toISOString();
  const { error } = await args.db
    .from("accelerator_tenant_capability_projections")
    .upsert({
      tenant_id: args.tenantId,
      index_generated_at: args.indexGeneratedAt ?? null,
      generated_at: generatedAt,
      record_count: args.recordCount,
      match_edge_count: args.matchEdges.length,
      insight_count: args.insights.length,
      recommendation_count: args.recommendations.length,
      match_edges_json: args.matchEdges,
      insights_json: args.insights,
      recommendations_json: args.recommendations,
      last_reason: args.reason ?? null,
    }, {
      onConflict: "tenant_id",
    });

  if (error) {
    throw new Error(error.message || "Failed to persist accelerator tenant capability projection");
  }

  return {
    generatedAt,
    matchEdgeCount: args.matchEdges.length,
    insightCount: args.insights.length,
    recommendationCount: args.recommendations.length,
  };
}
