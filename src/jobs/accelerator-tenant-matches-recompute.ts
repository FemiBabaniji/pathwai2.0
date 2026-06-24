import { loadAcceleratorAdminSettingsForTenant } from "@/lib/accelerator/admin-settings";
import { loadPersistedFounderHistoryProjections } from "@/lib/accelerator/background-jobs/founder-history-projections";
import { persistTenantCapabilityProjection } from "@/lib/accelerator/background-jobs/tenant-capability-projections";
import { buildTenantCohortInsights } from "@/lib/accelerator/tenant-controller/build-cohort-insights";
import { buildTenantControllerRecommendations } from "@/lib/accelerator/tenant-controller/build-controller-recommendations";
import { buildTenantFounderMatchEdges } from "@/lib/accelerator/tenant-controller/build-founder-match-edges";
import { loadTenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/load-tenant-portfolio-index";
import { enqueueAnalyticsHealthRefreshJob } from "@/lib/queue/wrappers";
import type { QueueJobDefinition } from "@/lib/queue/types";

export const acceleratorTenantMatchesRecomputeJob: QueueJobDefinition<"accelerator.tenant-matches.recompute"> = {
  jobName: "accelerator.tenant-matches.recompute",
  async handler({ db, job }) {
    const payload = job.payload;
    const tenantId = payload.tenantId ?? job.tenantId ?? null;

    if (!tenantId) {
      throw new Error("Missing tenantId for accelerator tenant matches recompute job");
    }

    const index = await loadTenantPortfolioIndex({
      db,
      tenantId,
    });

    if (!index) {
      return {
        tenantId,
        skipped: true,
        reason: "Tenant portfolio index was unavailable",
      };
    }
    const settings = await loadAcceleratorAdminSettingsForTenant({
      db,
      tenantId,
      tenantName: index.tenant.name,
    });
    const founderHistoryByPortalId = new Map(
      (await loadPersistedFounderHistoryProjections({
        db,
        tenantId,
      })).map((projection) => [projection.portalId, projection] as const),
    );

    const matchEdges = buildTenantFounderMatchEdges({
      index,
      generatedAt: payload.indexGeneratedAt ?? index.generatedAt ?? null,
      settings,
      founderHistoryByPortalId,
    });
    const insights = buildTenantCohortInsights({
      index,
      generatedAt: payload.indexGeneratedAt ?? index.generatedAt ?? null,
    });
    const recommendations = buildTenantControllerRecommendations({
      index,
      matchEdges,
      insights,
      generatedAt: payload.indexGeneratedAt ?? index.generatedAt ?? null,
      settings,
    });
    const projection = await persistTenantCapabilityProjection({
      db,
      tenantId,
      indexGeneratedAt: payload.indexGeneratedAt ?? index.generatedAt ?? null,
      recordCount: index.recordCount,
      matchEdges,
      insights,
      recommendations,
      reason: payload.reason ?? null,
    });
    const analyticsRefresh = await enqueueAnalyticsHealthRefreshJob(db, {
      tenantId,
      reason: payload.reason ?? "tenant_matches_recomputed",
      triggerEventType: "tenant_controller_matches_recomputed",
      idempotencyKey: `accelerator.analytics-health.refresh:${tenantId}:${projection.generatedAt}`,
    });

    return {
      tenantId,
      recordCount: index.recordCount,
      matchEdgeCount: projection.matchEdgeCount,
      insightCount: projection.insightCount,
      recommendationCount: projection.recommendationCount,
      generatedAt: projection.generatedAt,
      queuedAnalyticsRefresh: !analyticsRefresh.duplicate,
      analyticsRefreshJobId: analyticsRefresh.jobId,
    };
  },
};
