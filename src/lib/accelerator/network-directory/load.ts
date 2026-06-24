import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  loadAcceleratorAdminSettingsForTenant,
  type AcceleratorAdminSettings,
} from "@/lib/accelerator/admin-settings";
import { resolveAcceleratorTenantAiHighlightColor } from "@/lib/accelerator/ai-highlight";
import {
  dedupeAcceleratorDiscoveryIdentityCandidates,
} from "@/lib/accelerator/discovery-identity";
import { filterAcceleratorRecordsByIntakeReview } from "@/lib/accelerator/intake-review";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import type { ResolvedAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/schema";
import type { TenantHostContext } from "@/lib/tenant/resolve";
import { buildRuntimeCacheKey, readThroughRuntimeCache } from "@/lib/server/runtime-cache";
import {
  buildDirectoryStats,
  readString,
  resolveSourceRecord,
} from "./load-helpers";
import { hydrateAcceleratorNetworkDirectoryProfiles, mapTenantPortfolioIndexRecordToNetworkDirectoryProfile } from "./profile-mapper";
import type {
  AcceleratorNetworkDirectoryContext,
  DirectoryProfileHydrationMode,
} from "./load-types";
import type { AcceleratorNetworkDirectoryData } from "./types";

export type {
  AcceleratorNetworkDirectoryContext,
  DirectoryProfileHydrationMode,
} from "./load-types";

const DIRECTORY_CONTEXT_TTL_MS = 15 * 1000;

export {
  hydrateAcceleratorNetworkDirectoryProfiles,
  mapTenantPortfolioIndexRecordToNetworkDirectoryProfile,
};

export async function loadAcceleratorNetworkDirectoryData(args: {
  db: SupabaseClient;
  tenantSlug: string;
  fromSlug?: string | null;
  tenant?: TenantHostContext;
  productConfig?: ResolvedAcceleratorTenantProductConfig | null;
}): Promise<AcceleratorNetworkDirectoryData | null> {
  const context = await loadAcceleratorNetworkDirectoryContext({
    ...args,
    profileHydration: "full",
  });
  return context?.data ?? null;
}

export async function loadAcceleratorNetworkDirectoryContext(args: {
  db: SupabaseClient;
  tenantSlug: string;
  fromSlug?: string | null;
  tenant?: TenantHostContext;
  productConfig?: ResolvedAcceleratorTenantProductConfig | null;
  profileHydration?: DirectoryProfileHydrationMode;
}): Promise<AcceleratorNetworkDirectoryContext | null> {
  const normalizedTenantSlug = args.tenantSlug.trim().toLowerCase();
  if (!normalizedTenantSlug) return null;
  const normalizedFromSlug = readString(args.fromSlug)?.toLowerCase() ?? null;
  const profileHydration = args.profileHydration ?? "full";

  return readThroughRuntimeCache(
    buildRuntimeCacheKey([
      "accelerator-directory-context",
      normalizedTenantSlug,
      normalizedFromSlug,
      profileHydration,
    ]),
    DIRECTORY_CONTEXT_TTL_MS,
    async () => {
      const { loadTenantPortfolioIndex } = await import("@/lib/accelerator/tenant-controller/load-tenant-portfolio-index");
      const index = await loadTenantPortfolioIndex({
        db: args.db,
        tenantSlug: normalizedTenantSlug,
        requireRawDataPack: profileHydration === "full",
        skipSlowRuntimeBackfill: true,
        tenant: args.tenant,
        skipAcceleratorValidation: Boolean(args.tenant),
      });
      if (!index) return null;

      const [settings, productConfig] = await Promise.all([
        loadAcceleratorAdminSettingsForTenant({
          db: args.db,
          tenantId: index.tenant.id,
          tenantName: index.tenant.name,
        }),
        args.productConfig === undefined
          ? loadAcceleratorTenantProductConfig({ db: args.db, tenantId: index.tenant.id })
          : args.productConfig,
      ]);
      const aiHighlightColor = resolveAcceleratorTenantAiHighlightColor({
        configuredColor: settings.branding.aiHighlightColor,
        defaultColor: productConfig?.defaultAiHighlightColor ?? null,
      });
      const reviewedRecords = filterAcceleratorRecordsByIntakeReview(index.records, settings);
      const visibleRecords = settings.directoryVisibility
        ? dedupeAcceleratorDiscoveryIdentityCandidates(reviewedRecords, (record) => ({
            portalId: record.portalId,
            founderName: record.founderName,
            startupName: record.startupName,
            portalSource: record.portalSource ?? null,
            intakeReviewStatus: record.intakeReviewStatus ?? null,
            updatedAt: record.updatedAt,
            publishedAt: record.publishedAt,
          }))
        : [];
      const sourceRecord = resolveSourceRecord({
        fromSlug: normalizedFromSlug,
        reviewedRecords,
        visibleRecords,
      });
      const profiles = profileHydration === "full"
        ? hydrateAcceleratorNetworkDirectoryProfiles(visibleRecords)
        : [];
      const sourceProfile = sourceRecord
        ? mapTenantPortfolioIndexRecordToNetworkDirectoryProfile(sourceRecord)
        : null;

      return {
        index,
        data: {
          tenant: {
            aiHighlightColor,
            brandLogoAlt: productConfig?.brandLogoAlt ?? null,
            brandLogoSrc: productConfig?.brandLogoSrc ?? null,
            id: index.tenant.id,
            slug: index.tenant.slug,
            name: productConfig?.brandName ?? index.tenant.name,
            hostname: index.tenant.hostname,
            productPresetKey: productConfig?.presetKey ?? null,
            publicRouteStyle: productConfig?.publicRouteStyle ?? null,
            terminologyProfileKey: productConfig?.terminologyProfileKey ?? null,
            themePresetKey: productConfig?.themePresetKey ?? null,
          },
          stats: buildDirectoryStats(visibleRecords),
          profiles,
          sourceProfile,
        },
        settings,
        visibleRecords,
      };
    },
  );
}
