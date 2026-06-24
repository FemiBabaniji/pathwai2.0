import type {
  AcceleratorTenantProductConfigRecord,
} from "./schema";
import {
  ADMIN_PORTFOLIO_FIELD_SCOPES,
  OPERATOR_PORTFOLIO_FIELD_SCOPES,
} from "@/lib/accelerator/portfolio/field-scopes";

export function buildExplicitBfnAcceleratorProductConfig(args: {
  brandName: string;
}) : AcceleratorTenantProductConfigRecord {
  return {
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
      brandName: args.brandName.trim(),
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
  };
}

export function buildBfnAcceleratorTenantSettingsOverride(args: {
  brandName: string;
}) {
  return {
    accelerator: {
      starterTemplate: "startup_portfolio",
      fleetGrouping: "cohort_program_audience",
      product: buildExplicitBfnAcceleratorProductConfig(args),
    },
  };
}

export function buildBfnAcceleratorTenantMetadataOverride(args: {
  brandName: string;
}) {
  return {
    accelerator: {
      fleetSemantics: "cohort_program_grouping",
      renderContract: "accelerator",
      product: buildExplicitBfnAcceleratorProductConfig(args),
    },
  };
}
