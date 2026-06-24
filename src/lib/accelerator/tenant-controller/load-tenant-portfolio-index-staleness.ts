import type { SupabaseClient } from "@supabase/supabase-js";
import type { TenantPortfolioIndexStalenessSignal } from "./schema";
import {
  readString,
  type EngagementRow,
} from "./load-tenant-portfolio-index-helpers";

type EngagementFreshnessRow = Pick<EngagementRow, "updated_at" | "published_runtime_updated_at">;

function readIsoMs(value: string | null | undefined) {
  if (!value) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function resolveLatestPublishedRuntimeUpdatedAt(rows: readonly EngagementFreshnessRow[]) {
  let latestValue: string | null = null;
  let latestMs = Number.NEGATIVE_INFINITY;

  for (const row of rows) {
    const candidate = readString(row.published_runtime_updated_at)
      ?? readString(row.updated_at)
      ?? null;
    const candidateMs = readIsoMs(candidate);

    if (candidateMs === null || candidateMs <= latestMs) {
      continue;
    }

    latestMs = candidateMs;
    latestValue = candidate;
  }

  return latestValue;
}

export function buildProjectionStalenessSignal(args: {
  rows: readonly EngagementFreshnessRow[];
  projectionGeneratedAt: string | null;
  thresholdMs: number;
  fallbackToPublishedRuntime: boolean;
}): TenantPortfolioIndexStalenessSignal {
  const latestPublishedRuntimeUpdatedAt = resolveLatestPublishedRuntimeUpdatedAt(args.rows);
  const latestRuntimeMs = readIsoMs(latestPublishedRuntimeUpdatedAt);
  const projectionGeneratedAtMs = readIsoMs(args.projectionGeneratedAt);
  const gapMs = latestRuntimeMs !== null && projectionGeneratedAtMs !== null
    ? Math.max(0, latestRuntimeMs - projectionGeneratedAtMs)
    : null;
  const exceededThreshold = latestRuntimeMs !== null
    ? projectionGeneratedAtMs === null || latestRuntimeMs - projectionGeneratedAtMs > args.thresholdMs
    : false;

  return {
    kind: "projection_published_runtime_gap",
    thresholdMs: args.thresholdMs,
    projectionGeneratedAt: args.projectionGeneratedAt,
    latestPublishedRuntimeUpdatedAt,
    gapMs,
    exceededThreshold,
    fallbackToPublishedRuntime: args.fallbackToPublishedRuntime,
  };
}

export async function loadTenantPortfolioProjectionFreshnessRows(args: {
  db: SupabaseClient;
  tenantId: string;
}) {
  const { data, error } = await args.db
    .from("engagements")
    .select("updated_at, published_runtime_updated_at")
    .eq("tenant_id", args.tenantId)
    .neq("phase", "archived");

  if (error) {
    throw new Error(error.message || "Failed to load tenant portfolio freshness rows");
  }

  return (data ?? []) as EngagementFreshnessRow[];
}
