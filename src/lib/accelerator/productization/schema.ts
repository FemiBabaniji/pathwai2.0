import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AcceleratorDocumentsFilterCapabilityPresetKey,
  AcceleratorDocumentsFilterSystem,
} from "./document-filter-capabilities";
import type { FounderPortalShellRendererKey } from "./shell-renderer-keys";
import type { AcceleratorWorkspacePageKey } from "@/lib/accelerator/workspace-pages";
import type {
  AcceleratorWorkspaceLayoutSlot,
  AcceleratorWorkspaceWidgetId,
} from "@/lib/accelerator/workspace-widget-schema";
import type { PortfolioFieldScope } from "@/lib/accelerator/portfolio/field-scopes";

export type AcceleratorProductizationCategory = "tenant_preset" | "widget_set_choice" | "intake_mapping_profile" | "terminology_profile" | "notification_preset" | "shared_core_logic";
export type KnownAcceleratorTenantPresetKey =
  | "bfn_networking"
  | "immigration_workspace_accelerator_v1"
  | "generic_accelerator";
export type AcceleratorTenantPresetKey = KnownAcceleratorTenantPresetKey | (string & {});
export type AcceleratorShellPresetKey = "accelerator_editorial_shell" | "shared_founder_portfolio_shell";
export type AcceleratorThemePresetKey = "accelerator_editorial" | "generic_founder_portfolio";
export type AcceleratorWorkspaceStructureKey = "founder_portfolio_editorial_v1" | "generic_founder_portfolio_v1" | "immigration_reference_stack_v1";
export type KnownAcceleratorWidgetSetKey =
  | "accelerator_portfolio_editorial_v1"
  | "immigration_workspace_portfolio_v1"
  | "immigration_workspace_matter_v2"
  | "accelerator_portfolio_v1";
export type AcceleratorWidgetSetKey = KnownAcceleratorWidgetSetKey | (string & {});
export type AcceleratorTerminologyProfileKey = "default_founder_networking_v1" | "immigration_workspace_bracketed_v1";
export type AcceleratorIntakeMappingProfileKey = "bfn_founder_intake_v1" | "generic_founder_networking_v1";
export type AcceleratorSourceMappingProfileKey = "bfn_airtable_founder_intake_v1" | "generic_airtable_founder_intake_v1";
export type AcceleratorNotificationPurposeKey = "portal_ready" | "update_request" | "context_refresh" | "stale_profile_nudge";
export type AcceleratorNotificationPresetKey = "bfn_founder_notifications_v1" | "generic_founder_notifications_v1";

export type AcceleratorPublicRouteStyle = "default_host" | "tenant_slug";
export type AcceleratorTenantSecurityProfile = "standard" | "sensitive_documents";
export type AcceleratorWidgetVisibility = "visible" | "hidden" | "operator_only";
export type AcceleratorDirectoryAccessPolicy = "tenant_members_only" | "member_or_portal_holder";
export type AcceleratorTenantMemberRole = "owner" | "admin" | "editor" | "viewer";
export type AcceleratorRbacOperatorTenantRole = Exclude<AcceleratorTenantMemberRole, "viewer">;
export type AcceleratorRbacPortalOwnerParticipantRole = "client_contact";
export type AcceleratorTenantFieldScopeMap = Partial<Record<AcceleratorTenantMemberRole, readonly PortfolioFieldScope[]>>;

export type AcceleratorTenantRbacConfig = {
  superAdminEmails?: string[] | null;
  operatorTenantRoles?: AcceleratorRbacOperatorTenantRole[] | null;
  portalOwnerParticipantRole?: AcceleratorRbacPortalOwnerParticipantRole | null;
  fieldScopesByTenantRole?: AcceleratorTenantFieldScopeMap | null;
};

export type AcceleratorTenantWidgetOverrideRecord = {
  widgetId: AcceleratorWorkspaceWidgetId;
  enabled?: boolean | null;
  slot?: AcceleratorWorkspaceLayoutSlot | null;
  order?: number | null;
  isRequired?: boolean | null;
  defaultVisibility?: AcceleratorWidgetVisibility | null;
  columnSpan?: 2 | 3 | 4 | 6 | null;
};

export type AcceleratorTenantWidgetCompositionRecord = {
  widgets?: readonly AcceleratorTenantWidgetOverrideRecord[] | null;
};

