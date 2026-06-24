import { describe, expect, it } from "vitest";
import {
  ADMIN_PORTFOLIO_FIELD_SCOPES,
  OPERATOR_PORTFOLIO_FIELD_SCOPES,
} from "@/lib/accelerator/portfolio/field-scopes";
import {
  buildBfnAcceleratorTenantMetadataOverride,
  buildBfnAcceleratorTenantSettingsOverride,
  buildExplicitBfnAcceleratorProductConfig,
} from "@/lib/accelerator/productization/bfn-tenant-config";

describe("BFN tenant config helpers", () => {
  it("pins the BFN product config explicitly instead of relying on preset fallback", () => {
    expect(buildExplicitBfnAcceleratorProductConfig({
      brandName: "BFN Incubator UofT",
    })).toEqual({
      presetKey: "bfn_networking",
      overrides: {
        shellPresetKey: "accelerator_editorial_shell",
        themePresetKey: "accelerator_editorial",
        workspaceStructureKey: "founder_portfolio_editorial_v1",
        widgetSetKey: "accelerator_portfolio_editorial_v1",
        documentsFilterCapabilityPresetKey: "founder_portfolio_default_v1",
        intakeMappingProfileKey: "bfn_founder_intake_v1",
        sourceMappingProfileKey: "bfn_airtable_founder_intake_v1",
        notificationPresetKey: "bfn_founder_notifications_v1",
        publicRouteStyle: "default_host",
        directoryAccessPolicy: "member_or_portal_holder",
        brandName: "BFN Incubator UofT",
        brandLogoSrc: "/brand/bfn-logo-colour.png",
        brandLogoAlt: "Black Founders Network",
        defaultAiHighlightColor: "#2F5DD7",
        rbac: {
          superAdminEmails: ["ofbabaniji@gmail.com"],
          operatorTenantRoles: ["owner", "admin", "editor"],
          portalOwnerParticipantRole: "client_contact",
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

  it("builds tenant settings and metadata overrides with the explicit product config", () => {
    const settingsOverride = buildBfnAcceleratorTenantSettingsOverride({
      brandName: "BFN Incubator UofT",
    });
    const metadataOverride = buildBfnAcceleratorTenantMetadataOverride({
      brandName: "BFN Incubator UofT",
    });

    expect(settingsOverride).toEqual({
      accelerator: {
        starterTemplate: "startup_portfolio",
        fleetGrouping: "cohort_program_audience",
        product: buildExplicitBfnAcceleratorProductConfig({
          brandName: "BFN Incubator UofT",
        }),
      },
    });

    expect(metadataOverride).toEqual({
      accelerator: {
        fleetSemantics: "cohort_program_grouping",
        renderContract: "accelerator",
        product: buildExplicitBfnAcceleratorProductConfig({
          brandName: "BFN Incubator UofT",
        }),
      },
    });
  });
});
