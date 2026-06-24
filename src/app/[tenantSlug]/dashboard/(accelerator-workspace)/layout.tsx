import { type ReactNode } from "react";
import { TenantDashboardSuspenseBoundary } from "@/app/[tenantSlug]/dashboard/page-suspense";
import {
  preloadOptionalAcceleratorWorkspaceContext,
} from "@/lib/accelerator/workspace-context";

export default function AcceleratorTenantDashboardLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ tenantSlug: string }>;
}) {
  return (
    <TenantDashboardSuspenseBoundary>
      <AcceleratorTenantDashboardLayoutContent params={params}>
        {children}
      </AcceleratorTenantDashboardLayoutContent>
    </TenantDashboardSuspenseBoundary>
  );
}

export async function AcceleratorTenantDashboardLayoutContent({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ tenantSlug: string }>;
}) {
  const { tenantSlug } = await params;
  preloadOptionalAcceleratorWorkspaceContext(tenantSlug);
  return children;
}
