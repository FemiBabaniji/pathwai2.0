import type { TenantPortfolioIndexRecord } from "@/lib/accelerator/tenant-controller/schema";
import {
  buildAcceleratorFounderStartupIdentityFingerprint,
} from "@/lib/accelerator/discovery-identity";
import { buildDirectoryRecordScopeCounts } from "./results";
import type {
  AcceleratorNetworkDirectoryStats,
} from "./types";

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function buildDirectoryStats(
  records: readonly TenantPortfolioIndexRecord[],
): AcceleratorNetworkDirectoryStats {
  let openToIntroProfiles = 0;
  let expertiseProfiles = 0;
  let supportProfiles = 0;

  for (const record of records) {
    if (record.openTo.length > 0) openToIntroProfiles += 1;
    if (record.expertiseOffered.length > 0) expertiseProfiles += 1;
    if (record.supportAreas.length > 0) supportProfiles += 1;
  }

  return {
    totalProfiles: records.length,
    openToIntroProfiles,
    expertiseProfiles,
    supportProfiles,
    scopeCounts: buildDirectoryRecordScopeCounts(records),
  };
}

export function resolveSourceRecord(args: {
  fromSlug: string | null;
  reviewedRecords: readonly TenantPortfolioIndexRecord[];
  visibleRecords: readonly TenantPortfolioIndexRecord[];
}) {
  if (!args.fromSlug) return null;

  const directRecord =
    args.visibleRecords.find((record) => record.portalSlug.toLowerCase() === args.fromSlug) ?? null;
  if (directRecord) return directRecord;

  const sourceRecord =
    args.reviewedRecords.find((record) => record.portalSlug.toLowerCase() === args.fromSlug) ?? null;
  if (!sourceRecord) return null;

  const fingerprint = buildAcceleratorFounderStartupIdentityFingerprint({
    founderName: sourceRecord.founderName,
    startupName: sourceRecord.startupName,
    fallbackId: sourceRecord.portalId,
  });

  return args.visibleRecords.find((record) => (
    buildAcceleratorFounderStartupIdentityFingerprint({
      founderName: record.founderName,
      startupName: record.startupName,
      fallbackId: record.portalId,
    }) === fingerprint
  )) ?? null;
}
