import type { SupabaseClient } from "@supabase/supabase-js";
import { loadAcceleratorAdminSettingsForTenant } from "@/lib/accelerator/admin-settings";
import { rebuildFounderHistoryProjectionsForTenant } from "@/lib/accelerator/background-jobs/founder-history-projections";
import { persistTenantCapabilityProjection } from "@/lib/accelerator/background-jobs/tenant-capability-projections";
import { persistTenantPortfolioIndexProjection } from "@/lib/accelerator/background-jobs/tenant-index-projections";
import { buildTenantCohortInsights } from "@/lib/accelerator/tenant-controller/build-cohort-insights";
import { buildTenantControllerRecommendations } from "@/lib/accelerator/tenant-controller/build-controller-recommendations";
import { buildTenantFounderMatchEdges } from "@/lib/accelerator/tenant-controller/build-founder-match-edges";
import { loadTenantPortfolioIndexFromPublishedPortals } from "@/lib/accelerator/tenant-controller/load-tenant-portfolio-index";
import { enqueueAnalyticsHealthRefreshJob } from "@/lib/queue/wrappers";

export type SyncAcceleratorTenantProjectionsNowResult = {
  tenantId: string;
  tenantSlug: string;
  recordCount: number;
  indexGeneratedAt: string | null;
  founderHistoryGeneratedAt: string | null;
  founderHistoryProjectionCount: number;
  capabilityGeneratedAt: string;
  matchEdgeCount: number;
  insightCount: number;
  recommendationCount: number;
  analyticsRefreshQueued: boolean;
  analyticsRefreshJobId: string | null;
};

export async function syncAcceleratorTenantProjectionsNow(args: {
  db: SupabaseClient;
  tenantId?: string | null;
  tenantSlug?: string | null;
  reason: string;
  triggerEventType: string;
  portalId?: string | null;
  analyticsIdempotencyKey?: string | null;
}) : Promise<SyncAcceleratorTenantProjectionsNowResult | null> {
  const index = await loadTenantPortfolioIndexFromPublishedPortals({
    db: args.db,
    tenantId: args.tenantId ?? null,
    tenantSlug: args.tenantSlug ?? null,
  });

  if (!index) {
    return null;
  }

  await persistTenantPortfolioIndexProjection({
    db: args.db,
    index: {
      ...index,
      source: "controller_projection",
    },
    reason: args.reason,
    triggerEventType: args.triggerEventType,
    portalId: args.portalId ?? null,
  });
  const founderHistory = await rebuildFounderHistoryProjectionsForTenant({
    db: args.db,
    tenantId: index.tenant.id,
    reason: args.reason,
    triggerEventType: args.triggerEventType,
    generatedAt: index.generatedAt ?? null,
  });

  const settings = await loadAcceleratorAdminSettingsForTenant({
    db: args.db,
    tenantId: index.tenant.id,
    tenantName: index.tenant.name,
  });
  const matchEdges = buildTenantFounderMatchEdges({
    index,
    generatedAt: index.generatedAt ?? null,
    settings,
    founderHistoryByPortalId: founderHistory
      ? new Map(founderHistory.projections.map((projection) => [projection.portalId, projection] as const))
      : undefined,
  });
  const insights = buildTenantCohortInsights({
    index,
    generatedAt: index.generatedAt ?? null,
  });
  const recommendations = buildTenantControllerRecommendations({
    index,
    matchEdges,
    insights,
    generatedAt: index.generatedAt ?? null,
    settings,
  });
  const capabilityProjection = await persistTenantCapabilityProjection({
    db: args.db,
    tenantId: index.tenant.id,
    indexGeneratedAt: index.generatedAt ?? null,
    recordCount: index.recordCount,
    matchEdges,
    insights,
    recommendations,
    reason: args.reason,
  });
  const analyticsRefresh = await enqueueAnalyticsHealthRefreshJob(args.db, {
    tenantId: index.tenant.id,
    portalId: args.portalId ?? null,
    reason: args.reason,
    triggerEventType: args.triggerEventType,
    idempotencyKey: args.analyticsIdempotencyKey
      ?? `accelerator.analytics-health.refresh:${index.tenant.id}:${capabilityProjection.generatedAt}`,
  });

  return {
    tenantId: index.tenant.id,
    tenantSlug: index.tenant.slug,
    recordCount: index.recordCount,
    indexGeneratedAt: index.generatedAt ?? null,
    founderHistoryGeneratedAt: founderHistory?.generatedAt ?? null,
    founderHistoryProjectionCount: founderHistory?.projectionCount ?? 0,
    capabilityGeneratedAt: capabilityProjection.generatedAt,
    matchEdgeCount: capabilityProjection.matchEdgeCount,
    insightCount: capabilityProjection.insightCount,
    recommendationCount: capabilityProjection.recommendationCount,
    analyticsRefreshQueued: !analyticsRefresh.duplicate,
    analyticsRefreshJobId: analyticsRefresh.jobId,
  };
}
