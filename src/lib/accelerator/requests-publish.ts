import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildAcceleratorRequestCycleKey,
  buildAcceleratorRequestCycleLabel,
  computeAcceleratorRequestNextRunAt,
  type AcceleratorRequestConfig,
} from "@/lib/accelerator/request-config";
import {
  buildFounderQuestionnaireDefinitionFromTemplate,
  buildQuestionnaireCampaignTemplateKey,
  type AcceleratorQuestionnaireTemplateRecord,
} from "@/lib/accelerator/questionnaire-templates";
import {
  buildFounderNotificationCampaign,
  recordFounderNotificationCampaign,
  resolveFounderNotificationCampaignTargets,
} from "@/lib/accelerator/notifications/founder-campaigns";
import { persistFounderNotificationCampaignRecord } from "@/lib/accelerator/notifications/founder-campaign-records";
import {
  queueFounderNotificationCampaignDeliveries,
  type FounderCampaignDeliveryQueueResult,
} from "@/lib/accelerator/notifications/founder-campaign-deliveries";
import type { AcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import type { AcceleratorNotificationPreset } from "@/lib/accelerator/productization";
import type { TenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/schema";
import {
  buildAcceleratorRequestTemplateAudience,
  readAcceleratorRequestConfigForTemplate,
  readString,
} from "@/lib/accelerator/requests-shared";

export async function publishAcceleratorRequestCampaignRun(args: {
  db: SupabaseClient;
  template: AcceleratorQuestionnaireTemplateRecord;
  actorUserId: string;
  actorType?: "user" | "system";
  tenant: {
    id: string;
    name: string;
    slug: string;
    hostname: string | null;
  };
  index: TenantPortfolioIndex;
  adminSettings?: AcceleratorAdminSettings | null;
  notificationPreset?: AcceleratorNotificationPreset | null;
  currentHost?: string | null;
  runAt?: Date | null;
  scheduledAt?: string | null;
  mode: "send" | "schedule";
  config?: AcceleratorRequestConfig | null;
}) {
  const config = args.config ?? readAcceleratorRequestConfigForTemplate(args.template);
  const questionnaire = buildFounderQuestionnaireDefinitionFromTemplate(args.template);
  if (!questionnaire) {
    throw new Error("This request cannot be published because it has no portal-safe questionnaire content.");
  }

  const targets = resolveFounderNotificationCampaignTargets({
    index: args.index,
    audience: buildAcceleratorRequestTemplateAudience(config),
    purpose: "update_request",
    targetPortalIds: config.targetMode === "specific_portals" ? config.targetPortalIds : [],
    settings: args.adminSettings ?? null,
  });

  if (targets.length === 0) {
    throw new Error("No founder portals matched the selected request audience.");
  }

  const runAt = args.runAt ?? (
    args.mode === "schedule" && args.scheduledAt
      ? new Date(args.scheduledAt)
      : computeAcceleratorRequestNextRunAt({ config }) ?? new Date()
  );
  const cycleKey = buildAcceleratorRequestCycleKey({
    questionnaireSlug: args.template.questionnaireSlug,
    config,
    runAt,
  });
  const cycleLabel = buildAcceleratorRequestCycleLabel({
    config,
    runAt,
  });

  const campaign = buildFounderNotificationCampaign({
    tenantId: args.tenant.id,
    audience: buildAcceleratorRequestTemplateAudience(config),
    purpose: "update_request",
    status: args.mode === "send" ? "sent" : "scheduled",
    deliveryChannel: "portal",
    targetPortalIds: targets.map((target) => target.portalId),
    subject: args.template.title,
    body: args.template.description,
    questionnaire,
    scheduledAt: args.mode === "schedule" ? (args.scheduledAt ?? runAt.toISOString()) : null,
    sentAt: args.mode === "send" ? runAt.toISOString() : null,
    notificationPreset: args.notificationPreset ?? null,
  });

  const dispatchResult = await recordFounderNotificationCampaign({
    db: args.db,
    campaign,
    targets,
    actorId: args.actorUserId,
    actorType: args.actorType ?? "user",
  });

  const deliverySummary: FounderCampaignDeliveryQueueResult = await queueFounderNotificationCampaignDeliveries({
    db: args.db,
    campaign,
    targets,
    tenantName: readString(args.tenant.name) ?? args.tenant.slug,
    tenantSlug: args.tenant.slug,
    tenantHostname: args.tenant.hostname ?? null,
    actorUserId: args.actorUserId,
    currentHost: args.currentHost ?? null,
    notificationPreset: args.notificationPreset ?? null,
  });

  await persistFounderNotificationCampaignRecord({
    db: args.db,
    campaign: dispatchResult.campaign,
    targets,
    actorUserId: args.actorUserId,
    deliverySummary,
    metadata: {
      action: args.mode === "send" ? "send" : "schedule",
      templateKey: buildQuestionnaireCampaignTemplateKey(args.template.questionnaireSlug),
      deliveryChannel: "portal",
      questionnaireTemplateId: args.template.id,
      questionnaireTemplateSlug: args.template.questionnaireSlug,
      questionnaireTemplateTitle: args.template.title,
      requestType: config.requestType,
      cycleKey,
      cycleLabel,
      source: "request_builder",
      dueAt: runAt.toISOString(),
      scheduleSnapshot: config.schedule,
      targetMode: config.targetMode,
    },
  });

  return {
    campaign: dispatchResult.campaign,
    cycleKey,
    cycleLabel,
    deliverySummary,
    targets,
  };
}
