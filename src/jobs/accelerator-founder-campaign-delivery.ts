import { requestAnalyticsHealthRefresh } from "@/lib/accelerator/background-jobs/request-analytics-health-refresh";
import { processFounderNotificationCampaignDeliveries } from "@/lib/accelerator/notifications/founder-campaign-deliveries";
import type { QueueJobDefinition } from "@/lib/queue/types";

export const acceleratorFounderCampaignDeliveryJob: QueueJobDefinition<"accelerator.founder-campaign-delivery"> = {
  jobName: "accelerator.founder-campaign-delivery",
  async handler({ db, job, now }) {
    const payload = job.payload;
    const tenantId = payload.tenantId ?? job.tenantId ?? null;

    if (!tenantId || !payload.campaignId) {
      throw new Error("Missing tenantId or campaignId for accelerator founder campaign delivery job");
    }

    const result = await processFounderNotificationCampaignDeliveries({
      db,
      tenantId,
      campaignId: payload.campaignId,
      now,
    });
    await requestAnalyticsHealthRefresh({
      db,
      tenantId,
      reason: "founder_campaign_delivery_processed",
      triggerEventType: "founder_notification_delivery_sent",
      idempotencyKey: `accelerator.analytics-health.refresh:${tenantId}:campaign-delivery:${payload.campaignId}:${now.toISOString().slice(0, 13)}`,
    });

    return result;
  },
};
