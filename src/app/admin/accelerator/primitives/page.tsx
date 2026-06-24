import { SuperAdminPrimitivesPage } from "@/components/dashboard/accelerator/super-admin-primitives/SuperAdminPrimitivesPage";
import {
  buildCurrentSuperAdminTenantOption,
  listSuperAdminAcceleratorTenantOptions,
} from "@/lib/accelerator/platform/super-admin-tenant-options";
import { buildSuperAdminPrimitivesPageData } from "@/lib/accelerator/platform/super-admin-primitives";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import {
  readSuperAdminTenantSlug,
  requireSuperAdminAcceleratorWorkspace,
  type SuperAdminSolutionsSearchParams,
} from "../solutions/platform-loader";

export const dynamic = "force-dynamic";

export default async function SuperAdminPrimitivesRoute({
  searchParams,
}: {
  searchParams: Promise<SuperAdminSolutionsSearchParams>;
}) {
  const resolvedSearchParams = await searchParams;
  const tenantSlug = readSuperAdminTenantSlug(resolvedSearchParams);
  const workspace = await requireSuperAdminAcceleratorWorkspace({
    nextPath: "/admin/accelerator/primitives",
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
  const data = await buildSuperAdminPrimitivesPageData({
    db,
    platformAdminEmail: workspace.sessionUserEmail,
    platformAdminInitials: initialsForAdmin(workspace.sessionUserEmail ?? "Superadmin"),
    selectedTenant: tenantOptions.find((tenant) => tenant.tenantSlug === workspace.tenant.slug) ?? selectedTenant,
    tenantOptions,
  });
  const primitiveView = readSingleSearchParam(resolvedSearchParams.primitive ?? resolvedSearchParams.module ?? resolvedSearchParams.view);

  return (
    <SuperAdminPrimitivesPage
      activeItemId={activePrimitiveItemId(primitiveView)}
      data={data}
      initialModuleHint={primitiveView}
    />
  );
}

function activePrimitiveItemId(primitiveView: string | null) {
  if (primitiveView === "directory") return "directory";
  if (primitiveView === "document-layer") return "document-layer";
  return "primitives";
}

function initialsForAdmin(label: string) {
  const parts = label.split("@")[0]?.split(/[._+\-\s]+/).filter(Boolean) ?? [];
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "SA";
}

function readSingleSearchParam(value: string | string[] | undefined) {
  if (Array.isArray(value)) return value[0]?.trim() || null;
  return value?.trim() || null;
}
