import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  FounderIntakePageContent,
} from "@/app/intake/founder/page";
import { resolveFounderIntakeCanonicalUrl } from "@/lib/accelerator/intake/navigation";
import {
  buildDefaultAcceleratorQuestionnaireTemplates,
  buildIntakePageCopyOverrideFromTemplate,
  listRequiredFounderIntakeFieldKeysForTemplate,
  loadAcceleratorQuestionnaireTemplates,
  mergeAcceleratorQuestionnaireTemplatesWithDefaults,
  selectLivePublicIntakeQuestionnaireTemplate,
} from "@/lib/accelerator/questionnaire-templates";
import {
  resolveAcceleratorIntakeMappingProfileFromConfig,
} from "@/lib/accelerator/productization";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { resolveTenantBySlug } from "@/lib/tenant/resolve";

export default async function TenantFounderIntakePage({
  params,
}: {
  params: Promise<{ tenantSlug: string }>;
}) {
  const { tenantSlug } = await params;
  const tenant = await resolveTenantBySlug(tenantSlug);
  const headerStore = await headers();
  const db = getDemoAdminClient();
  const productConfig = tenant && db
    ? await loadAcceleratorTenantProductConfig({
        db,
        tenantId: tenant.id,
      })
    : null;
  const canonicalUrl = resolveFounderIntakeCanonicalUrl({
    publicRouteStyle: productConfig?.publicRouteStyle ?? null,
    tenantHostname: tenant?.hostname ?? null,
    currentHost: headerStore.get("x-forwarded-host") ?? headerStore.get("host"),
    pathname: "/founder-intake",
  });
  if (canonicalUrl) {
    redirect(canonicalUrl);
  }
  const intakeProfile = productConfig
    ? resolveAcceleratorIntakeMappingProfileFromConfig(productConfig)
    : null;
  const livePublicIntakeTemplate = tenant && db
    ? selectLivePublicIntakeQuestionnaireTemplate({
        templates: mergeAcceleratorQuestionnaireTemplatesWithDefaults({
          defaults: buildDefaultAcceleratorQuestionnaireTemplates({
            tenantSlug: tenant.slug,
          }),
          persisted: await loadAcceleratorQuestionnaireTemplates({
            db,
            tenantId: tenant.id,
          }),
        }),
      })
    : null;
  const templateCopyOverride = buildIntakePageCopyOverrideFromTemplate(livePublicIntakeTemplate);
  const intakePageCopy = intakeProfile?.intakePageCopy
    ? {
        ...intakeProfile.intakePageCopy,
        ...(templateCopyOverride ?? {}),
        stepBlurbs: intakeProfile.intakePageCopy.stepBlurbs,
      }
    : null;
  const requiredFieldKeys = [
    ...new Set([
      ...(intakeProfile?.requiredFields ?? []),
      ...listRequiredFounderIntakeFieldKeysForTemplate(livePublicIntakeTemplate),
    ]),
  ];

  return (
    <FounderIntakePageContent
      tenantSlug={tenantSlug}
      brandName={productConfig?.brandName ?? tenant?.name ?? tenantSlug}
      productLabel={livePublicIntakeTemplate?.title ?? productConfig?.preset.name ?? null}
      terminologyProfileKey={productConfig?.terminologyProfileKey ?? null}
      intakePageCopy={intakePageCopy}
      requiredFieldKeys={requiredFieldKeys.length > 0 ? requiredFieldKeys : null}
    />
  );
}
