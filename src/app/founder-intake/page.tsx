import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import {
  FounderIntakePageContent,
} from "@/app/intake/founder/page";
import {
  resolveAcceleratorIntakeMappingProfileFromConfig,
} from "@/lib/accelerator/productization";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { resolveTenantFromHeaderStores } from "@/lib/tenant/resolve";

export const dynamic = "force-dynamic";

export default async function FounderIntakeTenantHostPage() {
  const [headerStore, cookieStore] = await Promise.all([headers(), cookies()]);
  const tenant = await resolveTenantFromHeaderStores(headerStore, cookieStore);

  if (!tenant) {
    notFound();
  }

  const db = getDemoAdminClient();
  const productConfig = db
    ? await loadAcceleratorTenantProductConfig({
        db,
        tenantId: tenant.id,
      })
    : null;
  const intakeProfile = productConfig
    ? resolveAcceleratorIntakeMappingProfileFromConfig(productConfig)
    : null;

  return (
    <FounderIntakePageContent
      tenantSlug={tenant.slug}
      brandName={productConfig?.brandName ?? tenant.name}
      productLabel={productConfig?.preset.name ?? null}
      terminologyProfileKey={productConfig?.terminologyProfileKey ?? null}
      intakePageCopy={intakeProfile?.intakePageCopy ?? null}
      requiredFieldKeys={intakeProfile ? intakeProfile.requiredFields : null}
    />
  );
}
