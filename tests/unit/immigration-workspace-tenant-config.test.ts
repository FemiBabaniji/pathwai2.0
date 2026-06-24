import { describe, expect, it } from "vitest";
import {
  ADMIN_PORTFOLIO_FIELD_SCOPES,
  OPERATOR_PORTFOLIO_FIELD_SCOPES,
} from "@/lib/accelerator/portfolio/field-scopes";
import {
  buildExplicitImmigrationWorkspaceAcceleratorProductConfig,
  buildImmigrationWorkspaceAcceleratorTenantMetadataOverride,
  buildImmigrationWorkspaceAcceleratorTenantSettingsOverride,
} from "@/lib/accelerator/productization/immigration-workspace-tenant-config";

describe("immigration workspace tenant config helpers", () => {
  it("pins immigration workspace tenants to the reusable workspace preset", () => {
    expect(buildExplicitImmigrationWorkspaceAcceleratorProductConfig({
      brandName: "Global Bridge",
    })).toEqual({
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
        brandName: "Global Bridge",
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
    });
  });

  it("builds tenant settings and metadata overrides with the reusable immigration workspace config", () => {
    const settingsOverride = buildImmigrationWorkspaceAcceleratorTenantSettingsOverride({
      brandName: "Global Bridge",
    });
    const metadataOverride = buildImmigrationWorkspaceAcceleratorTenantMetadataOverride({
      brandName: "Global Bridge",
    });

    expect(settingsOverride).toEqual({
      accelerator: {
        starterTemplate: "startup_portfolio",
        fleetGrouping: "cohort_program_audience",
        product: buildExplicitImmigrationWorkspaceAcceleratorProductConfig({
          brandName: "Global Bridge",
        }),
      },
    });

    expect(metadataOverride).toEqual({
      accelerator: {
        fleetSemantics: "cohort_program_grouping",
        renderContract: "accelerator",
        product: buildExplicitImmigrationWorkspaceAcceleratorProductConfig({
          brandName: "Global Bridge",
        }),
      },
    });
  });
});
