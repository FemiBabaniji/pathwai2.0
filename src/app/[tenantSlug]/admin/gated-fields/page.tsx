import { notFound } from "next/navigation";
import { AcceleratorAdminGatedFieldsPage } from "@/components/dashboard/accelerator/gated-fields/AcceleratorAdminGatedFieldsPage";
import { isFounderGatedFieldsAuditEnabledForTenant } from "@/lib/accelerator/gated-fields-rollout";
import { requireTenantSlugPageRole } from "@/lib/tenant/auth";

export default async function TenantAdminGatedFieldsPage({
  params,
}: {
  params: Promise<{ tenantSlug: string }>;
}) {
  const { tenantSlug } = await params;
  if (!isFounderGatedFieldsAuditEnabledForTenant(tenantSlug)) {
    notFound();
  }

  const auth = await requireTenantSlugPageRole(tenantSlug, ["owner", "admin"], {
    nextPath: `/${tenantSlug}/admin/gated-fields`,
  });

  return (
    <AcceleratorAdminGatedFieldsPage
      settingsHref={`/${tenantSlug}/dashboard/settings`}
      tenantName={auth.tenant.name}
      tenantSlug={tenantSlug}
    />
  );
}
