import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { AcceleratorTenantWorkspaceLayout } from "@/components/dashboard/accelerator/sidebar/AcceleratorTenantWorkspaceLayout";
import { resolveFounderOnlyTenantWorkspaceRedirect } from "@/lib/accelerator/founder-only-tenant-redirect";
import { hasGeneratedDirectoryAppArtifact } from "@/lib/accelerator/network-directory/generated-app-artifact";
import { loadOptionalAcceleratorWorkspaceShellSeed } from "@/lib/accelerator/workspace-frame-props";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { resolveTenantBySlug } from "@/lib/tenant/resolve";

export default async function TenantDirectoryLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ tenantSlug: string }>;
}) {
  const { tenantSlug } = await params;
  const db = getDemoAdminClient();
  const tenant = db ? await resolveTenantBySlug(tenantSlug) : null;
  const hasGeneratedDirectoryApp = db && tenant
    ? await hasGeneratedDirectoryAppArtifact({
        db,
        tenantId: tenant.id,
        tenantSlug: tenant.slug,
      })
    : false;

  if (hasGeneratedDirectoryApp) {
    return children;
  }

  const founderOnlyRedirect = await resolveFounderOnlyTenantWorkspaceRedirect(tenantSlug);
  if (founderOnlyRedirect) {
    redirect(founderOnlyRedirect);
  }
  const initialShellSnapshot = await loadOptionalAcceleratorWorkspaceShellSeed(tenantSlug);

  return (
    <AcceleratorTenantWorkspaceLayout
      initialShellSnapshot={initialShellSnapshot}
      tenantSlug={tenantSlug}
      variant="directory"
    >
      {children}
    </AcceleratorTenantWorkspaceLayout>
  );
}
