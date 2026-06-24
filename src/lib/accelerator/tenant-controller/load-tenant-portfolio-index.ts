import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadPersistedTenantPortfolioIndexProjection } from "@/lib/accelerator/background-jobs/tenant-index-projections";
import {
  applyAcceleratorPortalIntakeReviewsToIndex,
  loadAcceleratorPortalIntakeReviews,
} from "@/lib/accelerator/intake-review";
import {
  isMissingSupabaseRelationError,
  warnSupabaseMissingRelation,
} from "@/lib/accelerator/schema-fallback";
import { buildTenantPortfolioIndex } from "./build-tenant-portfolio-index-record";
import type {
  TenantPortfolioIndex,
  TenantPortfolioIndexStalenessSignal,
  TenantPortfolioIndexRecord,
} from "./schema";
import { buildRuntimeCacheKey, readThroughRuntimeCache } from "@/lib/server/runtime-cache";
import type { TenantHostContext } from "@/lib/tenant/resolve";
import {
  buildTenantIndexRecord,
  isLegacyProjectionMissingRawDataPack,
  loadTenantIndexTenantContext,
  readString,
  type EngagementRow,
  type TenantDomainRow,
  type TenantRow,
} from "./load-tenant-portfolio-index-helpers";
import {
  buildProjectionStalenessSignal,
  loadTenantPortfolioProjectionFreshnessRows,
} from "./load-tenant-portfolio-index-staleness";

const TENANT_PORTFOLIO_INDEX_TTL_MS = 15 * 1000;
export type TenantPortfolioIndexAuthority = "controller_projection" | "published_snapshot";

export async function loadTenantPortfolioIndexFromPublishedPortals(args: {
  db: SupabaseClient;
  tenantId?: string | null;
  tenantSlug?: string | null;
}): Promise<TenantPortfolioIndex | null> {
  const context = await loadTenantIndexTenantContext(args);
  if (!context) return null;

  return loadTenantPortfolioIndexFromPublishedPortalsForContext({
    db: args.db,
    tenant: context.tenant,
    domain: context.domain,
    tenantSlug: readString(args.tenantSlug) ?? null,
  });
}

async function loadTenantPortfolioIndexFromPublishedPortalsForContext(args: {
  db: SupabaseClient;
  tenant: TenantRow;
  domain: TenantDomainRow | null;
  tenantSlug?: string | null;
  requireRawDataPack?: boolean;
  skipSlowRuntimeBackfill?: boolean;
}) {
  const { data: engagementData, error: engagementError } = await args.db
    .from("engagements")
    .select("id, slug, name, source, phase, updated_at, published_runtime_family, published_runtime_json, published_runtime_updated_at, portal_state, portal_state_gated")
    .eq("tenant_id", args.tenant.id)
    .neq("phase", "archived")
    .order("updated_at", { ascending: false });

  if (engagementError) {
    throw new Error(engagementError.message || "Failed to load tenant portfolio engagements");
  }

  const rows = (engagementData ?? []) as EngagementRow[];
  const records = (await Promise.all(
    rows.map((row) => buildTenantIndexRecord({
      db: args.db,
      tenantId: args.tenant.id,
      row,
      skipSlowRuntimeBackfill: args.skipSlowRuntimeBackfill,
    })),
  )).filter((record): record is TenantPortfolioIndexRecord => Boolean(record));

  const index = buildTenantPortfolioIndex({
    tenant: {
      id: args.tenant.id,
      slug: readString(args.tenant.slug) ?? readString(args.tenantSlug) ?? args.tenant.id,
      name: readString(args.tenant.name) ?? readString(args.tenant.slug) ?? readString(args.tenantSlug) ?? args.tenant.id,
      hostname: readString(args.domain?.hostname),
    },
    records,
    source: "published_snapshot",
  });

  const reviews = await loadAcceleratorPortalIntakeReviews({
    db: args.db,
    tenantId: args.tenant.id,
    portalIds: index.records.map((record) => record.portalId),
  });

  return applyAcceleratorPortalIntakeReviewsToIndex(index, reviews);
}

