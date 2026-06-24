import { AcceleratorSolutionsWorkspacePageView } from "@/components/dashboard/accelerator/workspace-pages/AcceleratorSolutionsWorkspacePageView";
import {
  readSuperAdminTenantSlug,
  requireSuperAdminAcceleratorWorkspace,
  type SuperAdminSolutionsSearchParams,
} from "./platform-loader";
import { loadAcceleratorSolutionsWorkspacePageData } from "@/lib/accelerator/workspace-pages/solutions-data";

export const dynamic = "force-dynamic";

export default async function SuperAdminSolutionsPage({
  searchParams,
}: {
  searchParams: Promise<SuperAdminSolutionsSearchParams>;
}) {
  const resolvedSearchParams = await searchParams;
  const tenantSlug = readSuperAdminTenantSlug(resolvedSearchParams);
  const workspace = await requireSuperAdminAcceleratorWorkspace({
    nextPath: "/admin/accelerator/solutions",
    tenantSlug,
  });
  const data = await loadAcceleratorSolutionsWorkspacePageData({ workspace });

  return <AcceleratorSolutionsWorkspacePageView data={data} />;
}
