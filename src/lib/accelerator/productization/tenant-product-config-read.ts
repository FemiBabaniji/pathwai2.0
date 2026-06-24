import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AcceleratorProductizationDbClient,
  AcceleratorTenantProductTenantRow,
} from "./schema";
import { loadAcceleratorTenantPresetFromDb } from "./tenant-preset-registry";
import { getAcceleratorTenantPreset } from "./tenant-presets";
import { readAcceleratorTenantProductConfigRecord } from "./tenant-product-record";
import { resolveDefaultPresetKey } from "./tenant-product-config-helpers";
import { listAcceleratorWidgetSetsFromDb } from "./widget-set-registry";
import { buildResolvedAcceleratorTenantProductConfig } from "./tenant-product-config-build";

export async function readAcceleratorTenantProductConfig(args: {
  db: AcceleratorProductizationDbClient | SupabaseClient;
  tenantId: string;
}) {
  const db = args.db;
  const { data, error } = await db
    .from("tenants")
    .select("id, slug, name, metadata, settings")
    .eq("id", args.tenantId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load accelerator tenant product config");
  }

  if (!data) {
    return null;
  }

  const tenant = data as AcceleratorTenantProductTenantRow;
  const presetKey = readAcceleratorTenantProductConfigRecord(tenant)?.presetKey ?? resolveDefaultPresetKey();
  const preset = await loadAcceleratorTenantPresetFromDb({
    db,
    key: presetKey,
  }) ?? getAcceleratorTenantPreset(presetKey);
  const widgetSets = await listAcceleratorWidgetSetsFromDb({
    db,
  });

  if (!preset) {
    throw new Error(`Unknown accelerator tenant preset: ${presetKey}`);
  }

  return buildResolvedAcceleratorTenantProductConfig({
    tenant,
    preset,
    widgetSets,
  });
}
