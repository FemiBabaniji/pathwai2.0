import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { buildRuntimeCacheKey, readThroughRuntimeCache } from "@/lib/server/runtime-cache";
import type { TenantVerticalPreset } from "@/lib/portal-vertical/types";
import { resolveTenantWorkspaceVerticalPreset } from "@/lib/tenant/provisioning-types";
import { getTenantCrudDb } from "@/lib/tenant/crud";
import { resolveTenantBySlug } from "@/lib/tenant/resolve";

const TENANT_VERTICAL_TTL_MS = 15 * 1000;

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

export async function loadTenantVertical(db: SupabaseClient, tenantId: string) {
  return readThroughRuntimeCache(
    buildRuntimeCacheKey(["tenant-vertical", tenantId]),
    TENANT_VERTICAL_TTL_MS,
    async () => {
      const { data, error } = await db
        .from("tenants")
        .select("metadata, settings")
        .eq("id", tenantId)
        .maybeSingle();

      if (error) {
        throw new Error(error.message || "Failed to load tenant vertical");
      }

      return resolveTenantWorkspaceVerticalPreset({
        metadata: asRecord(data?.metadata),
        settings: asRecord(data?.settings),
      });
    },
  );
}

export const loadOptionalTenantSlugVertical = cache(async (tenantSlug: string) => {
  const tenant = await resolveTenantBySlug(tenantSlug);
  if (!tenant) {
    return null;
  }

  const db = getTenantCrudDb() ?? await createClient();
  return loadTenantVertical(db, tenant.id);
});

export async function requireTenantSlugVertical(
  tenantSlug: string,
  expectedVertical: TenantVerticalPreset,
) {
  const vertical = await loadOptionalTenantSlugVertical(tenantSlug);
  if (vertical !== expectedVertical) {
    notFound();
  }

  return vertical;
}
