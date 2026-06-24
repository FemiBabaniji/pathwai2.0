import { SuperAdminInboxPage } from "@/components/dashboard/accelerator/super-admin-inbox/SuperAdminInboxPage";
import { buildSuperAdminInboxPageData } from "@/lib/accelerator/platform/super-admin-inbox";
import {
  buildCurrentSuperAdminTenantOption,
  listSuperAdminAcceleratorTenantOptions,
} from "@/lib/accelerator/platform/super-admin-tenant-options";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import {
  readSuperAdminTenantSlug,
  requireSuperAdminAcceleratorWorkspace,
  type SuperAdminSolutionsSearchParams,
} from "../solutions/platform-loader";

export const dynamic = "force-dynamic";

export default async function SuperAdminInboxRoute({
  searchParams,
}: {
  searchParams: Promise<SuperAdminSolutionsSearchParams>;
}) {
  const resolvedSearchParams = await searchParams;
  const tenantSlug = readSuperAdminTenantSlug(resolvedSearchParams);
  const workspace = await requireSuperAdminAcceleratorWorkspace({
    nextPath: "/admin/accelerator/inbox",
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
  const data = await buildSuperAdminInboxPageData({
    db,
    platformAdminEmail: workspace.sessionUserEmail,
    platformAdminInitials: initialsForAdmin(workspace.sessionUserEmail ?? "Superadmin"),
    selectedTenant: tenantOptions.find((tenant) => tenant.tenantSlug === workspace.tenant.slug) ?? selectedTenant,
    tenantOptions,
  });

  return <SuperAdminInboxPage data={data} />;
}

function initialsForAdmin(label: string) {
  const parts = label.split("@")[0]?.split(/[._+\-\s]+/).filter(Boolean) ?? [];
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "SA";
}
