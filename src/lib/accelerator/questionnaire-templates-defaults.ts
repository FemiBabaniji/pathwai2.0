import { buildBfnCohortIntakeTemplate } from "./questionnaire-templates-default-intake-template";
import { buildBfnRecurringQuestionnaireTemplates } from "./questionnaire-templates-default-recurring";
import { buildBfnTriggeredQuestionnaireTemplates } from "./questionnaire-templates-default-triggered";

export function buildBfnDefaultQuestionnaireTemplates(tenantSlug: string) {
  const normalizedTenantSlug = tenantSlug.trim().toLowerCase();
  const tenantId = `default-${normalizedTenantSlug}`;
  const buildId = (slug: string) => `default-${normalizedTenantSlug}-${slug}`;
  return [
    buildBfnCohortIntakeTemplate({ tenantId, tenantSlug: normalizedTenantSlug, buildId }),
    ...buildBfnRecurringQuestionnaireTemplates({ tenantId, buildId }),
    ...buildBfnTriggeredQuestionnaireTemplates({ tenantId, buildId }),
  ];
}

export function buildDefaultAcceleratorQuestionnaireTemplates(args: {
  tenantSlug: string;
}) {
  return buildBfnDefaultQuestionnaireTemplates(args.tenantSlug);
}