export type AcceleratorNotificationPurposeOverrideRecord = {
  enabled?: boolean | null;
  defaultCadence?: string | null;
  copyFamily?: string | null;
  requiresOperatorApproval?: boolean | null;
  subjectTemplate?: string | null;
  bodyTemplate?: string | null;
};

export type AcceleratorTenantProductOverrideRecord = {
  enabledPages?: readonly AcceleratorWorkspacePageKey[] | null;
  pageVisibilityOverrides?: Partial<Record<AcceleratorWorkspacePageKey, boolean>> | null;
  shellPresetKey?: AcceleratorShellPresetKey | null;
  shellRendererKey?: FounderPortalShellRendererKey | null;
  themePresetKey?: AcceleratorThemePresetKey | null;
  workspaceStructureKey?: AcceleratorWorkspaceStructureKey | null;
  widgetSetKey?: AcceleratorWidgetSetKey | null;
  widgetComposition?: AcceleratorTenantWidgetCompositionRecord | null;
  documentsFilterCapabilityPresetKey?: AcceleratorDocumentsFilterCapabilityPresetKey | null;
  documentsFilterSystem?: AcceleratorDocumentsFilterSystem | null;
  terminologyProfileKey?: AcceleratorTerminologyProfileKey | null;
  intakeMappingProfileKey?: AcceleratorIntakeMappingProfileKey | null;
  sourceMappingProfileKey?: AcceleratorSourceMappingProfileKey | null;
  notificationPresetKey?: AcceleratorNotificationPresetKey | null;
  notificationPurposeOverrides?: Partial<Record<AcceleratorNotificationPurposeKey, AcceleratorNotificationPurposeOverrideRecord>> | null;
  publicRouteStyle?: AcceleratorPublicRouteStyle | null;
  securityProfile?: AcceleratorTenantSecurityProfile | null;
  directoryAccessPolicy?: AcceleratorDirectoryAccessPolicy | null;
  brandName?: string | null;
  brandLogoSrc?: string | null;
  brandLogoAlt?: string | null;
  defaultAiHighlightColor?: string | null;
  rbac?: AcceleratorTenantRbacConfig | null;
};

export type AcceleratorTenantProductConfigRecord = {
  presetKey?: AcceleratorTenantPresetKey | null;
  overrides?: AcceleratorTenantProductOverrideRecord | null;
};

export type AcceleratorProductizationInventoryItem = {
  id: string;
  label: string;
  category: AcceleratorProductizationCategory;
  currentOwner: string;
  targetOwner: string;
  rationale: string;
};

export type AcceleratorTenantPreset = {
  key: AcceleratorTenantPresetKey;
  name: string;
  enabledPages: readonly AcceleratorWorkspacePageKey[];
  themePresetKey: AcceleratorThemePresetKey;
  shellPresetKey: AcceleratorShellPresetKey;
  workspaceStructureKey: AcceleratorWorkspaceStructureKey;
  widgetSetKey: AcceleratorWidgetSetKey;
  documentsFilterCapabilityPresetKey: AcceleratorDocumentsFilterCapabilityPresetKey;
  documentsFilterSystem?: AcceleratorDocumentsFilterSystem | null;
  terminologyProfileKey: AcceleratorTerminologyProfileKey;
  intakeMappingProfileKey: AcceleratorIntakeMappingProfileKey;
  sourceMappingProfileKey: AcceleratorSourceMappingProfileKey;
  notificationPresetKey: AcceleratorNotificationPresetKey;
  capabilityPresetKey: string;
  securityProfile: AcceleratorTenantSecurityProfile;
  directoryAccessPolicy: AcceleratorDirectoryAccessPolicy;
  description: string;
  brandLogoSrc?: string | null;
  brandLogoAlt?: string | null;
  defaultAiHighlightColor?: string | null;
  rbac?: AcceleratorTenantRbacConfig | null;
};

export type AcceleratorWidgetSetEntry = {
  widgetId: AcceleratorWorkspaceWidgetId;
  slot: AcceleratorWorkspaceLayoutSlot;
  order: number;
  isRequired: boolean;
  defaultVisibility: AcceleratorWidgetVisibility;
  columnSpan?: 2 | 3 | 4 | 6;
};

export type AcceleratorWidgetSet = {
  key: AcceleratorWidgetSetKey;
  name: string;
  layoutId: string;
  widgets: readonly AcceleratorWidgetSetEntry[];
};

