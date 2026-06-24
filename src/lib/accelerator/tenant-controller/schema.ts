import type {
  TenantControllerSnapshot,
} from "./schema-events";
import type {
  TenantPortfolioIndex,
  TenantPortfolioIndexRecord,
} from "./schema-base";

export * from "./schema-base";
export * from "./schema-events";

export function buildEmptyTenantPortfolioIndex(args: {
  tenantId: string;
  tenantSlug: string;
  tenantName: string;
  hostname?: string | null;
  source?: TenantPortfolioIndex["source"];
}) : TenantPortfolioIndex {
  return {
    tenant: {
      id: args.tenantId,
      slug: args.tenantSlug,
      name: args.tenantName,
      hostname: args.hostname ?? null,
    },
    generatedAt: null,
    source: args.source ?? "controller_projection",
    records: [],
    recordCount: 0,
  };
}

export function buildEmptyTenantControllerSnapshot(args: {
  tenantId: string;
  tenantSlug: string;
  tenantName: string;
  hostname?: string | null;
}) : TenantControllerSnapshot {
  const index = buildEmptyTenantPortfolioIndex({
    tenantId: args.tenantId,
    tenantSlug: args.tenantSlug,
    tenantName: args.tenantName,
    hostname: args.hostname ?? null,
  });

  return {
    tenant: index.tenant,
    index,
    capabilities: [],
    matches: [],
    insights: [],
    recommendations: [],
  };
}

export function normalizeTenantPortfolioStrings(values: ReadonlyArray<string | null | undefined>) {
  const seen = new Set<string>();

  return values.filter((value): value is string => {
    if (typeof value !== "string") return false;
    const normalized = value.trim();
    if (!normalized) return false;
    const key = normalized.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function sortTenantPortfolioIndexRecords(records: ReadonlyArray<TenantPortfolioIndexRecord>) {
  return [...records].sort((left, right) => {
    const leftTime = left.updatedAt ? new Date(left.updatedAt).getTime() : 0;
    const rightTime = right.updatedAt ? new Date(right.updatedAt).getTime() : 0;

    return rightTime - leftTime || left.startupName.localeCompare(right.startupName);
  });
}
