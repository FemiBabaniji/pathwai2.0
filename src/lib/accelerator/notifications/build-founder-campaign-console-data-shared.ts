import type { AcceleratorQuestionnaireAutomationPreset } from "@/lib/accelerator/questionnaire-templates";
import type { TenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/schema";
import type {
  FounderNotificationCampaignChannel,
  FounderNotificationCampaignPurpose,
  FounderNotificationCampaignTarget,
} from "./founder-campaigns";
import type { FounderNotificationCampaignRunSummary } from "./founder-campaign-records";
import type {
  FounderCampaignConsolePortalOption,
  FounderCampaignDiscordEligibilityByPortalId,
  FounderCampaignConsolePresetSource,
} from "./build-founder-campaign-console-data-types";

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function comparePortalOptions(
  left: FounderCampaignConsolePortalOption,
  right: FounderCampaignConsolePortalOption,
) {
  return left.startupName.localeCompare(right.startupName)
    || (left.founderName ?? "").localeCompare(right.founderName ?? "")
    || left.portalId.localeCompare(right.portalId);
}

export function buildFounderCampaignPortalOptions(args: {
  index: TenantPortfolioIndex;
  discordEligibilityByPortalId?: FounderCampaignDiscordEligibilityByPortalId;
}) {
  return args.index.records
    .map((record) => ({
      portalId: record.portalId,
      portalSlug: record.portalSlug,
      founderName: record.founderName,
      founderEmail: record.founderEmail,
      startupName: record.startupName,
      discordDeliveryByPurpose: {
        portal_ready: {
          deliverable: false,
          reason: "Portal-ready notifications stay on email.",
        },
        update_request: {
          deliverable: args.discordEligibilityByPortalId?.get(record.portalId)?.update_request?.deliverable ?? false,
          reason: args.discordEligibilityByPortalId?.get(record.portalId)?.update_request?.reason ?? null,
        },
        context_refresh: {
          deliverable: args.discordEligibilityByPortalId?.get(record.portalId)?.context_refresh?.deliverable ?? false,
          reason: args.discordEligibilityByPortalId?.get(record.portalId)?.context_refresh?.reason ?? null,
        },
        stale_profile_nudge: {
          deliverable: args.discordEligibilityByPortalId?.get(record.portalId)?.stale_profile_nudge?.deliverable ?? false,
          reason: args.discordEligibilityByPortalId?.get(record.portalId)?.stale_profile_nudge?.reason ?? null,
        },
      },
    }))
    .sort(comparePortalOptions);
}

export function buildManualPresetCopy(purpose: FounderNotificationCampaignPurpose) {
  switch (purpose) {
    case "portal_ready":
      return {
        title: "Portal-ready notification",
        description: "Reissue the networking portal-ready message for a cohort import, template refresh, or manually selected founders.",
      };
    case "stale_profile_nudge":
      return {
        title: "Sparse-profile nudge",
        description: "Prompt low-signal founders to fill the networking fields that most affect matching and operator support.",
      };
    case "context_refresh":
      return {
        title: "Context refresh request",
        description: "Ask founders with meaningful open needs or stale signals to share traction, positioning, and current asks.",
      };
    default:
      return {
        title: "Bulk update request",
        description: "Send a broader campaign asking founders to refresh their networking profile and confirm what has changed.",
      };
  }
}

export function readQuestionnaireAutomationPreset(
  metadata: Record<string, unknown>,
): AcceleratorQuestionnaireAutomationPreset | null {
  switch (metadata.automationPreset) {
    case "weekly":
    case "quarterly":
    case "readiness_threshold":
    case "goal_completion":
      return metadata.automationPreset;
    default:
      return null;
  }
}

export function buildQuestionnairePresetCopy(args: {
  automationPreset: AcceleratorQuestionnaireAutomationPreset | null;
  title: string;
}) {
  switch (args.automationPreset) {
    case "weekly":
      return {
        title: args.title,
        description: "Automated weekly questionnaire that creates a founder portal request and can optionally notify founders by email.",
      };
    case "quarterly":
      return {
        title: args.title,
        description: "Quarterly questionnaire automation that creates a founder portal request for each targeted founder and can optionally notify them by email.",
      };
    case "readiness_threshold":
      return {
        title: args.title,
        description: "Triggered questionnaire that creates a founder portal request when a founder crosses the readiness threshold, with optional email notification.",
      };
    case "goal_completion":
      return {
        title: args.title,
        description: "Triggered questionnaire that creates a founder portal request when a founder completes a tracked goal, with optional email notification.",
      };
    default:
      return {
        title: args.title,
        description: "Automated questionnaire request that stays in the founder portal request flow and can optionally notify founders by email.",
      };
  }
}

export function readSupportedDeliveryChannels(args: {
  purpose: FounderNotificationCampaignPurpose;
  source: FounderCampaignConsolePresetSource;
}): readonly FounderNotificationCampaignChannel[] {
  if (args.source === "questionnaire_automation") {
    return ["portal", "email"];
  }

  if (args.purpose === "portal_ready") {
    return ["email"];
  }

  return ["email", "discord"];
}

export function buildRecentRunsByTemplateKey(
  recentRuns: readonly FounderNotificationCampaignRunSummary[],
) {
  const runsByTemplateKey = new Map<string, FounderNotificationCampaignRunSummary[]>();

  for (const run of recentRuns) {
    const templateKey = readString(run.templateKey);
    if (!templateKey) continue;
    const bucket = runsByTemplateKey.get(templateKey) ?? [];
    bucket.push(run);
    runsByTemplateKey.set(templateKey, bucket);
  }

  return runsByTemplateKey;
}

export function buildRecentRunsByPurpose(
  recentRuns: readonly FounderNotificationCampaignRunSummary[],
) {
  const runsByPurpose = new Map<FounderNotificationCampaignPurpose, FounderNotificationCampaignRunSummary[]>();

  for (const run of recentRuns) {
    const bucket = runsByPurpose.get(run.purpose) ?? [];
    bucket.push(run);
    runsByPurpose.set(run.purpose, bucket);
  }

  return runsByPurpose;
}

export function decoratePreviewTargets(args: {
  discordEligibilityByPortalId?: FounderCampaignDiscordEligibilityByPortalId;
  purpose: FounderNotificationCampaignPurpose;
  targets: readonly FounderNotificationCampaignTarget[];
}) {
  return args.targets.slice(0, 4).map((target) => {
    const eligibility = args.discordEligibilityByPortalId?.get(target.portalId)?.[args.purpose];
    return {
      ...target,
      discordDeliverable: eligibility?.deliverable ?? false,
      discordValidationReason: eligibility?.reason ?? null,
      discordUserId: eligibility?.discordUserId ?? null,
      discordChannelId: eligibility?.discordChannelId ?? null,
      discordGuildId: eligibility?.discordGuildId ?? null,
    } satisfies FounderNotificationCampaignTarget;
  });
}