export type AcceleratorFounderIntakeStepId = "founder" | "startup" | "goals" | "support" | "peer" | "logistics";

export type AcceleratorIntakeSourceFieldAlias = {
  canonicalField: string;
  aliases: readonly string[];
};

export type AcceleratorIntakePageCopy = {
  introLine: string;
  stepBlurbs: Readonly<Record<AcceleratorFounderIntakeStepId, string>>;
};

export type AcceleratorIntakeMappingProfile = {
  key: AcceleratorIntakeMappingProfileKey;
  name: string;
  terminologyProfileKey?: AcceleratorTerminologyProfileKey | null;
  sourceFields: readonly string[];
  requiredFields: readonly string[];
  fieldAliases: readonly AcceleratorIntakeSourceFieldAlias[];
  droppedFieldPolicy: "store_hidden" | "ignore" | "operator_only";
  intakePageCopy: AcceleratorIntakePageCopy;
};

export type AcceleratorSourceMappingField = {
  canonicalField: string;
  sourceFields: readonly string[];
};

export type AcceleratorSourceMappingProfile = {
  key: AcceleratorSourceMappingProfileKey;
  name: string;
  sourceFields: readonly string[];
  fieldMappings: readonly AcceleratorSourceMappingField[];
};

export type AcceleratorNotificationPreset = {
  key: AcceleratorNotificationPresetKey;
  name: string;
  terminologyProfileKey?: AcceleratorTerminologyProfileKey | null;
  enabledPurposes: readonly AcceleratorNotificationPurposeKey[];
  defaultCadence: Readonly<Record<AcceleratorNotificationPurposeKey, string>>;
  copyFamilies: Readonly<Record<AcceleratorNotificationPurposeKey, string>>;
  requiresOperatorApprovalFor: readonly AcceleratorNotificationPurposeKey[];
  subjectTemplates: Readonly<Record<AcceleratorNotificationPurposeKey, string>>;
  bodyTemplates: Readonly<Record<AcceleratorNotificationPurposeKey, string>>;
};

export type ResolvedAcceleratorTenantProductConfig = {
  tenantId: string;
  tenantSlug: string;
  tenantName: string | null;
  brandName: string;
  brandLogoSrc: string | null;
  brandLogoAlt: string | null;
  defaultAiHighlightColor: string | null;
  preset: AcceleratorTenantPreset;
  presetKey: AcceleratorTenantPresetKey;
  enabledPages: readonly AcceleratorWorkspacePageKey[];
  shellPresetKey: AcceleratorShellPresetKey;
  shellRendererKey?: FounderPortalShellRendererKey | null;
  themePresetKey: AcceleratorThemePresetKey;
  workspaceStructureKey: AcceleratorWorkspaceStructureKey;
  widgetSetKey: AcceleratorWidgetSetKey;
  widgetComposition?: AcceleratorTenantWidgetCompositionRecord | null;
  resolvedWidgetSet?: AcceleratorWidgetSet | null;
  documentsFilterCapabilityPresetKey: AcceleratorDocumentsFilterCapabilityPresetKey;
  documentsFilterSystem?: AcceleratorDocumentsFilterSystem | null;
  terminologyProfileKey: AcceleratorTerminologyProfileKey;
  intakeMappingProfileKey: AcceleratorIntakeMappingProfileKey;
  sourceMappingProfileKey: AcceleratorSourceMappingProfileKey;
  notificationPresetKey: AcceleratorNotificationPresetKey;
  notificationPurposeOverrides?: Partial<Record<AcceleratorNotificationPurposeKey, AcceleratorNotificationPurposeOverrideRecord>> | null;
  publicRouteStyle: AcceleratorPublicRouteStyle;
  securityProfile: AcceleratorTenantSecurityProfile;
  directoryAccessPolicy: AcceleratorDirectoryAccessPolicy;
  rbac: AcceleratorTenantRbacConfig | null;
  paths: {
    founderIntake: string;
    directory: string;
    dashboard: string;
    campaigns: string;
  };
};

export type AcceleratorTenantProductTenantRow = {
  id: string;
  slug?: string | null;
  name?: string | null;
  metadata?: Record<string, unknown> | null;
  settings?: Record<string, unknown> | null;
};

export type AcceleratorProductizationDbClient = SupabaseClient;
