import type { AcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import type { AcceleratorStaleProfileSignal } from "@/lib/accelerator/background-jobs/stale-profile-signals";
import {
  applyAcceleratorTerminologyText,
  getAcceleratorTerminologyProfile,
  type AcceleratorNotificationPreset,
} from "@/lib/accelerator/productization";
import { buildTenantControllerRecommendations } from "@/lib/accelerator/tenant-controller/build-controller-recommendations";
import type {
  TenantControllerRecommendation,
  TenantPortfolioIndex,
} from "@/lib/accelerator/tenant-controller/schema";
import {
} from "./founder-campaigns";
import type { FounderNotificationCampaignRunSummary } from "./founder-campaign-records";
import type { FounderNotificationCampaignTemplateRecord } from "./founder-campaign-templates";
import {
  buildFounderCampaignConsoleManualPresets,
  buildFounderCampaignConsoleQuestionnairePresets,
} from "./build-founder-campaign-console-data-presets";
import {
  buildFounderCampaignPortalOptions,
} from "./build-founder-campaign-console-data-shared";
export type {
  FounderCampaignConsoleData,
  FounderCampaignConsolePortalOption,
  FounderCampaignConsolePreset,
  FounderCampaignConsolePresetSource,
} from "./build-founder-campaign-console-data-types";
import type {
  FounderCampaignConsoleData,
  FounderCampaignDiscordEligibilityByPortalId,
} from "./build-founder-campaign-console-data-types";

export function buildFounderCampaignConsoleData(args: {
  index: TenantPortfolioIndex;
  recommendations?: readonly TenantControllerRecommendation[];
  staleSignals?: readonly AcceleratorStaleProfileSignal[];
  notificationPreset?: AcceleratorNotificationPreset | null;
  settings?: AcceleratorAdminSettings | null;
  templates?: readonly FounderNotificationCampaignTemplateRecord[];
  recentRuns?: readonly FounderNotificationCampaignRunSummary[];
  discordEligibilityByPortalId?: FounderCampaignDiscordEligibilityByPortalId;
}): FounderCampaignConsoleData {
  const terminologyProfile = getAcceleratorTerminologyProfile(
    args.notificationPreset?.terminologyProfileKey ?? "default_founder_networking_v1",
  ) ?? getAcceleratorTerminologyProfile("default_founder_networking_v1")!;
  const t = (text: string) => applyAcceleratorTerminologyText({
    profile: terminologyProfile,
    text,
  });
  const tenantId = args.index.tenant.id;
  const recommendations = args.recommendations ?? buildTenantControllerRecommendations({
    index: args.index,
    settings: args.settings,
  });

  return {
    tenantId,
    tenantName: args.index.tenant.name,
    portalOptions: buildFounderCampaignPortalOptions({
      index: args.index,
      discordEligibilityByPortalId: args.discordEligibilityByPortalId,
    }),
    presets: [
      ...buildFounderCampaignConsoleManualPresets({
        index: args.index,
        recommendations,
        staleSignals: args.staleSignals,
        notificationPreset: args.notificationPreset,
        settings: args.settings,
        templates: args.templates,
        recentRuns: args.recentRuns,
        discordEligibilityByPortalId: args.discordEligibilityByPortalId,
        translate: t,
      }),
      ...buildFounderCampaignConsoleQuestionnairePresets({
        index: args.index,
        recommendations,
        staleSignals: args.staleSignals,
        notificationPreset: args.notificationPreset,
        settings: args.settings,
        templates: args.templates,
        recentRuns: args.recentRuns,
        translate: t,
      }),
    ],
  };
}
