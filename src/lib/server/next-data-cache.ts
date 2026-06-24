import { revalidateTag, unstable_cache } from "next/cache";

type NextDataCacheOptions<T> = {
  keyParts: string[];
  load: () => Promise<T>;
  revalidate?: number | false;
  tags?: string[];
};

const ACCELERATOR_TENANT_PRODUCT_CONFIG_TAG_PREFIX = "accelerator-tenant-product-config";
const ACCELERATOR_TENANT_ADMIN_SETTINGS_TAG_PREFIX = "accelerator-admin-settings";
const ACCELERATOR_TENANT_SIDEBAR_COUNTS_TAG_PREFIX = "accelerator-sidebar-counts";
const ACCELERATOR_TENANT_WORKSPACE_SHELL_TAG_PREFIX = "accelerator-workspace-shell";
const ACCELERATOR_BLOCK_POCKET_INDEX_TAG_PREFIX = "accelerator-block-pocket-index";

export function isNextDataCacheDisabled() {
  return process.env.NODE_ENV === "test" || Boolean(process.env.VITEST);
}

export async function readThroughNextDataCache<T>(options: NextDataCacheOptions<T>): Promise<T> {
  if (isNextDataCacheDisabled()) {
    return options.load();
  }

  return unstable_cache(options.load, options.keyParts, {
    revalidate: options.revalidate,
    tags: options.tags,
  })();
}

export function buildAcceleratorTenantProductConfigCacheTag(tenantId: string) {
  return `${ACCELERATOR_TENANT_PRODUCT_CONFIG_TAG_PREFIX}:${tenantId}`;
}

export function buildAcceleratorTenantAdminSettingsCacheTag(tenantId: string) {
  return `${ACCELERATOR_TENANT_ADMIN_SETTINGS_TAG_PREFIX}:${tenantId}`;
}

export function buildAcceleratorTenantSidebarCountsCacheTag(tenantId: string) {
  return `${ACCELERATOR_TENANT_SIDEBAR_COUNTS_TAG_PREFIX}:${tenantId}`;
}

export function buildAcceleratorTenantWorkspaceShellCacheTag(tenantId: string) {
  return `${ACCELERATOR_TENANT_WORKSPACE_SHELL_TAG_PREFIX}:${tenantId}`;
}

export function buildAcceleratorBlockPocketIndexCacheTag(tenantId: string, portalId: string) {
  return `${ACCELERATOR_BLOCK_POCKET_INDEX_TAG_PREFIX}:${tenantId}:${portalId}`;
}

export function revalidateAcceleratorTenantProductConfigCache(tenantId: string) {
  if (isNextDataCacheDisabled()) {
    return;
  }

  revalidateTag(buildAcceleratorTenantProductConfigCacheTag(tenantId), "max");
}

export function revalidateAcceleratorTenantAdminSettingsCache(tenantId: string) {
  if (isNextDataCacheDisabled()) {
    return;
  }

  revalidateTag(buildAcceleratorTenantAdminSettingsCacheTag(tenantId), "max");
}

export function revalidateAcceleratorTenantSidebarCountsCache(tenantId: string) {
  if (isNextDataCacheDisabled()) {
    return;
  }

  revalidateTag(buildAcceleratorTenantSidebarCountsCacheTag(tenantId), "max");
}

export function revalidateAcceleratorTenantWorkspaceShellCache(tenantId: string) {
  if (isNextDataCacheDisabled()) {
    return;
  }

  revalidateTag(buildAcceleratorTenantWorkspaceShellCacheTag(tenantId), "max");
}

export function revalidateAcceleratorBlockPocketIndexCache(tenantId: string, portalId: string) {
  if (isNextDataCacheDisabled()) {
    return;
  }

  revalidateTag(buildAcceleratorBlockPocketIndexCacheTag(tenantId, portalId), "max");
}

export function revalidateAcceleratorPrimitiveCacheTags(tags: readonly string[]) {
  if (isNextDataCacheDisabled()) {
    return;
  }

  for (const tag of tags) {
    revalidateTag(tag, "max");
  }
}

export function revalidateAcceleratorTenantShellCaches(tenantId: string) {
  revalidateAcceleratorTenantProductConfigCache(tenantId);
  revalidateAcceleratorTenantAdminSettingsCache(tenantId);
  revalidateAcceleratorTenantSidebarCountsCache(tenantId);
  revalidateAcceleratorTenantWorkspaceShellCache(tenantId);
}
