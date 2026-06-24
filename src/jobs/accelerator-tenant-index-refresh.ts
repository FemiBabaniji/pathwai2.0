import { persistTenantPortfolioIndexProjection } from "@/lib/accelerator/background-jobs/tenant-index-projections";
import { loadTenantPortfolioIndexFromPublishedPortals } from "@/lib/accelerator/tenant-controller/load-tenant-portfolio-index";
import {
  enqueueFounderHistoryRefreshJob,
} from "@/lib/queue/wrappers";
import type { QueueJobDefinition } from "@/lib/queue/types";

export const acceleratorTenantIndexRefreshJob: QueueJobDefinition<"accelerator.tenant-index.refresh"> = {
  jobName: "accelerator.tenant-index.refresh",
  async handler({ db, job }) {
    const payload = job.payload;
    const tenantId = payload.tenantId ?? job.tenantId ?? null;

    if (!tenantId) {
      throw new Error("Missing tenantId for accelerator tenant index refresh job");
    }

    const index = await loadTenantPortfolioIndexFromPublishedPortals({
      db,
      tenantId,
    });

    if (!index) {
      return {
        tenantId,
        skipped: true,
        reason: "Tenant index could not be rebuilt for this tenant",
      };
    }

    const projection = await persistTenantPortfolioIndexProjection({
      db,
      index: {
        ...index,
        source: "controller_projection",
      },
      reason: payload.reason ?? null,
      triggerEventType: payload.triggerEventType ?? null,
      portalId: payload.portalId ?? null,
    });

    const founderHistoryResult = await enqueueFounderHistoryRefreshJob(db, {
      tenantId,
      reason: payload.reason ?? "tenant_index_refreshed",
      triggerEventType: payload.triggerEventType ?? "tenant_controller_index_refresh_requested",
      indexGeneratedAt: projection.generatedAt,
      idempotencyKey: `accelerator.founder-history.refresh:${tenantId}:${projection.generatedAt}`,
    });

    return {
      tenantId,
      recordCount: projection.recordCount,
      generatedAt: projection.generatedAt,
      queuedFounderHistoryRefresh: !founderHistoryResult.duplicate,
      founderHistoryRefreshJobId: founderHistoryResult.jobId,
    };
  },
};
