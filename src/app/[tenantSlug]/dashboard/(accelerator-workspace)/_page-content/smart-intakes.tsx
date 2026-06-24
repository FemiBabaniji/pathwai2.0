import { AcceleratorSmartIntakesWorkspacePageView } from "@/components/dashboard/accelerator/workspace-pages/AcceleratorSmartIntakesWorkspacePageView";
import { loadAcceleratorSmartIntakesWorkspacePageData } from "@/lib/accelerator/workspace-pages/smart-intakes-data";
import type { TenantParams } from "./types";

export async function TenantSmartIntakesPageContent({
  params,
}: {
  params: TenantParams;
}) {
  const data = await loadAcceleratorSmartIntakesWorkspacePageData({ params });
  return <AcceleratorSmartIntakesWorkspacePageView data={data} />;
}
