import type { TenantPortfolioIndexRecord } from "@/lib/accelerator/tenant-controller/schema";
import type { DirectoryScope } from "./search-state";
import { mapTenantPortfolioIndexRecordToNetworkDirectoryProfile } from "./profile-mapper";
import {
  applyDirectoryProfileScope,
  applyDirectoryRecordScope,
  applyDirectoryScope,
  buildDirectoryProfileScopeCounts,
  buildDirectoryRecordScopeCounts,
  buildDirectoryScopeCounts,
  buildPassiveDirectoryMatch,
} from "./results-scopes";
import type {
  AcceleratorNetworkDirectoryMatch,
  AcceleratorNetworkDirectoryProfile,
} from "./types";

export const DEFAULT_DIRECTORY_PAGE_SIZE = 12;

export function readDirectoryPageSize(value: number | null | undefined) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return DEFAULT_DIRECTORY_PAGE_SIZE;
  }
  return Math.max(1, Math.min(48, Math.round(value)));
}

export function readDirectoryPageNumber(value: number | null | undefined) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return 1;
  }
  return Math.max(1, Math.round(value));
}

export function buildDirectoryResultPage(args: {
  matches: readonly AcceleratorNetworkDirectoryMatch[];
  scope: DirectoryScope;
  page?: number | null;
  pageSize?: number | null;
}) {
  const scopeCounts = buildDirectoryScopeCounts(args.matches);
  const scopedMatches = applyDirectoryScope(args.matches, args.scope);
  const pageSize = readDirectoryPageSize(args.pageSize);
  const totalMatches = scopedMatches.length;
  const totalPages = Math.max(1, Math.ceil(totalMatches / pageSize));
  const currentPage = Math.min(readDirectoryPageNumber(args.page), totalPages);
  const startIndex = (currentPage - 1) * pageSize;

  return {
    currentPage,
    matches: scopedMatches.slice(startIndex, startIndex + pageSize),
    pageSize,
    scopeCounts,
    totalMatches,
    totalPages,
  };
}

export function buildDefaultDirectoryBrowsePage(args: {
  profiles: readonly AcceleratorNetworkDirectoryProfile[];
  scope: DirectoryScope;
  page?: number | null;
  pageSize?: number | null;
}) {
  const scopeCounts = buildDirectoryProfileScopeCounts(args.profiles);
  const scopedProfiles = applyDirectoryProfileScope(args.profiles, args.scope);
  const pageSize = readDirectoryPageSize(args.pageSize);
  const totalMatches = scopedProfiles.length;
  const totalPages = Math.max(1, Math.ceil(totalMatches / pageSize));
  const currentPage = Math.min(readDirectoryPageNumber(args.page), totalPages);
  const startIndex = (currentPage - 1) * pageSize;

  return {
    currentPage,
    matches: scopedProfiles
      .slice(startIndex, startIndex + pageSize)
      .map(buildPassiveDirectoryMatch),
    pageSize,
    scopeCounts,
    totalMatches,
    totalPages,
  };
}

export function buildDefaultDirectoryBrowsePageFromRecords(args: {
  records: readonly TenantPortfolioIndexRecord[];
  scope: DirectoryScope;
  page?: number | null;
  pageSize?: number | null;
}) {
  const scopeCounts = buildDirectoryRecordScopeCounts(args.records);
  const scopedRecords = applyDirectoryRecordScope(args.records, args.scope);
  const pageSize = readDirectoryPageSize(args.pageSize);
  const totalMatches = scopedRecords.length;
  const totalPages = Math.max(1, Math.ceil(totalMatches / pageSize));
  const currentPage = Math.min(readDirectoryPageNumber(args.page), totalPages);
  const startIndex = (currentPage - 1) * pageSize;

  return {
    currentPage,
    matches: scopedRecords
      .slice(startIndex, startIndex + pageSize)
      .map((record) =>
        buildPassiveDirectoryMatch(
          mapTenantPortfolioIndexRecordToNetworkDirectoryProfile(record),
        )),
    pageSize,
    scopeCounts,
    totalMatches,
    totalPages,
  };
}
