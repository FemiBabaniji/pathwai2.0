import "server-only";
import type { TenantPortfolioIndexRecord } from "@/lib/accelerator/tenant-controller/schema";
import { buildRuntimeCacheKey, readThroughRuntimeCache } from "@/lib/server/runtime-cache";
import { hydrateAcceleratorNetworkDirectoryProfiles } from "./profile-mapper";
import type { AcceleratorNetworkDirectoryProfile } from "./types";

const DIRECTORY_CONTEXT_TTL_MS = 15 * 1000;

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export async function loadCachedAcceleratorNetworkDirectoryProfiles(args: {
  tenantSlug: string;
  fromSlug?: string | null;
  records: readonly TenantPortfolioIndexRecord[];
}): Promise<AcceleratorNetworkDirectoryProfile[]> {
  const normalizedTenantSlug = args.tenantSlug.trim().toLowerCase();
  if (!normalizedTenantSlug) {
    return [];
  }

  const normalizedFromSlug = readString(args.fromSlug)?.toLowerCase() ?? null;

  return readThroughRuntimeCache(
    buildRuntimeCacheKey([
      "accelerator-directory-hydrated-profiles",
      normalizedTenantSlug,
      normalizedFromSlug,
    ]),
    DIRECTORY_CONTEXT_TTL_MS,
    async () => hydrateAcceleratorNetworkDirectoryProfiles(args.records),
  );
}
