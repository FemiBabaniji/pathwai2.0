import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildTenantPortfolioIndexRecordFromPublishedRuntimeSnapshot,
} from "./build-tenant-portfolio-index-record";
import type {
  TenantPortfolioIndex,
  TenantPortfolioIndexRecord,
} from "./schema";
import { loadTenantVertical } from "@/lib/tenant/load-tenant-vertical";
import { readFounderPublishedRuntimeRecord } from "@/lib/founder/published-runtime-repository";
import type { TenantHostContext } from "@/lib/tenant/resolve";

export type TenantRow = {
  id: string;
  slug?: string | null;
  name?: string | null;
  status?: string | null;
};

export type TenantDomainRow = {
  hostname?: string | null;
  kind?: string | null;
  is_primary?: boolean | null;
};

export type EngagementRow = {
  id: string;
  slug?: string | null;
  name?: string | null;
  source?: string | null;
  phase?: string | null;
  updated_at?: string | null;
  published_runtime_family?: unknown;
  published_runtime_json?: unknown;
  published_runtime_updated_at?: string | null;
  portal_state?: unknown;
  portal_state_gated?: unknown;
};

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function isInactiveTenantStatus(value: unknown) {
  return value === "suspended" || value === "archived";
}

function looksLikeImmigrationRuntimeSnapshot(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  const workspace = (value as { workspace?: unknown }).workspace;
  if (!workspace || typeof workspace !== "object" || Array.isArray(workspace)) {
    return false;
  }

  return "matter" in workspace && "stageSummary" in workspace;
}

export async function buildTenantIndexRecord(args: {
  db: SupabaseClient;
  tenantId: string;
  row: EngagementRow;
  skipSlowRuntimeBackfill?: boolean;
}): Promise<TenantPortfolioIndexRecord | null> {
  const founderRuntime = readFounderPublishedRuntimeRecord(args.row);
  const runtimeSnapshot = founderRuntime?.snapshot ?? args.row.portal_state;
  if (!runtimeSnapshot) return null;

  const record = buildTenantPortfolioIndexRecordFromPublishedRuntimeSnapshot({
    tenantId: args.tenantId,
    portalId: args.row.id,
    portalSlug: readString(args.row.slug),
    packetId: args.row.id,
    portalSource: readString(args.row.source) ?? null,
    portalName: readString(args.row.name),
    runtimeSnapshot,
    updatedAt: readString(args.row.updated_at)
      ?? readString(args.row.published_runtime_updated_at)
      ?? null,
    lastActivityAt: readString(args.row.updated_at)
      ?? readString(args.row.published_runtime_updated_at)
      ?? null,
    includeRawDataPack: true,
  });

  if (record) {
    return record;
  }

  const runtimeFamily = founderRuntime?.runtimeFamily ?? readString(args.row.published_runtime_family);
  if (runtimeFamily === "immigration" || looksLikeImmigrationRuntimeSnapshot(runtimeSnapshot)) {
    const { resolveTenantPortfolioIndexRecordFromImmigrationRuntime } = await import("./build-tenant-portfolio-index-record-immigration");
    const immigrationRecord = await resolveTenantPortfolioIndexRecordFromImmigrationRuntime({
      db: args.db,
      tenantId: args.tenantId,
      portalId: args.row.id,
      portalSlug: readString(args.row.slug),
      packetId: args.row.id,
      portalSource: readString(args.row.source) ?? null,
      portalName: readString(args.row.name),
      runtimeSnapshot,
      updatedAt: readString(args.row.updated_at)
        ?? readString(args.row.published_runtime_updated_at)
        ?? null,
      lastActivityAt: readString(args.row.updated_at)
        ?? readString(args.row.published_runtime_updated_at)
        ?? null,
      skipSlowRuntimeBackfill: args.skipSlowRuntimeBackfill,
    });

    if (immigrationRecord) {
      return immigrationRecord;
    }
  }

  return null;
}

export function isLegacyProjectionMissingRawDataPack(index: TenantPortfolioIndex) {
  return index.records.some((record) => typeof record.rawDataPack === "undefined");
}

async function loadTenantRow(args: {
  db: SupabaseClient;
  tenantId?: string | null;
  tenantSlug?: string | null;
}) {
  const tenantId = readString(args.tenantId);
  const tenantSlug = readString(args.tenantSlug)?.toLowerCase() ?? null;
  if (!tenantId && !tenantSlug) return null;

  const query = args.db
    .from("tenants")
    .select("id, slug, name, status");

  const { data, error } = tenantId
    ? await query.eq("id", tenantId).maybeSingle()
    : await query.eq("slug", tenantSlug).maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load tenant for portfolio index");
  }

  return (data as TenantRow | null) ?? null;
}

export async function loadTenantIndexTenantContext(args: {
  db: SupabaseClient;
  tenantId?: string | null;
  tenantSlug?: string | null;
  tenant?: TenantHostContext;
  skipAcceleratorValidation?: boolean;
}) {
  if (args.tenant) {
    if (isInactiveTenantStatus(args.tenant.status)) {
      return null;
    }

    if (!args.skipAcceleratorValidation) {
      const vertical = await loadTenantVertical(args.db, args.tenant.id);
      if (vertical !== "accelerator") {
        return null;
      }
    }

    return {
      tenant: {
        id: args.tenant.id,
        slug: args.tenant.slug,
        name: args.tenant.name,
        status: args.tenant.status,
      },
      domain: {
        hostname: args.tenant.hostname,
        kind: args.tenant.domainKind,
        is_primary: args.tenant.isPrimary,
      } satisfies TenantDomainRow,
    };
  }

  const tenant = await loadTenantRow(args);
  if (!tenant) return null;
  if (isInactiveTenantStatus(tenant.status)) return null;

  const vertical = await loadTenantVertical(args.db, tenant.id);
  if (vertical !== "accelerator") {
    return null;
  }

  const { data: domainData, error: domainError } = await args.db
    .from("tenant_domains")
    .select("hostname")
    .eq("tenant_id", tenant.id)
    .eq("is_primary", true)
    .maybeSingle();

  if (domainError) {
    console.error("[tenant-portfolio-index] primary domain lookup error:", domainError);
  }

  return {
    tenant,
    domain: domainData as TenantDomainRow | null,
  };
}
