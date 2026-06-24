import type { AcceleratorStaleProfileSignal } from "@/lib/accelerator/background-jobs/stale-profile-signals";
import type { AcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import { filterAcceleratorRecordsByIntakeReview } from "@/lib/accelerator/intake-review";
import type {
  AcceleratorNotificationPreset,
  AcceleratorNotificationPurposeKey,
} from "@/lib/accelerator/productization";
import { buildTenantControllerRecommendations } from "@/lib/accelerator/tenant-controller/build-controller-recommendations";
import type {
  TenantControllerRecommendation,
  TenantPortfolioIndex,
  TenantPortfolioIndexRecord,
} from "@/lib/accelerator/tenant-controller/schema";
import type {
  FounderNotificationCampaignPurpose,
  FounderNotificationCampaignTarget,
} from "./founder-campaigns";

export function isFounderReminderCampaignPurpose(
  purpose: FounderNotificationCampaignPurpose,
) {
  return purpose === "stale_profile_nudge"
    || purpose === "context_refresh"
    || purpose === "update_request";
}

export function isFounderNotificationPurposeAllowedByAdminSettings(args: {
  purpose: FounderNotificationCampaignPurpose;
  settings?: AcceleratorAdminSettings | null;
}) {
  if (!args.settings) {
    return true;
  }

  if (isFounderReminderCampaignPurpose(args.purpose)) {
    return args.settings.notifications.founderReminders;
  }

  return true;
}

export function isFounderNotificationPurposeEnabled(args: {
  purpose: FounderNotificationCampaignPurpose;
  notificationPreset?: AcceleratorNotificationPreset | null;
}) {
  if (!args.notificationPreset) {
    return true;
  }

  return args.notificationPreset.enabledPurposes.includes(
    args.purpose as AcceleratorNotificationPurposeKey,
  );
}

function compareTargets(left: FounderNotificationCampaignTarget, right: FounderNotificationCampaignTarget) {
  return left.portalId.localeCompare(right.portalId)
    || (left.founderName ?? "").localeCompare(right.founderName ?? "")
    || left.startupName.localeCompare(right.startupName);
}

function mapRecordToCampaignTarget(record: TenantPortfolioIndexRecord): FounderNotificationCampaignTarget {
  return {
    portalId: record.portalId,
    portalSlug: record.portalSlug,
    founderName: record.founderName,
    startupName: record.startupName,
    founderEmail: record.founderEmail,
    discordUserId: null,
    discordChannelId: null,
    discordGuildId: null,
    discordDeliverable: false,
    discordValidationReason: null,
  };
}

function filterRecommendationTargets(args: {
  purpose: FounderNotificationCampaignPurpose;
  recommendations: readonly TenantControllerRecommendation[];
}) {
  return args.recommendations.filter((recommendation) => (
    args.purpose === "stale_profile_nudge"
      ? recommendation.capability === "operator_alerts"
      : args.purpose === "context_refresh" || args.purpose === "update_request"
        ? recommendation.capability === "operator_alerts" || recommendation.capability === "cohort_gap_analysis"
        : false
  ));
}

function buildRecommendationMap(
  recommendations: readonly TenantControllerRecommendation[],
) {
  const recommendationsByPortalId = new Map<string, TenantControllerRecommendation>();

  for (const recommendation of recommendations) {
    for (const portalId of recommendation.relatedPortalIds) {
      if (!recommendationsByPortalId.has(portalId)) {
        recommendationsByPortalId.set(portalId, recommendation);
      }
    }
  }

  return recommendationsByPortalId;
}

function buildStaleSignalMap(
  staleSignals: readonly AcceleratorStaleProfileSignal[],
) {
  const signalsByPortalId = new Map<string, AcceleratorStaleProfileSignal>();

  for (const signal of staleSignals) {
    if (signal.status !== "stale" || signalsByPortalId.has(signal.portalId)) {
      continue;
    }

    signalsByPortalId.set(signal.portalId, signal);
  }

  return signalsByPortalId;
}

export function resolveFounderNotificationCampaignTargets(args: {
  index: TenantPortfolioIndex;
  audience: "all_founders" | "segment" | "specific_portals";
  purpose: FounderNotificationCampaignPurpose;
  targetPortalIds?: readonly string[] | null;
  recommendations?: readonly TenantControllerRecommendation[] | null;
  staleSignals?: readonly AcceleratorStaleProfileSignal[] | null;
  settings?: AcceleratorAdminSettings | null;
}) : FounderNotificationCampaignTarget[] {
  if (!isFounderNotificationPurposeAllowedByAdminSettings({
    purpose: args.purpose,
    settings: args.settings,
  })) {
    return [];
  }

  const visibleRecords = filterAcceleratorRecordsByIntakeReview(args.index.records, args.settings);
  const recordsByPortalId = new Map(visibleRecords.map((record) => [record.portalId, record] as const));
  const recommendations = args.recommendations ?? buildTenantControllerRecommendations({
    index: args.index,
    settings: args.settings,
  });
  const sparseProfileNudgesEnabled = args.settings?.promptSparseProfiles ?? true;
  const staleSignalsByPortalId = buildStaleSignalMap(args.staleSignals ?? []);
  const segmentRecommendations = args.purpose === "stale_profile_nudge" && args.audience === "segment" && !sparseProfileNudgesEnabled
    ? []
    : filterRecommendationTargets({
        purpose: args.purpose,
        recommendations,
      });
  const recommendationsByPortalId = buildRecommendationMap(segmentRecommendations);
  const staleSignalPortalIds = (
    args.purpose === "stale_profile_nudge" && args.audience === "segment" && !sparseProfileNudgesEnabled
      ? []
      : [...staleSignalsByPortalId.values()]
          .filter(() => (
            args.purpose === "stale_profile_nudge"
            || args.purpose === "context_refresh"
          ))
          .map((signal) => signal.portalId)
  );

  let portalIds: readonly string[] = [];
  if (args.audience === "all_founders") {
    portalIds = visibleRecords.map((record) => record.portalId);
  } else if (args.audience === "specific_portals") {
    portalIds = args.targetPortalIds ?? [];
  } else {
    portalIds = [
      ...segmentRecommendations.flatMap((recommendation) => recommendation.relatedPortalIds),
      ...staleSignalPortalIds,
    ];
  }

  return [...new Set(portalIds)]
    .map((portalId) => {
      const record = recordsByPortalId.get(portalId);
      if (!record) return null;
      const recommendation = args.audience === "segment"
        ? recommendationsByPortalId.get(portalId) ?? null
        : null;
      const staleSignal = args.audience === "segment"
        ? staleSignalsByPortalId.get(portalId) ?? null
        : null;
      return {
        ...mapRecordToCampaignTarget(record),
        targetWidgetId: staleSignal?.targetWidgetId ?? recommendation?.targetWidgetId ?? null,
        rationale: staleSignal?.rationale ?? recommendation?.rationale ?? null,
      };
    })
    .filter((target): target is NonNullable<typeof target> => Boolean(target))
    .sort(compareTargets);
}
