import {
  rebuildFounderHistoryProjectionsForTenant,
} from "@/lib/accelerator/background-jobs/founder-history-projections";
import {
  enqueueStaleProfileDetectJob,
  enqueueTenantMatchRecomputeJob,
} from "@/lib/queue/wrappers";
import type { QueueJobDefinition } from "@/lib/queue/types";

export const acceleratorFounderHistoryRefreshJob: QueueJobDefinition<"accelerator.founder-history.refresh"> = {
  jobName: "accelerator.founder-history.refresh",
  async handler({ db, job }) {
    const payload = job.payload;
    const tenantId = payload.tenantId ?? job.tenantId ?? null;

    if (!tenantId) {
      throw new Error("Missing tenantId for accelerator founder history refresh job");
    }

    const rebuild = await rebuildFounderHistoryProjectionsForTenant({
      db,
      tenantId,
      reason: payload.reason ?? null,
      triggerEventType: payload.triggerEventType ?? null,
    });

    if (!rebuild) {
      return {
        tenantId,
        skipped: true,
        reason: "Founder history could not be rebuilt for this tenant",
      };
    }

    const matchRecompute = await enqueueTenantMatchRecomputeJob(db, {
      tenantId,
      reason: payload.reason ?? "founder_history_refreshed",
      indexGeneratedAt: payload.indexGeneratedAt ?? rebuild.indexGeneratedAt ?? null,
      idempotencyKey: `accelerator.tenant-matches.recompute:${tenantId}:${payload.indexGeneratedAt ?? rebuild.indexGeneratedAt ?? rebuild.generatedAt}`,
    });
    const staleDetect = await enqueueStaleProfileDetectJob(db, {
      tenantId,
      reason: payload.reason ?? "founder_history_refreshed",
      idempotencyKey: `accelerator.stale-profile.detect:${tenantId}:${payload.indexGeneratedAt ?? rebuild.indexGeneratedAt ?? rebuild.generatedAt}`,
    });

    return {
      tenantId,
      projectionCount: rebuild.projectionCount,
      generatedAt: rebuild.generatedAt,
      lastEventAt: rebuild.lastEventAt,
      queuedMatchRecompute: !matchRecompute.duplicate,
      matchRecomputeJobId: matchRecompute.jobId,
      queuedStaleProfileDetect: !staleDetect.duplicate,
      staleProfileDetectJobId: staleDetect.jobId,
    };
  },
};
