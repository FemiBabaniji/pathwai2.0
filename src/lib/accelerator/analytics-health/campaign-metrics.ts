import type { FounderCampaignDeliveryRecord } from "@/lib/accelerator/notifications/founder-campaign-deliveries";
import type {
  AnalyticsHealthEventRow,
  CampaignPerformanceMetrics,
} from "./schema";
import {
  ANALYTICS_HEALTH_RESPONSE_WINDOW_DAYS,
} from "./metric-definitions";
import {
  isCampaignProfileUpdateEventType,
  isCampaignResponseEventType,
  nullableRate,
  readDateMs,
} from "./utils";

type RecipientWindow = {
  key: string;
  portalId: string;
  sentAt: string;
  endAtMs: number;
};

function buildRecipientWindows(args: {
  deliveries: readonly FounderCampaignDeliveryRecord[];
  generatedAt: string;
}) {
  const generatedAtMs = readDateMs(args.generatedAt) ?? Date.now();
  const windows = new Map<string, RecipientWindow>();

  for (const delivery of args.deliveries) {
    const scheduledForMs = readDateMs(delivery.scheduledFor);
    if (delivery.status === "skipped") continue;
    if (scheduledForMs !== null && scheduledForMs > generatedAtMs) continue;
    if (delivery.status !== "sent" || !delivery.sentAt) continue;

    const key = `${delivery.campaignId}:${delivery.portalId}`;
    const current = windows.get(key);
    if (current && current.sentAt <= delivery.sentAt) continue;

    const sentAtMs = readDateMs(delivery.sentAt);
    if (sentAtMs === null) continue;

    windows.set(key, {
      key,
      portalId: delivery.portalId,
      sentAt: delivery.sentAt,
      endAtMs: sentAtMs + ANALYTICS_HEALTH_RESPONSE_WINDOW_DAYS * 24 * 60 * 60 * 1000,
    });
  }

  return [...windows.values()];
}

function happenedWithinWindow(event: AnalyticsHealthEventRow, window: RecipientWindow) {
  if (event.portalId !== window.portalId || !event.createdAt) return false;
  const createdAtMs = readDateMs(event.createdAt);
  const sentAtMs = readDateMs(window.sentAt);
  if (createdAtMs === null || sentAtMs === null) return false;
  return createdAtMs >= sentAtMs && createdAtMs <= window.endAtMs;
}

export function buildCampaignPerformanceMetrics(args: {
  deliveries: readonly FounderCampaignDeliveryRecord[];
  events: readonly AnalyticsHealthEventRow[];
  generatedAt: string;
}) : CampaignPerformanceMetrics {
  const generatedAtMs = readDateMs(args.generatedAt) ?? Date.now();
  const dueDeliveries = args.deliveries.filter((delivery) => {
    if (delivery.status === "skipped") return false;
    const scheduledForMs = readDateMs(delivery.scheduledFor);
    return scheduledForMs === null || scheduledForMs <= generatedAtMs;
  });
  const sentCount = dueDeliveries.filter((delivery) => delivery.status === "sent").length;
  const suppressedCount = dueDeliveries.filter((delivery) => delivery.status === "suppressed").length;
  const failedCount = dueDeliveries.filter((delivery) => delivery.status === "failed").length;
  const recipientWindows = buildRecipientWindows(args);
  const respondingRecipients = recipientWindows.filter((window) => (
    args.events.some((event) => happenedWithinWindow(event, window) && isCampaignResponseEventType(event.eventType))
  ));
  const updatingRecipients = recipientWindows.filter((window) => (
    args.events.some((event) => happenedWithinWindow(event, window) && isCampaignProfileUpdateEventType(event.eventType))
  ));

  return {
    campaignSendCount: sentCount,
    deliverySuccessRate: nullableRate(sentCount, dueDeliveries.length),
    suppressionRate: nullableRate(suppressedCount, dueDeliveries.length),
    failureRate: nullableRate(failedCount, dueDeliveries.length),
    campaignResponseRate: nullableRate(respondingRecipients.length, recipientWindows.length),
    updateAfterCampaignRate: nullableRate(updatingRecipients.length, recipientWindows.length),
  };
}

