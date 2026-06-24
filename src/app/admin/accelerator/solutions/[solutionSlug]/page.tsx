import { AcceleratorSolutionDesignWorkspacePageView } from "@/components/dashboard/accelerator/workspace-pages/AcceleratorSolutionDesignWorkspacePageView";
import { loadAcceleratorSolutionDesignWorkspacePageData } from "@/lib/accelerator/workspace-pages/solution-design-data";
import {
  readSuperAdminTenantSlug,
  requireSuperAdminAcceleratorWorkspace,
  type SuperAdminSolutionsSearchParams,
} from "../platform-loader";

export const dynamic = "force-dynamic";

export default async function SuperAdminSolutionDesignPage({
  params,
  searchParams,
}: {
  params: Promise<{ solutionSlug: string }>;
  searchParams: Promise<SuperAdminSolutionsSearchParams>;
}) {
  const [{ solutionSlug }, resolvedSearchParams] = await Promise.all([params, searchParams]);
  const tenantSlug = readSuperAdminTenantSlug(resolvedSearchParams);
  const stage = readSolutionBuilderStage(resolvedSearchParams);
  const workspace = await requireSuperAdminAcceleratorWorkspace({
    nextPath: `/admin/accelerator/solutions/${solutionSlug}`,
    tenantSlug,
  });
  const data = await loadAcceleratorSolutionDesignWorkspacePageData({
    initialPortalPreviewOpen: readInitialPortalPreviewOpen(resolvedSearchParams),
    previewManagedObjectId: readPreviewManagedObjectId(resolvedSearchParams),
    solutionSlug,
    stage,
    workspace,
  });

  return <AcceleratorSolutionDesignWorkspacePageView data={data} />;
}

function readSolutionBuilderStage(searchParams: SuperAdminSolutionsSearchParams) {
  const value = searchParams.stage;
  const stage = Array.isArray(value) ? value[0] : value;
  if (stage === "contracts" || stage === "release") return stage;
  return "design";
}

function readInitialPortalPreviewOpen(searchParams: SuperAdminSolutionsSearchParams) {
  const value = searchParams.preview;
  const preview = Array.isArray(value) ? value[0] : value;
  return preview === "portal-builder";
}

function readPreviewManagedObjectId(searchParams: SuperAdminSolutionsSearchParams) {
  const value = searchParams.previewObjectId;
  const objectId = Array.isArray(value) ? value[0] : value;
  return objectId?.trim() || null;
}
