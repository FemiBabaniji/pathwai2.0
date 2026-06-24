import type {
  AcceleratorTenantPreset,
  KnownAcceleratorTenantPresetKey,
  AcceleratorTenantPresetKey,
} from "./schema";
import {
  ADMIN_PORTFOLIO_FIELD_SCOPES,
  OPERATOR_PORTFOLIO_FIELD_SCOPES,
} from "@/lib/accelerator/portfolio/field-scopes";

const DEFAULT_ACCELERATOR_FIELD_SCOPES_BY_TENANT_ROLE = {
  owner: [...ADMIN_PORTFOLIO_FIELD_SCOPES],
  admin: [...ADMIN_PORTFOLIO_FIELD_SCOPES],
  editor: [...OPERATOR_PORTFOLIO_FIELD_SCOPES],
  viewer: [],
} as const;

export const KNOWN_ACCELERATOR_TENANT_PRESET_KEYS = [
  "bfn_networking",
  "immigration_workspace_accelerator_v1",
  "generic_accelerator",
] as const satisfies readonly KnownAcceleratorTenantPresetKey[];

export const ACCELERATOR_TENANT_PRESETS = {
  bfn_networking: {
    key: "bfn_networking",
    name: "BFN Networking",
    enabledPages: [
      "directory",
      "solutions",
      "fleet",
      "requests",
      "results",
      "campaigns",
      "questionnaires",
      "records",
      "ask",
      "rollout",
      "settings",
    ],
    themePresetKey: "accelerator_editorial",
    shellPresetKey: "accelerator_editorial_shell",
    workspaceStructureKey: "founder_portfolio_editorial_v1",
    widgetSetKey: "accelerator_portfolio_editorial_v1",
    documentsFilterCapabilityPresetKey: "founder_portfolio_default_v1",
    terminologyProfileKey: "default_founder_networking_v1",
    intakeMappingProfileKey: "bfn_founder_intake_v1",
    sourceMappingProfileKey: "bfn_airtable_founder_intake_v1",
    notificationPresetKey: "bfn_founder_notifications_v1",
    capabilityPresetKey: "networking_default",
    securityProfile: "standard",
    directoryAccessPolicy: "member_or_portal_holder",
    description: "Editorial networking-first founder experience tuned for the BFN incubator.",
    brandLogoSrc: "/brand/bfn-logo-colour.png",
    brandLogoAlt: "Black Founders Network",
    defaultAiHighlightColor: "#2F5DD7",
    rbac: {
      superAdminEmails: ["ofbabaniji@gmail.com"],
      operatorTenantRoles: ["owner", "admin", "editor"],
      portalOwnerParticipantRole: "client_contact",
      fieldScopesByTenantRole: DEFAULT_ACCELERATOR_FIELD_SCOPES_BY_TENANT_ROLE,
    },
  },
  immigration_workspace_accelerator_v1: {
    key: "immigration_workspace_accelerator_v1",
    name: "Immigration Workspace",
    enabledPages: [
      "directory",
      "solutions",
      "fleet",
      "requests",
      "results",
      "questionnaires",
      "smartIntakes",
      "ask",
      "rollout",
      "settings",
    ],
    themePresetKey: "accelerator_editorial",
    shellPresetKey: "accelerator_editorial_shell",
    workspaceStructureKey: "immigration_reference_stack_v1",
    widgetSetKey: "immigration_workspace_matter_v2",
    documentsFilterCapabilityPresetKey: "immigration_workspace_default_v1",
    terminologyProfileKey: "immigration_workspace_bracketed_v1",
    intakeMappingProfileKey: "bfn_founder_intake_v1",
    sourceMappingProfileKey: "bfn_airtable_founder_intake_v1",
    notificationPresetKey: "bfn_founder_notifications_v1",
    capabilityPresetKey: "networking_default",
    securityProfile: "sensitive_documents",
    directoryAccessPolicy: "member_or_portal_holder",
    description: "Accelerator-backed immigration workspace preset with bracketed client and matter terminology. Reference: docs/IMMIGRATION_WORKSPACE_WIDGET_SYSTEM_REFERENCE.md",
    defaultAiHighlightColor: "#2F5DD7",
    rbac: {
      operatorTenantRoles: ["owner", "admin", "editor"],
      fieldScopesByTenantRole: DEFAULT_ACCELERATOR_FIELD_SCOPES_BY_TENANT_ROLE,
    },
  },
  generic_accelerator: {
    key: "generic_accelerator",
    name: "Generic Accelerator",
    enabledPages: [
      "directory",
      "solutions",
      "fleet",
      "requests",
      "results",
      "campaigns",
      "questionnaires",
      "records",
      "ask",
      "rollout",
      "settings",
    ],
    themePresetKey: "generic_founder_portfolio",
    shellPresetKey: "shared_founder_portfolio_shell",
    workspaceStructureKey: "generic_founder_portfolio_v1",
    widgetSetKey: "accelerator_portfolio_v1",
    documentsFilterCapabilityPresetKey: "founder_portfolio_default_v1",
    terminologyProfileKey: "default_founder_networking_v1",
    intakeMappingProfileKey: "generic_founder_networking_v1",
    sourceMappingProfileKey: "generic_airtable_founder_intake_v1",
    notificationPresetKey: "generic_founder_notifications_v1",
    capabilityPresetKey: "networking_default",
    securityProfile: "standard",
    directoryAccessPolicy: "tenant_members_only",
    description: "Shared baseline founder-networking product for accelerator tenants.",
    brandLogoSrc: null,
    brandLogoAlt: null,
    defaultAiHighlightColor: null,
    rbac: {
      operatorTenantRoles: ["owner", "admin", "editor"],
      fieldScopesByTenantRole: DEFAULT_ACCELERATOR_FIELD_SCOPES_BY_TENANT_ROLE,
    },
  },
} as const satisfies Record<string, AcceleratorTenantPreset>;

export function getAcceleratorTenantPreset(key: string | null | undefined) {
  if (!key) return null;
  return (ACCELERATOR_TENANT_PRESETS[key as keyof typeof ACCELERATOR_TENANT_PRESETS] ?? null) as AcceleratorTenantPreset | null;
}

export function isAcceleratorTenantPresetKey(
  key: string | null | undefined,
): key is AcceleratorTenantPresetKey {
  return typeof key === "string" && key.trim().length > 0;
}

export function isKnownAcceleratorTenantPresetKey(
  key: string | null | undefined,
): key is KnownAcceleratorTenantPresetKey {
  return !!key && key in ACCELERATOR_TENANT_PRESETS;
}

export function isImmigrationWorkspaceAcceleratorPresetKey(key: string | null | undefined) {
  return key === "immigration_workspace_accelerator_v1";
}

export function isBfnStyledAcceleratorPresetKey(key: string | null | undefined) {
  return key === "bfn_networking" || isImmigrationWorkspaceAcceleratorPresetKey(key);
}
