import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildAcceleratorTenantProductConfigCacheTag,
  readThroughNextDataCache,
} from "@/lib/server/next-data-cache";
import type { AcceleratorProductizationDbClient } from "./schema";
import { readAcceleratorTenantProductConfig } from "./tenant-product-config-read";

const TENANT_PRODUCT_CONFIG_REVALIDATE_SECONDS = 5 * 60;

export async function loadAcceleratorTenantProductConfig(args: {
  db: AcceleratorProductizationDbClient | SupabaseClient;
  tenantId: string;
}) {
  return readThroughNextDataCache({
    keyParts: ["accelerator-tenant-product-config", args.tenantId],
    revalidate: TENANT_PRODUCT_CONFIG_REVALIDATE_SECONDS,
    tags: [buildAcceleratorTenantProductConfigCacheTag(args.tenantId)],
    load: () => readAcceleratorTenantProductConfig(args),
  });
}
