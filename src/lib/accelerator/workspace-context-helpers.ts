import {
  ACCELERATOR_READ_ROLES,
  ACCELERATOR_WRITE_ROLES,
  requireAcceleratorCampaignPageRole,
  requireAcceleratorQuestionnairePageRole,
  requireAcceleratorReadPageRole,
  requireAcceleratorRequestsPageRole,
  requireAcceleratorResultsPageRole,
} from "@/lib/accelerator/access";
import { buildAcceleratorWorkspaceSubtitle } from "@/lib/accelerator/workspace-subtitle";
import type { AcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";
import type {
  TenantMembershipContext,
  TenantRole,
} from "@/lib/tenant/auth";
import type { AcceleratorWorkspaceAccess } from "./workspace-context";

export type AcceleratorWorkspaceShell = {
  askHref: string;
  campaignsHref: string | null;
  directoryHref: string;
  solutionsHref: string | null;
  questionnairesHref: string | null;
  requestsHref: string;
  resultsHref: string;
  sessionUserEmail: string | null;
  sessionUserName: string | null;
  settingsHref: string | null;
  tenantName: string;
  tenantSlug: string;
  workspaceSubtitle: string | null;
};

export async function requireAcceleratorWorkspaceIdentity(args: {
  access: AcceleratorWorkspaceAccess;
  nextPath: string;
  tenantSlug: string;
}) {
  switch (args.access) {
    case "campaign":
      return requireAcceleratorCampaignPageRole({
        tenantSlug: args.tenantSlug,
        nextPath: args.nextPath,
      });
    case "questionnaire":
      return requireAcceleratorQuestionnairePageRole({
        tenantSlug: args.tenantSlug,
        nextPath: args.nextPath,
      });
    case "requests":
      return requireAcceleratorRequestsPageRole({
        tenantSlug: args.tenantSlug,
        nextPath: args.nextPath,
      });
    case "results":
      return requireAcceleratorResultsPageRole({
        tenantSlug: args.tenantSlug,
        nextPath: args.nextPath,
      });
    case "read":
    default:
      return requireAcceleratorReadPageRole({
        tenantSlug: args.tenantSlug,
        nextPath: args.nextPath,
      });
  }
}

export function hasAcceleratorWorkspaceAccess(
  access: AcceleratorWorkspaceAccess,
  tenantRole: TenantRole,
) {
  switch (access) {
    case "campaign":
    case "questionnaire":
    case "requests":
      return ACCELERATOR_WRITE_ROLES.includes(tenantRole);
    case "results":
    case "read":
    default:
      return ACCELERATOR_READ_ROLES.includes(tenantRole);
  }
}

export function buildAcceleratorWorkspaceShell(args: {
  canManageCampaigns: boolean;
  productConfig?: { terminologyProfileKey?: string | null } | null;
  sessionUserEmail: string | null;
  sessionUserName: string | null;
  tenant: TenantMembershipContext["tenant"];
  workspacePaths: AcceleratorWorkspacePaths;
}) : AcceleratorWorkspaceShell {
  return {
    askHref: args.workspacePaths.ask,
    campaignsHref: args.canManageCampaigns ? args.workspacePaths.campaigns : null,
    directoryHref: args.workspacePaths.directory,
    solutionsHref: args.canManageCampaigns ? args.workspacePaths.solutions ?? `${args.workspacePaths.dashboard}/solutions` : null,
    questionnairesHref: args.canManageCampaigns ? args.workspacePaths.questionnaires : null,
    requestsHref: args.workspacePaths.requests,
    resultsHref: args.workspacePaths.results,
    sessionUserEmail: args.sessionUserEmail,
    sessionUserName: args.sessionUserName,
    settingsHref: args.canManageCampaigns ? args.workspacePaths.settings : null,
    tenantName: args.tenant.name,
    tenantSlug: args.tenant.slug,
    workspaceSubtitle: buildAcceleratorWorkspaceSubtitle({
      tenantSlug: args.tenant.slug,
      terminologyProfileKey: args.productConfig?.terminologyProfileKey ?? null,
    }),
  };
}
