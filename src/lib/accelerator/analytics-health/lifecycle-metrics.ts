import type {
  FounderProfileAnalyticsSnapshot,
  LifecycleMetrics,
} from "./schema";
import { hoursBetween, median, roundTo } from "./utils";

export function buildLifecycleMetrics(founderProfiles: readonly FounderProfileAnalyticsSnapshot[]) : LifecycleMetrics {
  const intakeToPortalReady = founderProfiles
    .map((profile) => hoursBetween(profile.lifecycle.intakeAt, profile.lifecycle.portalReadyAt))
    .filter((value): value is number => value !== null);
  const intakeToStrongProfile = founderProfiles
    .map((profile) => hoursBetween(profile.lifecycle.intakeAt, profile.lifecycle.strongProfileReachedAt))
    .filter((value): value is number => value !== null);
  const portalReadyToUpdate = founderProfiles
    .map((profile) => hoursBetween(profile.lifecycle.portalReadyAt, profile.lifecycle.firstMeaningfulUpdateAt))
    .filter((value): value is number => value !== null);

  return {
    medianTimeFromIntakeToPortalReadyHours: median(intakeToPortalReady) === null
      ? null
      : roundTo(median(intakeToPortalReady)!, 2),
    medianTimeFromIntakeToStrongNetworkingProfileHours: median(intakeToStrongProfile) === null
      ? null
      : roundTo(median(intakeToStrongProfile)!, 2),
    medianTimeFromPortalReadyToFirstMeaningfulUpdateHours: median(portalReadyToUpdate) === null
      ? null
      : roundTo(median(portalReadyToUpdate)!, 2),
  };
}

