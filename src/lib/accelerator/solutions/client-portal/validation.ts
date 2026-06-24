import { assertPortalBuilderRoutePlanTiersToInstantiationPrimitive, buildPortalBuilderPrimitiveRoutePlan } from "@/lib/accelerator/portal-builder";
import { buildClientPortalValidationChecks } from "./validation-checks";
import type { ClientPortalSolutionDraft, ClientPortalSolutionValidation } from "./types";

export function validateClientPortalSolutionDraft(
  draft: ClientPortalSolutionDraft,
  options: { requirePortalBinding?: boolean; checkedAt?: string | null } = {},
): ClientPortalSolutionValidation {
  const routePlan = assertPortalBuilderRoutePlanTiersToInstantiationPrimitive(
    buildPortalBuilderPrimitiveRoutePlan({
      blueprint: draft.blueprint,
      release: draft.blueprintRelease,
    }),
  );
  const checks = buildClientPortalValidationChecks({
    draft,
    requirePortalBinding: options.requirePortalBinding === true,
    routePlan,
  });

  return {
    ok: checks.every((item) => item.status === "pass"),
    checkedAt: options.checkedAt ?? new Date().toISOString(),
    checks,
    routePlan,
  };
}
