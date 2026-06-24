import type {
  AcceleratorRequestFounderOption,
} from "@/lib/accelerator/request-workspace";
import type { FounderCampaignDeliveryRecord } from "@/lib/accelerator/notifications/founder-campaign-deliveries";
import type { FounderNotificationCampaignRecord } from "@/lib/accelerator/notifications/founder-campaign-records";
import {
  buildCampaignLinks,
  buildFailureTags,
  buildRequestOriginTags,
  formatDateTime,
  founderLabel,
  readString,
} from "./results-workspace-shared";
import type {
  OperatorFeedItem,
  RequestCycleLookup,
} from "./results-workspace-types";

export function buildCampaignFeedItems(args: {
  tenantSlug: string;
  campaignRecords: readonly FounderNotificationCampaignRecord[];
  cycleLookupByCampaignId: ReadonlyMap<string, RequestCycleLookup>;
}) {
  const items: OperatorFeedItem[] = [];

  for (const campaign of args.campaignRecords) {
    const cycleLookup = args.cycleLookupByCampaignId.get(campaign.id) ?? null;
    const requestSlug = cycleLookup?.request.template.questionnaireSlug
      ?? readString(campaign.metadata.questionnaireTemplateSlug);
    const title = cycleLookup?.request.template.title
      ?? readString(campaign.metadata.questionnaireTemplateTitle)
      ?? campaign.subject;

    if (campaign.status === "sent" || campaign.status === "scheduled") {
      items.push({
        id: `${campaign.status === "sent" ? "campaign-sent" : "campaign-scheduled"}:${campaign.id}`,
        at: campaign.status === "sent"
          ? campaign.sentAt ?? campaign.createdAt
          : campaign.scheduledAt ?? campaign.createdAt,
        category: campaign.status === "sent" ? "campaign_sent" : "campaign_scheduled",
        summary: `${title} ${campaign.status === "sent" ? "sent to" : "scheduled for"} ${campaign.targetCount} founder${campaign.targetCount === 1 ? "" : "s"}`,
        detail: campaign.status === "sent"
          ? (campaign.deliveryChannel === "portal"
            ? "Opened inside the founder portal request inbox."
            : `Delivery channel: ${campaign.deliveryChannel}.`)
          : `Next run ${formatDateTime(campaign.scheduledAt ?? campaign.createdAt)}.`,
        filterTags: buildRequestOriginTags(requestSlug),
        links: buildCampaignLinks({
          tenantSlug: args.tenantSlug,
          campaign,
          requestSlug,
          cycleKey: cycleLookup?.cycle.cycleKey ?? null,
        }),
        campaignId: campaign.id,
        requestSlug,
        cycleKey: cycleLookup?.cycle.cycleKey ?? null,
        founderPortalId: null,
        founderName: null,
        startupName: null,
      });
    }
  }

  return items;
}

export function buildDeliveryFailureItems(args: {
  tenantSlug: string;
  deliveries: readonly FounderCampaignDeliveryRecord[];
  founderByPortalId: ReadonlyMap<string, AcceleratorRequestFounderOption>;
  cycleLookupByCampaignId: ReadonlyMap<string, RequestCycleLookup>;
  campaignsById: ReadonlyMap<string, FounderNotificationCampaignRecord>;
}) {
  return args.deliveries.flatMap((delivery) => {
    if (delivery.status !== "failed" && delivery.status !== "suppressed") return [];
    const campaign = args.campaignsById.get(delivery.campaignId) ?? null;
    if (!campaign) return [];
    const cycleLookup = args.cycleLookupByCampaignId.get(delivery.campaignId) ?? null;
    const requestSlug = cycleLookup?.request.template.questionnaireSlug
      ?? readString(campaign.metadata.questionnaireTemplateSlug);
    const founder = args.founderByPortalId.get(delivery.portalId) ?? null;

    return [{
      id: `delivery-failed:${delivery.id}`,
      at: delivery.processedAt ?? delivery.sentAt ?? delivery.scheduledFor,
      category: "delivery_failed" as const,
      summary: `${delivery.status === "suppressed" ? "Delivery suppressed" : "Delivery failed"} for ${founderLabel(founder)} on ${campaign.subject}`,
      detail: delivery.errorMessage ?? `Channel ${delivery.channel} could not deliver this notification.`,
      filterTags: buildFailureTags(requestSlug),
      links: buildCampaignLinks({
        tenantSlug: args.tenantSlug,
        campaign,
        requestSlug,
        cycleKey: cycleLookup?.cycle.cycleKey ?? null,
      }),
      campaignId: delivery.campaignId,
      requestSlug,
      cycleKey: cycleLookup?.cycle.cycleKey ?? null,
      founderPortalId: delivery.portalId,
      founderName: founder?.founderName ?? null,
      startupName: founder?.startupName ?? null,
    } satisfies OperatorFeedItem];
  });
}
