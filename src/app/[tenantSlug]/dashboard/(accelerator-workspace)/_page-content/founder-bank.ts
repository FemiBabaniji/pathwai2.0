import type { AcceleratorWorkspaceRouteSearchParams } from "@/lib/accelerator/workspace-page";
import { redirectLegacyFounderBankRecordsPage } from "@/lib/accelerator/workspace-pages/legacy-records-redirect";
import type { TenantParams } from "./types";

export async function LegacyTenantRecordsPageContent({
  params,
  searchParams,
}: {
  params: TenantParams;
  searchParams: Promise<AcceleratorWorkspaceRouteSearchParams>;
}): Promise<never> {
  return redirectLegacyFounderBankRecordsPage({
    params,
    searchParams,
  });
}
