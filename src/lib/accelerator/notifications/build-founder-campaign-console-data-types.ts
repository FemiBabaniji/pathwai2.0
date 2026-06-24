import type { DiscordFounderCampaignRecipientResolution } from "@/lib/accelerator/discord-agent/campaigns";
import type { AcceleratorQuestionnaireAutomationPreset } from "@/lib/accelerator/questionnaire-templates";
import type {
  FounderNotificationCampaignAudience,
  FounderNotificationCampaignChannel,
  FounderNotificationCampaignPurpose,
  FounderNotificationCampaignTarget,
} from "./founder-campaigns";
import type { FounderNotificationCampaignRunSummary } from "./founder-campaign-records";
import type { FounderNotificationCampaignTemplateRecord } from "./founder-campaign-templates";

export type FounderCampaignConsolePortalOption = {
  portalId: string;
  portalSlug: string;
  founderName: string | null;
  founderEmail: string | null;
  startupName: string;
  discordDeliveryByPurpose: Partial<Record<FounderNotificationCampaignPurpose, {
    deliverable: boolean;
    reason: string | null;
  }>>;
};

export type FounderCampaignConsolePresetSource =
  | "manual"
  | "questionnaire_automation";

export type FounderCampaignConsolePreset = {
  templateId: string | null;
  templateKey: string;
  purpose: FounderNotificationCampaignPurpose;
  audience: FounderNotificationCampaignAudience;
  source: FounderCampaignConsolePresetSource;
  isActive: boolean;
  title: string;
  description: string;
  subject: string;
  body: string;
  deliveryChannel: FounderNotificationCampaignChannel;
  questionnaire: FounderNotificationCampaignTemplateRecord["questionnaire"];
  questionnaireTemplateId: string | null;
  questionnaireTemplateSlug: string | null;
  questionnaireTemplateTitle: string | null;
  automationPreset: AcceleratorQuestionnaireAutomationPreset | null;
  targetCount: number;
  discordEligibleTargetCount: number;
  targetPortalIds: readonly string[];
  supportedDeliveryChannels: readonly FounderNotificationCampaignChannel[];
  previewTargets: readonly FounderNotificationCampaignTarget[];
  recentRuns: readonly FounderNotificationCampaignRunSummary[];
};

export type FounderCampaignConsoleData = {
  tenantId: string;
  tenantName: string;
  portalOptions: readonly FounderCampaignConsolePortalOption[];
  presets: readonly FounderCampaignConsolePreset[];
};

export type FounderCampaignDiscordEligibilityByPortalId =
  ReadonlyMap<string, Partial<Record<FounderNotificationCampaignPurpose, DiscordFounderCampaignRecipientResolution>>>;
