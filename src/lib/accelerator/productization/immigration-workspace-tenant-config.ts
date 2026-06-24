import type {
  AcceleratorTenantProductConfigRecord,
} from "./schema";
import {
  ADMIN_PORTFOLIO_FIELD_SCOPES,
  OPERATOR_PORTFOLIO_FIELD_SCOPES,
} from "@/lib/accelerator/portfolio/field-scopes";

// Reference source for future Immigration Workspace widget/layout divergence:
// docs/IMMIGRATION_WORKSPACE_WIDGET_SYSTEM_REFERENCE.md
export const IMMIGRATION_WORKSPACE_WIDGET_SYSTEM_REFERENCE_DOC =
  "docs/IMMIGRATION_WORKSPACE_WIDGET_SYSTEM_REFERENCE.md";

export function buildExplicitImmigrationWorkspaceAcceleratorProductConfig(args: {
  brandName: string;
}) : AcceleratorTenantProductConfigRecord {
  return {
    presetKey: "immigration_workspace_accelerator_v1",
    overrides: {
      shellPresetKey: "accelerator_editorial_shell",
      themePresetKey: "accelerator_editorial",
      workspaceStructureKey: "immigration_reference_stack_v1",
      widgetSetKey: "immigration_workspace_matter_v2",
      documentsFilterCapabilityPresetKey: "immigration_workspace_default_v1",
      terminologyProfileKey: "immigration_workspace_bracketed_v1",
      intakeMappingProfileKey: "bfn_founder_intake_v1",
      sourceMappingProfileKey: "bfn_airtable_founder_intake_v1",
      notificationPresetKey: "bfn_founder_notifications_v1",
      publicRouteStyle: "default_host",
      securityProfile: "sensitive_documents",
      directoryAccessPolicy: "member_or_portal_holder",
      brandName: args.brandName.trim(),
      defaultAiHighlightColor: "#2F5DD7",
      rbac: {
        operatorTenantRoles: ["owner", "admin", "editor"],
        fieldScopesByTenantRole: {
          owner: [...ADMIN_PORTFOLIO_FIELD_SCOPES],
          admin: [...ADMIN_PORTFOLIO_FIELD_SCOPES],
          editor: [...OPERATOR_PORTFOLIO_FIELD_SCOPES],
          viewer: [],
        },
      },
    },
  };
}

export function buildImmigrationWorkspaceAcceleratorTenantSettingsOverride(args: {
  brandName: string;
}) {
  return {
    accelerator: {
      starterTemplate: "startup_portfolio",
      fleetGrouping: "cohort_program_audience",
      product: buildExplicitImmigrationWorkspaceAcceleratorProductConfig(args),
    },
  };
}

export function buildImmigrationWorkspaceAcceleratorTenantMetadataOverride(args: {
  brandName: string;
}) {
  return {
    accelerator: {
      fleetSemantics: "cohort_program_grouping",
      renderContract: "accelerator",
      product: buildExplicitImmigrationWorkspaceAcceleratorProductConfig(args),
    },
  };
}
