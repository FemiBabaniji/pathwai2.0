import { persistFounderNotificationCampaignRecord } from "@/lib/accelerator/notifications/founder-campaign-records";
import { processFounderNotificationCampaignDeliveries } from "@/lib/accelerator/notifications/founder-campaign-deliveries";
import { loadFounderNotificationCampaignRecord } from "@/lib/accelerator/notifications/founder-campaign-records";
import type { QueueJobDefinition } from "@/lib/queue/types";

export const acceleratorFounderCampaignDispatchJob: QueueJobDefinition<"accelerator.founder-campaign.dispatch"> = {
  jobName: "accelerator.founder-campaign.dispatch",
  async handler({ db, job, now }) {
    const payload = job.payload;
    const tenantId = payload.tenantId ?? job.tenantId ?? null;

    if (!tenantId || !payload.campaignId) {
      throw new Error("Missing tenantId or campaignId for accelerator founder campaign dispatch job");
    }

    const result = await processFounderNotificationCampaignDeliveries({
      db,
      tenantId,
      campaignId: payload.campaignId,
      now,
    });
    const record = await loadFounderNotificationCampaignRecord({
      db,
      tenantId,
      campaignId: payload.campaignId,
    });

    if (record) {
      await persistFounderNotificationCampaignRecord({
        db,
        campaign: {
          id: record.id,
          tenantId: record.tenantId,
          audience: record.audience,
          purpose: record.purpose,
          status: (result.sent > 0 || result.suppressed > 0 || result.failed > 0)
            ? "sent"
            : record.status,
          deliveryChannel: record.deliveryChannel,
          targetPortalIds: record.targetPortalIds,
          subject: record.subject,
          body: record.body,
          scheduledAt: record.scheduledAt,
          sentAt: result.sent > 0 ? now.toISOString() : record.sentAt ?? null,
        },
        targetCount: record.targetCount,
        actorUserId: record.createdBy ?? null,
        deliverySummary: {
          deliveryCount: result.considered,
          queuedDeliveries: 0,
          skippedDeliveries: result.skipped,
          jobId: job.id,
          scheduledFor: job.scheduledFor,
          deliveryIds: [],
        },
        metadata: record.metadata,
      });
    }

    return result;
  },
};
