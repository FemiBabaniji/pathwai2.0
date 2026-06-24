import type { TenantPortfolioIndexRecord } from "@/lib/accelerator/tenant-controller/schema";
import type {
  AcceleratorNetworkDirectoryMatch,
  AcceleratorNetworkDirectoryProfile,
} from "./types";

function readDateValue(value: string | null) {
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function compareDirectoryMatches(
  left: AcceleratorNetworkDirectoryMatch,
  right: AcceleratorNetworkDirectoryMatch,
) {
  return right.score - left.score
    || (right.confidence ?? 0) - (left.confidence ?? 0)
    || readDateValue(right.profile.updatedAt) - readDateValue(left.profile.updatedAt)
    || left.profile.founderName.localeCompare(right.profile.founderName)
    || left.profile.startupName.localeCompare(right.profile.startupName)
    || left.profile.id.localeCompare(right.profile.id);
}

export function compareDirectoryProfiles(
  left: AcceleratorNetworkDirectoryProfile,
  right: AcceleratorNetworkDirectoryProfile,
) {
  return left.founderName.localeCompare(right.founderName)
    || left.startupName.localeCompare(right.startupName)
    || left.id.localeCompare(right.id);
}

function readDirectoryRecordFounderName(record: TenantPortfolioIndexRecord) {
  return record.founderName?.trim() || record.startupName || "Founder";
}

export function compareDirectoryRecords(
  left: TenantPortfolioIndexRecord,
  right: TenantPortfolioIndexRecord,
) {
  return readDirectoryRecordFounderName(left).localeCompare(readDirectoryRecordFounderName(right))
    || left.startupName.localeCompare(right.startupName)
    || left.portalId.localeCompare(right.portalId);
}
