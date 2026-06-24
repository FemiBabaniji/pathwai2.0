import type { FounderQuestionnaireDefinition } from "@/lib/accelerator/portfolio/schema";
export {
  buildFounderNotificationCampaign,
  FOUNDER_NOTIFICATION_CAMPAIGN_EVENT_TYPES,
  recordFounderNotificationCampaign,
} from "./founder-campaigns-helpers";
export {
  isFounderNotificationPurposeAllowedByAdminSettings,
  isFounderNotificationPurposeEnabled,
  isFounderReminderCampaignPurpose,
  resolveFounderNotificationCampaignTargets,
} from "./founder-campaign-targets";

export type FounderNotificationCampaignAudience = "all_founders" | "segment" | "specific_portals";
export type FounderNotificationCampaignPurpose =
  | "portal_ready"
  | "update_request"
  | "context_refresh"
  | "stale_profile_nudge";
export type FounderNotificationCampaignStatus = "draft" | "scheduled" | "sent" | "cancelled";
export type FounderNotificationCampaignChannel = "email" | "discord" | "portal";

export type FounderNotificationCampaign = {
  id: string;
  tenantId: string;
  audience: FounderNotificationCampaignAudience;
  purpose: FounderNotificationCampaignPurpose;
  status: FounderNotificationCampaignStatus;
  deliveryChannel: FounderNotificationCampaignChannel;
  targetPortalIds: readonly string[];
  subject: string;
  body: string;
  questionnaire?: FounderQuestionnaireDefinition | null;
  scheduledAt?: string | null;
  sentAt?: string | null;
};

export type FounderNotificationCampaignTarget = {
  portalId: string;
  portalSlug: string;
  founderName: string | null;
  startupName: string;
  founderEmail: string | null;
  targetWidgetId?: string | null;
  rationale?: string | null;
  discordUserId?: string | null;
  discordChannelId?: string | null;
  discordGuildId?: string | null;
  discordDeliverable?: boolean;
  discordValidationReason?: string | null;
};

export type FounderNotificationCampaignDispatchResult = {
  campaign: FounderNotificationCampaign;
  targets: readonly FounderNotificationCampaignTarget[];
  eventTypes: readonly string[];
  eventIds: readonly string[];
};
