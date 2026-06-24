import type { BillingDb } from "./shared";
import { resolveWorkspaceBillingContext } from "./context";
import {
  getAdminDb,
  loadBillingSubscriptionRow,
  loadTenantById,
  loadWorkspaceSettingsByOwner,
  loadWorkspaceSettingsByTenantId,
  mapSnapshot,
} from "./shared";

export async function loadBillingSnapshotByTenantId(db: BillingDb, tenantId: string) {
  const adminDb = getAdminDb(db);
  if (!adminDb) {
    throw new Error("Database not configured");
  }

  const [subscription, tenant, workspaceSettingsByTenant] = await Promise.all([
    loadBillingSubscriptionRow(adminDb, tenantId),
    loadTenantById(adminDb, tenantId),
    loadWorkspaceSettingsByTenantId(adminDb, tenantId),
  ]);
  const workspaceSettings = workspaceSettingsByTenant
    ?? (typeof tenant?.owner_user_id === "string"
      ? await loadWorkspaceSettingsByOwner(adminDb, tenant.owner_user_id)
      : null);

  return mapSnapshot({
    tenantId,
    ownerUserId: tenant?.owner_user_id ?? null,
    tenantName: tenant?.name ?? workspaceSettings?.company ?? null,
    subscription,
    tenant,
    workspaceSettings,
  });
}

export async function loadBillingSnapshotForWorkspaceOwner(db: BillingDb, workspaceOwnerId: string) {
  const context = await resolveWorkspaceBillingContext(db, workspaceOwnerId);
  return loadBillingSnapshotByTenantId(db, context.tenantId);
}
