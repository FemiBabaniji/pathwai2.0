import type { AcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import type { AcceleratorStaleProfileSignal } from "@/lib/accelerator/background-jobs/stale-profile-signals";
import {
  buildFounderNotificationCampaign,
  isFounderNotificationPurposeAllowedByAdminSettings,
  resolveFounderNotificationCampaignTargets,
  type FounderNotificationCampaignAudience,
  type FounderNotificationCampaignPurpose,
} from "./founder-campaigns";
import type { FounderNotificationCampaignRunSummary } from "./founder-campaign-records";
import type { FounderNotificationCampaignTemplateRecord } from "./founder-campaign-templates";
import type {
  FounderCampaignConsolePreset,
  FounderCampaignDiscordEligibilityByPortalId,
} from "./build-founder-campaign-console-data-types";
import type { AcceleratorNotificationPreset } from "@/lib/accelerator/productization";
import type {
  TenantControllerRecommendation,
  TenantPortfolioIndex,
} from "@/lib/accelerator/tenant-controller/schema";
import {
  buildManualPresetCopy,
  buildQuestionnairePresetCopy,
  buildRecentRunsByPurpose,
  buildRecentRunsByTemplateKey,
  decoratePreviewTargets,
  readQuestionnaireAutomationPreset,
  readString,
  readSupportedDeliveryChannels,
} from "./build-founder-campaign-console-data-shared";

export function buildFounderCampaignConsoleManualPresets(args: {
  index: TenantPortfolioIndex;
  recommendations: readonly TenantControllerRecommendation[];
  staleSignals?: readonly AcceleratorStaleProfileSignal[];
  notificationPreset?: AcceleratorNotificationPreset | null;
  settings?: AcceleratorAdminSettings | null;
  templates?: readonly FounderNotificationCampaignTemplateRecord[];
  recentRuns?: readonly FounderNotificationCampaignRunSummary[];
  discordEligibilityByPortalId?: FounderCampaignDiscordEligibilityByPortalId;
  translate: (text: string) => string;
}) {
  const tenantId = args.index.tenant.id;
  const templates = args.templates ?? [];
  const templatesByPurpose = new Map(
    templates
      .filter((template) => template.templateKey === template.purpose)
      .map((template) => [template.purpose, template] as const),
  );
  const recentRunsByTemplateKey = buildRecentRunsByTemplateKey(args.recentRuns ?? []);
  const recentRunsByPurpose = buildRecentRunsByPurpose(args.recentRuns ?? []);
  const presetConfigs: Array<{
    purpose: FounderNotificationCampaignPurpose;
    audience: FounderNotificationCampaignAudience;
  }> = [
    { purpose: "portal_ready", audience: "all_founders" },
    { purpose: "stale_profile_nudge", audience: "segment" },
    { purpose: "context_refresh", audience: "segment" },
    { purpose: "update_request", audience: "all_founders" },
  ];

  return presetConfigs
    .filter((config) => (
      isFounderNotificationPurposeAllowedByAdminSettings({
        purpose: config.purpose,
        settings: args.settings,
      })
      && (
        args.notificationPreset
          ? args.notificationPreset.enabledPurposes.includes(config.purpose)
          : true
      )
    ))
    .map((config) => {
      const template = templatesByPurpose.get(config.purpose) ?? null;
      const targets = resolveFounderNotificationCampaignTargets({
        index: args.index,
        audience: template?.audience ?? config.audience,
        purpose: config.purpose,
        targetPortalIds: template?.targetPortalIds ?? [],
        recommendations: args.recommendations,
        staleSignals: args.staleSignals,
        settings: args.settings,
      });
      const campaign = buildFounderNotificationCampaign({
        tenantId,
        audience: template?.audience ?? config.audience,
        purpose: config.purpose,
        deliveryChannel: template?.deliveryChannel ?? undefined,
        targetPortalIds: template?.audience === "specific_portals"
          ? template.targetPortalIds
          : targets.map((target) => target.portalId),
        subject: template?.subject ?? null,
        body: template?.body ?? null,
        questionnaire: template?.questionnaire ?? null,
        notificationPreset: args.notificationPreset ?? null,
      });
      const copy = buildManualPresetCopy(config.purpose);

      return {
        templateId: template?.id ?? null,
        templateKey: template?.templateKey ?? config.purpose,
        purpose: config.purpose,
        audience: template?.audience ?? config.audience,
        source: "manual",
        isActive: (template?.status ?? "active") === "active",
        title: template?.title ?? args.translate(copy.title),
        description: template?.description ?? args.translate(copy.description),
        subject: campaign.subject,
        body: campaign.body,
        deliveryChannel: template?.deliveryChannel ?? (readSupportedDeliveryChannels({
          purpose: config.purpose,
          source: "manual",
        }).includes("discord") ? "discord" : "email"),
        questionnaire: template?.questionnaire ?? null,
        questionnaireTemplateId: null,
        questionnaireTemplateSlug: null,
        questionnaireTemplateTitle: null,
        automationPreset: null,
        targetCount: targets.length,
        discordEligibleTargetCount: targets.filter((target) => (
          args.discordEligibilityByPortalId?.get(target.portalId)?.[config.purpose]?.deliverable ?? false
        )).length,
        targetPortalIds: template?.audience === "specific_portals"
          ? [...template.targetPortalIds]
          : targets.map((target) => target.portalId),
        supportedDeliveryChannels: readSupportedDeliveryChannels({
          purpose: config.purpose,
          source: "manual",
        }),
        previewTargets: decoratePreviewTargets({
          discordEligibilityByPortalId: args.discordEligibilityByPortalId,
          purpose: config.purpose,
          targets,
        }),
        recentRuns: recentRunsByTemplateKey.get(template?.templateKey ?? config.purpose)
          ?? recentRunsByPurpose.get(config.purpose)
          ?? [],
      } satisfies FounderCampaignConsolePreset;
    });
}

export function buildFounderCampaignConsoleQuestionnairePresets(args: {
  index: TenantPortfolioIndex;
  recommendations: readonly TenantControllerRecommendation[];
  staleSignals?: readonly AcceleratorStaleProfileSignal[];
  notificationPreset?: AcceleratorNotificationPreset | null;
  settings?: AcceleratorAdminSettings | null;
  templates?: readonly FounderNotificationCampaignTemplateRecord[];
  recentRuns?: readonly FounderNotificationCampaignRunSummary[];
  translate: (text: string) => string;
}) {
  const tenantId = args.index.tenant.id;
  const recentRunsByTemplateKey = buildRecentRunsByTemplateKey(args.recentRuns ?? []);

  return (args.templates ?? [])
    .filter((template) => {
      const metadata = template.metadata;
      return readString(metadata.source) === "questionnaire_automation"
        && template.purpose === "update_request"
        && template.templateKey !== template.purpose
        && readString(metadata.questionnaireTemplateSlug);
    })
    .map((template) => {
      const metadata = template.metadata;
      const questionnaireTemplateId = readString(metadata.questionnaireTemplateId);
      const questionnaireTemplateSlug = readString(metadata.questionnaireTemplateSlug);
      const questionnaireTemplateTitle = readString(metadata.questionnaireTemplateTitle) ?? template.title;
      const automationPreset = readQuestionnaireAutomationPreset(metadata);
      const targets = resolveFounderNotificationCampaignTargets({
        index: args.index,
        audience: template.audience,
        purpose: template.purpose,
        targetPortalIds: template.targetPortalIds,
        recommendations: args.recommendations,
        staleSignals: args.staleSignals,
        settings: args.settings,
      });
      const campaign = buildFounderNotificationCampaign({
        tenantId,
        audience: template.audience,
        purpose: template.purpose,
        deliveryChannel: template.deliveryChannel,
        targetPortalIds: template.audience === "specific_portals"
          ? template.targetPortalIds
          : targets.map((target) => target.portalId),
        subject: template.subject,
        body: template.body,
        questionnaire: template.questionnaire ?? null,
        notificationPreset: args.notificationPreset ?? null,
      });
      const copy = buildQuestionnairePresetCopy({
        automationPreset,
        title: questionnaireTemplateTitle,
      });

      return {
        templateId: template.id,
        templateKey: template.templateKey,
        purpose: template.purpose,
        audience: template.audience,
        source: "questionnaire_automation",
        isActive: template.status === "active",
        title: template.title || copy.title,
        description: template.description || args.translate(copy.description),
        subject: campaign.subject,
        body: campaign.body,
        deliveryChannel: template.deliveryChannel,
        questionnaire: template.questionnaire ?? null,
        questionnaireTemplateId,
        questionnaireTemplateSlug,
        questionnaireTemplateTitle,
        automationPreset,
        targetCount: targets.length,
        discordEligibleTargetCount: 0,
        targetPortalIds: template.audience === "specific_portals"
          ? [...template.targetPortalIds]
          : targets.map((target) => target.portalId),
        supportedDeliveryChannels: readSupportedDeliveryChannels({
          purpose: template.purpose,
          source: "questionnaire_automation",
        }),
        previewTargets: targets.slice(0, 4).map((target) => ({
          ...target,
          discordDeliverable: false,
          discordValidationReason: null,
          discordUserId: null,
          discordChannelId: null,
          discordGuildId: null,
        })),
        recentRuns: recentRunsByTemplateKey.get(template.templateKey) ?? [],
      } satisfies FounderCampaignConsolePreset;
    })
    .sort((left, right) => (
      left.title.localeCompare(right.title)
      || left.templateKey.localeCompare(right.templateKey)
    ));
}
