import {
  type ReactNode,
} from "react";
import { redirect } from "next/navigation";
import { TenantDashboardSuspenseBoundary } from "@/app/[tenantSlug]/dashboard/page-suspense";
import { AcceleratorTenantWorkspaceLayout } from "@/components/dashboard/accelerator/sidebar/AcceleratorTenantWorkspaceLayout";
import { resolveFounderOnlyTenantWorkspaceRedirect } from "@/lib/accelerator/founder-only-tenant-redirect";
import { loadOptionalAcceleratorWorkspaceShellSeed } from "@/lib/accelerator/workspace-frame-props";

export default function TenantDashboardLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ tenantSlug: string }>;
}) {
  return (
    <TenantDashboardSuspenseBoundary>
      <TenantDashboardLayoutContent params={params}>
        {children}
      </TenantDashboardLayoutContent>
    </TenantDashboardSuspenseBoundary>
  );
}

export async function TenantDashboardLayoutContent({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ tenantSlug: string }>;
}) {
  const { tenantSlug } = await params;
  const founderOnlyRedirect = await resolveFounderOnlyTenantWorkspaceRedirect(tenantSlug);
  if (founderOnlyRedirect) {
    redirect(founderOnlyRedirect);
  }
  const initialShellSnapshot = await loadOptionalAcceleratorWorkspaceShellSeed(tenantSlug);

  return (
    <AcceleratorTenantWorkspaceLayout
      initialShellSnapshot={initialShellSnapshot}
      tenantSlug={tenantSlug}
      variant="dashboard"
    >
      {children}
    </AcceleratorTenantWorkspaceLayout>
  );
}