export async function loadTenantPortfolioIndex(args: {
  db: SupabaseClient;
  tenantId?: string | null;
  tenantSlug?: string | null;
  requireRawDataPack?: boolean;
  skipSlowRuntimeBackfill?: boolean;
  tenant?: TenantHostContext;
  skipAcceleratorValidation?: boolean;
  authority?: TenantPortfolioIndexAuthority;
  projectionStalenessThresholdMs?: number | null;
}): Promise<TenantPortfolioIndex | null> {
  const tenantId = readString(args.tenantId) ?? readString(args.tenant?.id) ?? null;
  const tenantSlug = readString(args.tenantSlug)?.toLowerCase()
    ?? readString(args.tenant?.slug)?.toLowerCase()
    ?? null;
  const requireRawDataPack = args.requireRawDataPack ?? true;
  const skipSlowRuntimeBackfill = args.skipSlowRuntimeBackfill ?? false;
  const skipAcceleratorValidation = args.skipAcceleratorValidation ?? false;
  const authority = args.authority ?? "controller_projection";
  const projectionStalenessThresholdMs = typeof args.projectionStalenessThresholdMs === "number"
    && Number.isFinite(args.projectionStalenessThresholdMs)
    && args.projectionStalenessThresholdMs >= 0
    ? args.projectionStalenessThresholdMs
    : null;

  return readThroughRuntimeCache(
    buildRuntimeCacheKey([
      "tenant-portfolio-index",
      tenantId,
      tenantSlug,
      requireRawDataPack,
      skipAcceleratorValidation,
      authority,
      projectionStalenessThresholdMs,
    ]),
    TENANT_PORTFOLIO_INDEX_TTL_MS,
    async () => {
      const context = await loadTenantIndexTenantContext({
        db: args.db,
        tenantId,
        tenantSlug,
        tenant: args.tenant,
        skipAcceleratorValidation,
      });
      if (!context) return null;

      if (authority === "published_snapshot") {
        return loadTenantPortfolioIndexFromPublishedPortalsForContext({
          db: args.db,
          tenant: context.tenant,
          domain: context.domain,
          tenantSlug: readString(context.tenant.slug) ?? tenantSlug,
          requireRawDataPack,
          skipSlowRuntimeBackfill,
        });
      }

      let projection: TenantPortfolioIndex | null = null;
      try {
        projection = await loadPersistedTenantPortfolioIndexProjection({
          db: args.db,
          tenantId: context.tenant.id,
          lightweight: !requireRawDataPack,
        });
      } catch (error) {
        if (!isMissingSupabaseRelationError(error, "accelerator_tenant_index_projections")) {
          throw error;
        }

        warnSupabaseMissingRelation({
          error,
          table: "accelerator_tenant_index_projections",
          fallback: "published accelerator portal data",
        });
      }

      let stalenessSignal: TenantPortfolioIndexStalenessSignal | null = null;
      if (projection && projectionStalenessThresholdMs !== null) {
        const freshnessRows = await loadTenantPortfolioProjectionFreshnessRows({
          db: args.db,
          tenantId: context.tenant.id,
        });
        stalenessSignal = buildProjectionStalenessSignal({
          rows: freshnessRows,
          projectionGeneratedAt: projection.generatedAt ?? null,
          thresholdMs: projectionStalenessThresholdMs,
          fallbackToPublishedRuntime: false,
        });

        if (stalenessSignal.exceededThreshold) {
          const liveIndex = await loadTenantPortfolioIndexFromPublishedPortalsForContext({
            db: args.db,
            tenant: context.tenant,
            domain: context.domain,
            tenantSlug: readString(context.tenant.slug) ?? tenantSlug,
            requireRawDataPack,
            skipSlowRuntimeBackfill,
          });

          return liveIndex
            ? {
                ...liveIndex,
                stalenessSignal: {
                  ...stalenessSignal,
                  fallbackToPublishedRuntime: true,
                },
              }
            : liveIndex;
        }
      }

      if (projection && (!requireRawDataPack || !isLegacyProjectionMissingRawDataPack(projection))) {
        const reviews = await loadAcceleratorPortalIntakeReviews({
          db: args.db,
          tenantId: context.tenant.id,
          portalIds: projection.records.map((record) => record.portalId),
        });
        const index = applyAcceleratorPortalIntakeReviewsToIndex(projection, reviews);
        return stalenessSignal
          ? {
              ...index,
              stalenessSignal,
            }
          : index;
      }

      return loadTenantPortfolioIndexFromPublishedPortalsForContext({
        db: args.db,
        tenant: context.tenant,
        domain: context.domain,
        tenantSlug: readString(context.tenant.slug) ?? tenantSlug,
        requireRawDataPack,
        skipSlowRuntimeBackfill,
      });
    },
  );
}
