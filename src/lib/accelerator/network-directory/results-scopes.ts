import type { TenantPortfolioIndexRecord } from "@/lib/accelerator/tenant-controller/schema";
import type { DirectoryScope } from "./search-state";
import type {
  AcceleratorNetworkDirectoryMatch,
  AcceleratorNetworkDirectoryProfile,
  DirectoryScopeCounts,
} from "./types";
import {
  compareDirectoryMatches,
  compareDirectoryProfiles,
  compareDirectoryRecords,
} from "./results-sort";

function isRecent(value: string | null, days: number) {
  if (!value) return false;
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return false;
  return Date.now() - timestamp <= days * 24 * 60 * 60 * 1000;
}

export function isPilotReadyDirectoryProfile(profile: AcceleratorNetworkDirectoryProfile) {
  const stage = profile.stage?.toLowerCase() ?? "";
  return stage.includes("pilot")
    || profile.openTo.some((value) => value.toLowerCase().includes("pilot"));
}

export function isRecentlyActiveDirectoryProfile(profile: AcceleratorNetworkDirectoryProfile) {
  return isRecent(profile.updatedAt, 21) || isRecent(profile.publishedAt, 21);
}

export function isPilotReadyDirectoryRecord(record: TenantPortfolioIndexRecord) {
  const stage = record.stage?.toLowerCase() ?? "";
  return stage.includes("pilot")
    || record.openTo.some((value) => value.toLowerCase().includes("pilot"));
}

export function isRecentlyActiveDirectoryRecord(record: TenantPortfolioIndexRecord) {
  return isRecent(record.updatedAt, 21) || isRecent(record.publishedAt, 21);
}

function buildScopeCounts<T>(
  items: readonly T[],
  isPilotReady: (item: T) => boolean,
  isRecentlyActive: (item: T) => boolean,
): DirectoryScopeCounts {
  let pilot = 0;
  let recent = 0;

  for (const item of items) {
    if (isPilotReady(item)) pilot += 1;
    if (isRecentlyActive(item)) recent += 1;
  }

  return { all: items.length, pilot, recent, smart: items.length };
}

export function buildDirectoryScopeCounts(
  matches: readonly AcceleratorNetworkDirectoryMatch[],
) {
  return buildScopeCounts(
    matches,
    (match) => isPilotReadyDirectoryProfile(match.profile),
    (match) => isRecentlyActiveDirectoryProfile(match.profile),
  );
}

export function buildDirectoryProfileScopeCounts(
  profiles: readonly AcceleratorNetworkDirectoryProfile[],
) {
  return buildScopeCounts(profiles, isPilotReadyDirectoryProfile, isRecentlyActiveDirectoryProfile);
}

export function buildDirectoryRecordScopeCounts(
  records: readonly TenantPortfolioIndexRecord[],
) {
  return buildScopeCounts(records, isPilotReadyDirectoryRecord, isRecentlyActiveDirectoryRecord);
}

export function applyDirectoryScope(
  matches: readonly AcceleratorNetworkDirectoryMatch[],
  scope: DirectoryScope,
) {
  if (scope === "pilot") {
    return matches.filter((match) => isPilotReadyDirectoryProfile(match.profile));
  }
  if (scope === "recent") {
    return matches.filter((match) => isRecentlyActiveDirectoryProfile(match.profile));
  }
  if (scope === "smart") {
    return [...matches].sort(compareDirectoryMatches);
  }
  return [...matches];
}

export function applyDirectoryProfileScope(
  profiles: readonly AcceleratorNetworkDirectoryProfile[],
  scope: DirectoryScope,
) {
  if (scope === "pilot") {
    return profiles.filter(isPilotReadyDirectoryProfile);
  }
  if (scope === "recent") {
    return profiles.filter(isRecentlyActiveDirectoryProfile);
  }
  return [...profiles].sort(compareDirectoryProfiles);
}

export function applyDirectoryRecordScope(
  records: readonly TenantPortfolioIndexRecord[],
  scope: DirectoryScope,
) {
  if (scope === "pilot") {
    return records.filter(isPilotReadyDirectoryRecord);
  }
  if (scope === "recent") {
    return records.filter(isRecentlyActiveDirectoryRecord);
  }
  return [...records].sort(compareDirectoryRecords);
}

export function buildPassiveDirectoryMatch(
  profile: AcceleratorNetworkDirectoryProfile,
): AcceleratorNetworkDirectoryMatch {
  return {
    profile,
    score: 0,
    reasons: [],
    relationshipSummary: null,
    matchedSignals: [],
    inferenceMode: "rules",
    inferenceProvider: null,
    inferenceModel: null,
    confidence: null,
  };
}
