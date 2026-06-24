import { refreshAcceleratorRecordPortalProjection } from "@/lib/accelerator/records/service";
import type { QueueJobDefinition } from "@/lib/queue/types";

export const acceleratorRecordsProjectionRefreshJob: QueueJobDefinition<"accelerator.records.projection.refresh"> = {
  jobName: "accelerator.records.projection.refresh",
  async handler({ db, job }) {
    const payload = job.payload;
    const tenantId = payload.tenantId ?? job.tenantId ?? null;

    if (!tenantId) {
      throw new Error("Missing tenantId for records projection refresh job");
    }

    if (!payload.portalId) {
      return {
        tenantId,
        skipped: true,
        reason: "No portalId was supplied",
      };
    }

    const snapshot = await refreshAcceleratorRecordPortalProjection({
      db,
      tenantId,
      portalId: payload.portalId,
    });

    return {
      tenantId,
      portalId: payload.portalId,
      refreshed: Boolean(snapshot),
      founderId: snapshot?.founder?.id ?? null,
      ventureId: snapshot?.venture?.id ?? null,
    };
  },
};
