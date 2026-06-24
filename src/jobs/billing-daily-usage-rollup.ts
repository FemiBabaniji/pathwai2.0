import { rollupDailyBillingUsage } from "@/lib/billing/usage";
import type { QueueJobDefinition } from "@/lib/queue/types";

export const billingDailyUsageRollupJob: QueueJobDefinition<"billing.daily-usage-rollup"> = {
  jobName: "billing.daily-usage-rollup",
  async handler({ db, job }) {
    const payload = job.payload;
    const usageDate = payload.usageDate ?? new Date().toISOString().slice(0, 10);
    const result = await rollupDailyBillingUsage({
      db,
      tenantId: payload.tenantId ?? job.tenantId,
      usageDate,
    });

    return {
      usageDate: result.usageDate,
      tenantCount: result.tenantCount,
      metricCount: result.metricCount,
    };
  },
};
