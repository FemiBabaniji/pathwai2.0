import type { SupabaseClient } from "@supabase/supabase-js";
import type { TenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/schema";
import {
  isMissingProjectionLightColumnError,
  mapProjectionRow,
  stripRawDataPackFromIndex,
  type TenantIndexProjectionRow,
} from "./tenant-index-projections-helpers";

export async function loadPersistedTenantPortfolioIndexProjection(args: {
  db: SupabaseClient;
  tenantId: string;
  lightweight?: boolean;
}) {
  const projectionFields = args.lightweight
    ? "tenant_id, tenant_slug, tenant_name, tenant_hostname, source, record_count, projection_json_light, generated_at, refreshed_at"
    : "tenant_id, tenant_slug, tenant_name, tenant_hostname, source, record_count, projection_json, generated_at, refreshed_at";
  let queryResult = await args.db
    .from("accelerator_tenant_index_projections")
    .select(projectionFields)
    .eq("tenant_id", args.tenantId)
    .maybeSingle();

  if (queryResult.error && args.lightweight && isMissingProjectionLightColumnError(queryResult.error)) {
    queryResult = await args.db
      .from("accelerator_tenant_index_projections")
      .select("tenant_id, tenant_slug, tenant_name, tenant_hostname, source, record_count, projection_json, generated_at, refreshed_at")
      .eq("tenant_id", args.tenantId)
      .maybeSingle();
  }

  const { data, error } = queryResult;

  if (error) {
    throw new Error(error.message || "Failed to load accelerator tenant index projection");
  }

  return mapProjectionRow({
    lightweight: args.lightweight,
    row: (data as TenantIndexProjectionRow | null) ?? null,
  });
}

export async function persistTenantPortfolioIndexProjection(args: {
  db: SupabaseClient;
  index: TenantPortfolioIndex;
  reason?: string | null;
  triggerEventType?: string | null;
  portalId?: string | null;
}) {
  const generatedAt = args.index.generatedAt ?? new Date().toISOString();
  const refreshedAt = new Date().toISOString();
  const lightweightIndex = stripRawDataPackFromIndex(args.index);
  let { error } = await args.db
    .from("accelerator_tenant_index_projections")
    .upsert({
      tenant_id: args.index.tenant.id,
      tenant_slug: args.index.tenant.slug,
      tenant_name: args.index.tenant.name,
      tenant_hostname: args.index.tenant.hostname ?? null,
      source: "controller_projection",
      record_count: args.index.recordCount,
      projection_json: args.index,
      projection_json_light: lightweightIndex,
      generated_at: generatedAt,
      refreshed_at: refreshedAt,
      last_refresh_reason: args.reason ?? null,
      last_trigger_event_type: args.triggerEventType ?? null,
      last_portal_id: args.portalId ?? null,
    }, {
      onConflict: "tenant_id",
    });

  if (error && isMissingProjectionLightColumnError(error)) {
    ({ error } = await args.db
      .from("accelerator_tenant_index_projections")
      .upsert({
        tenant_id: args.index.tenant.id,
        tenant_slug: args.index.tenant.slug,
        tenant_name: args.index.tenant.name,
        tenant_hostname: args.index.tenant.hostname ?? null,
        source: "controller_projection",
        record_count: args.index.recordCount,
        projection_json: args.index,
        generated_at: generatedAt,
        refreshed_at: refreshedAt,
        last_refresh_reason: args.reason ?? null,
        last_trigger_event_type: args.triggerEventType ?? null,
        last_portal_id: args.portalId ?? null,
      }, {
        onConflict: "tenant_id",
      }));
  }

  if (error) {
    throw new Error(error.message || "Failed to persist accelerator tenant index projection");
  }

  return {
    generatedAt,
    refreshedAt,
    recordCount: args.index.recordCount,
  };
}
