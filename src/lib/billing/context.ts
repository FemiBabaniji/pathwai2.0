import type { BillingDb, WorkspaceBillingContext } from "./shared";
import {
  getAdminDb,
  loadTenantById,
  loadTenantByOwner,
  loadWorkspaceSettingsByOwner,
} from "./shared";

export async function resolveWorkspaceBillingContext(
  db: BillingDb,
  workspaceOwnerId: string,
): Promise<WorkspaceBillingContext> {
  const adminDb = getAdminDb(db);
  if (!adminDb) {
    throw new Error("Database not configured");
  }

  const workspaceSettings = await loadWorkspaceSettingsByOwner(adminDb, workspaceOwnerId);
  const tenantFromWorkspace = typeof workspaceSettings?.tenant_id === "string"
    ? await loadTenantById(adminDb, workspaceSettings.tenant_id)
    : null;
  const tenant = tenantFromWorkspace ?? await loadTenantByOwner(adminDb, workspaceOwnerId);

  return {
    tenantId: tenant?.id ?? workspaceSettings?.tenant_id ?? workspaceOwnerId,
    ownerUserId: tenant?.owner_user_id ?? workspaceOwnerId,
    tenantName: tenant?.name ?? workspaceSettings?.company ?? null,
    workspaceSettings,
    tenant,
  };
}
