import type {
  FounderNotificationCampaignAudience,
  FounderNotificationCampaignChannel,
  FounderNotificationCampaignPurpose,
  FounderNotificationCampaignStatus,
} from "@/lib/accelerator/notifications/founder-campaigns";
import type { CampaignAction } from "./types";

export function buildPresetMap<T extends { purpose: FounderNotificationCampaignPurpose; templateKey: string }>(presets: readonly T[]) {
  return new Map(
    presets.map((preset) => [preset.templateKey, preset] as const),
  );
}

export function buildLocalScheduledValue(value: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function buildAudienceLabel(value: FounderNotificationCampaignAudience) {
  switch (value) {
    case "all_founders":
      return "All founders";
    case "specific_portals":
      return "Specific founders";
    default:
      return "Suggested segment";
  }
}

export function buildCampaignActionLabel(value: CampaignAction) {
  if (value === "send") return "Run campaign";
  if (value === "schedule") return "Schedule campaign";
  return "Save draft";
}

export function buildDeliveryChannelLabel(value: FounderNotificationCampaignChannel) {
  if (value === "discord") return "Discord agent";
  if (value === "portal") return "In portal only";
  return "Email + portal";
}

export function resolveDefaultDeliveryChannel(
  supportedDeliveryChannels: readonly FounderNotificationCampaignChannel[],
  preferredDeliveryChannel?: FounderNotificationCampaignChannel | null,
) {
  if (preferredDeliveryChannel && supportedDeliveryChannels.includes(preferredDeliveryChannel)) {
    return preferredDeliveryChannel;
  }
  if (supportedDeliveryChannels.includes("portal")) return "portal";
  if (supportedDeliveryChannels.includes("discord")) return "discord";
  return "email";
}

export function buildCampaignReadyMessage(
  action: CampaignAction,
  purpose: FounderNotificationCampaignPurpose,
  deliveryChannel: FounderNotificationCampaignChannel,
) {
  return `Ready to ${action === "send" ? "dispatch" : action === "schedule" ? "schedule" : "save"} ${buildPurposeLabel(purpose).toLowerCase()} via ${buildDeliveryChannelLabel(deliveryChannel).toLowerCase()}.`;
}

export function buildPurposeLabel(value: FounderNotificationCampaignPurpose) {
  switch (value) {
    case "portal_ready":
      return "Portal-ready";
    case "stale_profile_nudge":
      return "Sparse-profile nudge";
    case "context_refresh":
      return "Context refresh";
    default:
      return "Bulk update";
  }
}

export function humanizeCampaignStatus(value: FounderNotificationCampaignStatus) {
  return value.replace(/_/g, " ");
}
