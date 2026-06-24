import { SuperAdminRunbooksPage } from "@/components/dashboard/accelerator/super-admin-runbooks/SuperAdminRunbooksPage";
import {
  buildCurrentSuperAdminTenantOption,
  listSuperAdminAcceleratorTenantOptions,
} from "@/lib/accelerator/platform/super-admin-tenant-options";
import { buildSuperAdminRunbooksPageData } from "@/lib/accelerator/platform/super-admin-runbooks";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import {
  readSuperAdminTenantSlug,
  requireSuperAdminAcceleratorWorkspace,
  type SuperAdminSolutionsSearchParams,
} from "../solutions/platform-loader";

export const dynamic = "force-dynamic";

export default async function SuperAdminRunbooksRoute({
  searchParams,
}: {
  searchParams: Promise<SuperAdminSolutionsSearchParams>;
}) {
  const resolvedSearchParams = await searchParams;
  const tenantSlug = readSuperAdminTenantSlug(resolvedSearchParams);
  const workspace = await requireSuperAdminAcceleratorWorkspace({
    nextPath: "/admin/accelerator/runbooks",
    tenantSlug,
  });
  const db = getDemoAdminClient();
  const selectedTenant = buildCurrentSuperAdminTenantOption({
    tenantId: workspace.tenant.id,
    tenantName: workspace.tenant.name,
    tenantSlug: workspace.tenant.slug,
  });
  const tenantOptions = db
    ? await listSuperAdminAcceleratorTenantOptions({ current: selectedTenant, db })
    : [selectedTenant];
  const data = await buildSuperAdminRunbooksPageData({
    db,
    platformAdminEmail: workspace.sessionUserEmail,
    platformAdminInitials: initialsForAdmin(workspace.sessionUserEmail ?? "Superadmin"),
    selectedTenant: tenantOptions.find((tenant) => tenant.tenantSlug === workspace.tenant.slug) ?? selectedTenant,
    tenantOptions,
  });

  return <SuperAdminRunbooksPage data={data} />;
}

function initialsForAdmin(label: string) {
  const parts = label.split("@")[0]?.split(/[._+\-\s]+/).filter(Boolean) ?? [];
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "SA";
}
