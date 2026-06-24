import { notFound, redirect } from "next/navigation";
import { loadAcceleratorQuestionnaireWorkspace } from "@/lib/accelerator/questionnaire-workspace";
import type {
  AcceleratorWorkspaceRouteParams,
  EnabledAcceleratorWorkspaceContext,
} from "@/lib/accelerator/workspace-page";
import { requirePortalSmartIntakesPageRole } from "@/lib/portal-system/page-access";
import { buildPortalWorkspacePaths } from "@/lib/portal-system/workspace-routes";
import { loadOptionalTenantSlugVertical } from "@/lib/tenant/load-tenant-vertical";

export async function resolveQuestionnairesWorkspaceTenantSlug(args: {
  params: AcceleratorWorkspaceRouteParams;
}) {
  const { tenantSlug } = await args.params;
  const vertical = await loadOptionalTenantSlugVertical(tenantSlug);
  if (!vertical) {
    notFound();
  }

  if (vertical !== "accelerator") {
    await requirePortalSmartIntakesPageRole({
      tenantSlug,
      nextPath: `/${tenantSlug}/dashboard/questionnaires`,
    });
    redirect(buildPortalWorkspacePaths(tenantSlug).smartIntakes);
  }

  return tenantSlug;
}

export function loadAcceleratorQuestionnairesWorkspacePageData(args: {
  workspace: EnabledAcceleratorWorkspaceContext;
}) {
  return {
    templatesPromise: loadAcceleratorQuestionnaireWorkspace({
      db: args.workspace.db,
      tenantId: args.workspace.tenant.id,
      tenantSlug: args.workspace.tenant.slug,
    }).then((questionnaireWorkspace) => questionnaireWorkspace.templates),
  };
}

export type AcceleratorQuestionnairesWorkspacePageData = ReturnType<typeof loadAcceleratorQuestionnairesWorkspacePageData>;
