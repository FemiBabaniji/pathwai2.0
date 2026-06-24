import type {
  FounderNotificationCampaignAudience,
  FounderNotificationCampaignChannel,
  FounderNotificationCampaignPurpose,
  FounderNotificationCampaignStatus,
  FounderNotificationCampaignTarget,
} from "@/lib/accelerator/notifications/founder-campaigns";
import type {
  FounderQuestionnaireDefinition,
  FounderQuestionnaireSubmissionChannel,
} from "@/lib/accelerator/portfolio";

export type FounderCampaignConsoleResponse = {
  template?: {
    id: string;
    templateKey: string;
    status: "active" | "inactive";
  } | null;
  campaign: {
    id: string;
    purpose: FounderNotificationCampaignPurpose;
    audience: FounderNotificationCampaignAudience;
    status: FounderNotificationCampaignStatus;
    deliveryChannel: FounderNotificationCampaignChannel;
    targetPortalIds: readonly string[];
    subject: string;
    body: string;
    questionnaire?: FounderQuestionnaireDefinition | null;
    scheduledAt?: string | null;
    sentAt?: string | null;
  };
  targets: readonly FounderNotificationCampaignTarget[];
  eventTypes: readonly string[];
  deliverySummary?: Record<string, unknown>;
  recipientStates?: readonly {
    portalId: string;
    founderName: string | null;
    founderEmail: string | null;
    startupName: string;
    status: "requested" | "due" | "done";
    submissionChannel: FounderQuestionnaireSubmissionChannel | null;
    submittedAt: string | null;
  }[];
};

export type CampaignAction = "create" | "schedule" | "send";
