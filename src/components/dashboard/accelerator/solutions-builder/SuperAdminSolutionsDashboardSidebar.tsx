import {
  AcceleratorWorkspaceSuperAdminSidebar,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import { buildSuperAdminSolutionsNavigationModel } from "@/lib/accelerator/platform/super-admin-navigation";
import type { AcceleratorSolutionsWorkspacePageData } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";

type SolutionsDashboardSidebarProps = {
  activeItemId?: string;
  presentation?: "desktop" | "drawer";
  runbookCount?: number;
  solutionCount?: AcceleratorSolutionsWorkspacePageData["clientPortal"]["solutions"]["length"];
  tenantSlug?: string | null;
};

export function SolutionsDashboardSidebar({
  activeItemId = "solutions",
  presentation = "desktop",
  runbookCount,
  solutionCount = 0,
  tenantSlug = null,
}: SolutionsDashboardSidebarProps) {
  return (
    <AcceleratorWorkspaceSuperAdminSidebar
      model={buildSuperAdminSolutionsNavigationModel({ activeItemId, runbookCount, solutionCount, tenantSlug })}
      presentation={presentation}
    />
  );
}
