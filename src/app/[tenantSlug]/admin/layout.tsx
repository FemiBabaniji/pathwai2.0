import type { ReactNode } from "react";
import { TenantDashboardSuspenseBoundary } from "@/app/[tenantSlug]/dashboard/page-suspense";
import { AcceleratorTenantWorkspaceLayout } from "@/components/dashboard/accelerator/sidebar/AcceleratorTenantWorkspaceLayout";
import { loadOptionalAcceleratorWorkspaceShellSeed } from "@/lib/accelerator/workspace-frame-props";

export default function TenantAdminLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ tenantSlug: string }>;
}) {
  return (
    <TenantDashboardSuspenseBoundary>
      <TenantAdminLayoutContent params={params}>
        {children}
      </TenantAdminLayoutContent>
    </TenantDashboardSuspenseBoundary>
  );
}

async function TenantAdminLayoutContent({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ tenantSlug: string }>;
}) {
  const { tenantSlug } = await params;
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
