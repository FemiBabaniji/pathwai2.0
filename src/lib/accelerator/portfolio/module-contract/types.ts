import type { AcceleratorWidgetSetKey } from "@/lib/accelerator/productization";
import type { PortfolioMutationSource, PortfolioSurface, PortfolioWidgetId } from "../schema";
import type { PortfolioWidgetLedgerStoreKey, PortfolioWidgetSystemRegistration } from "../widget-system";

export const ACCELERATOR_PORTFOLIO_MODULE_CONTRACT_SCHEMA_VERSION = 2 as const;
export const ACCELERATOR_PORTFOLIO_MODULE_INPUT_SCHEMA_VERSION = 1 as const;
export const ACCELERATOR_PORTFOLIO_MODULE_OUTPUT_SCHEMA_VERSION = 1 as const;

export type AcceleratorPortfolioModuleAudience =
  | "founder"
  | "operator"
  | "investor"
  | "public_directory";

export type AcceleratorPortfolioModulePlacement =
  | "founder_profile"
  | "program_internal_workspace"
  | "investor_view"
  | "public_directory";

export type AcceleratorPortfolioModuleSurfaceKey =
  | PortfolioSurface
  | "workspace"
  | "hidden";

export type AcceleratorPortfolioFieldType =
  | "short_text"
  | "long_text"
  | "string_list"
  | "url"
  | "email"
  | "phone"
  | "image"
  | "file"
  | "timeline"
  | "metric"
  | "object"
  | "event";

export type AcceleratorPortfolioFounderInputKind =
  | "text"
  | "textarea"
  | "list"
  | "url"
  | "email"
  | "phone"
  | "image"
  | "upload";

export type AcceleratorPortfolioValidationFormat =
  | "url"
  | "email"
  | "phone"
  | "image_url";

export type AcceleratorPortfolioModuleBindingValidation = {
  format?: AcceleratorPortfolioValidationFormat | null;
  maxItems?: number | null;
  minItems?: number | null;
  required: boolean;
};

export type AcceleratorPortfolioModuleBindingImportance =
  | "required"
  | "nice_to_have"
  | "derived"
  | "system";

export type AcceleratorPortfolioModuleInputBinding = {
  binding: string;
  description: string;
  id: string;
  importance: AcceleratorPortfolioModuleBindingImportance;
  label: string;
  source: "dataPacket" | "records" | "ledger";
  validation: AcceleratorPortfolioModuleBindingValidation;
  valueType: AcceleratorPortfolioFieldType;
};

export type AcceleratorPortfolioModuleOutputBinding = {
  binding: string;
  description: string;
  id: string;
  label: string;
  source: "published" | "draft" | "controller" | "ledger" | "event";
  validation: AcceleratorPortfolioModuleBindingValidation;
  valueType: AcceleratorPortfolioFieldType;
};

export type AcceleratorPortfolioModuleNamedField = {
  binding: string | null;
  key: string;
  label: string;
};

export type AcceleratorPortfolioModuleEditRule = {
  fields: readonly AcceleratorPortfolioModuleNamedField[];
  kind: "founder_owned" | "operator_overridable" | "operator_locked" | "system_only";
  note: string;
};

export type AcceleratorPortfolioModuleFounderRequirement = {
  binding: string;
  description: string;
  inputKind: AcceleratorPortfolioFounderInputKind;
  key: string;
  label: string;
  required: boolean;
  validation: AcceleratorPortfolioModuleBindingValidation;
};

export type AcceleratorPortfolioModuleState = {
  description: string;
  id: "empty" | "partial" | "complete" | "stale";
  label: string;
  shareGate: "blocked" | "caution" | "ready";
};

export type AcceleratorPortfolioModuleAudienceSurface = {
  audience: AcceleratorPortfolioModuleAudience;
  description: string;
  editable: boolean;
  surface: AcceleratorPortfolioModuleSurfaceKey;
  title: string;
  visible: boolean;
};

export type AcceleratorPortfolioModuleDependency = {
  kind: "requires" | "pairs_with";
  reason: string;
  widgetId: PortfolioWidgetId;
};

export type AcceleratorPortfolioModuleFreshnessPolicy = {
  refreshPrompt: string;
  staleAfterDays: number | null;
  staleMessage: string;
  strategy: "activity_driven" | "refresh_on_material_change" | "scheduled_review";
};

export type AcceleratorPortfolioModuleUpgradeStrategy =
  | "auto_upgrade"
  | "freeze_existing"
  | "re_prompt_on_next_visit";

export type AcceleratorPortfolioModuleVersioning = {
  breakingChangeStrategy: AcceleratorPortfolioModuleUpgradeStrategy;
  contractSchemaVersion: typeof ACCELERATOR_PORTFOLIO_MODULE_CONTRACT_SCHEMA_VERSION;
  inputSchemaVersion: typeof ACCELERATOR_PORTFOLIO_MODULE_INPUT_SCHEMA_VERSION;
  instanceVersion: number;
  legacyCompatibilityKey: "legacy_widget_wiring_v1";
  outputSchemaVersion: typeof ACCELERATOR_PORTFOLIO_MODULE_OUTPUT_SCHEMA_VERSION;
  templateVersion: number;
  upgradeStrategy: AcceleratorPortfolioModuleUpgradeStrategy;
};

export type AcceleratorPortfolioModuleVisibility = {
  defaultVisibility: "visible" | "hidden" | "operator_only";
  enabledByDefault: boolean;
  isRequired: boolean;
  placementTargets: readonly AcceleratorPortfolioModulePlacement[];
  publicDirectoryMode: "hidden" | "summary";
  tenantToggleable: boolean;
};

export type AcceleratorPortfolioModuleProvenance = {
  ledgerStores: readonly PortfolioWidgetLedgerStoreKey[];
  note: string;
  trackedSources: readonly PortfolioMutationSource[];
  tracksFreshness: boolean;
};

export type AcceleratorPortfolioModuleDocument = {
  instanceVersion: number;
  schemaVersion: typeof ACCELERATOR_PORTFOLIO_MODULE_CONTRACT_SCHEMA_VERSION;
  upgradeStrategy: AcceleratorPortfolioModuleUpgradeStrategy;
  visibility: {
    defaultVisibility: "visible" | "hidden" | "operator_only";
    enabled: boolean;
    placementTargets: readonly AcceleratorPortfolioModulePlacement[];
  };
  widgetId: PortfolioWidgetId;
  widgetSetKey: AcceleratorWidgetSetKey;
};

export type LegacyAcceleratorPortfolioModuleDocument = {
  enabled?: boolean;
  instanceVersion?: number;
  schemaVersion?: 1;
  upgradeStrategy?: AcceleratorPortfolioModuleUpgradeStrategy;
  visibility?: Partial<AcceleratorPortfolioModuleDocument["visibility"]>;
  widgetId: PortfolioWidgetId;
  widgetSetKey?: AcceleratorWidgetSetKey;
};

export type AcceleratorPortfolioModuleSeedRequirement = {
  key: string;
  required: boolean;
  source: "draft" | "dataPacket" | "ledger";
};

export type AcceleratorPortfolioModuleSeed = {
  dependencies: readonly AcceleratorPortfolioModuleDependency[];
  founderAsk: {
    requirements: readonly AcceleratorPortfolioModuleSeedRequirement[];
  };
  freshness: AcceleratorPortfolioModuleFreshnessPolicy;
  identity: {
    audiences: readonly AcceleratorPortfolioModuleAudience[];
    name: string;
    purpose: string;
  };
  provenance: {
    note: string;
    trackedSources: readonly PortfolioMutationSource[];
  };
  versioning: {
    breakingChangeStrategy: AcceleratorPortfolioModuleUpgradeStrategy;
    templateVersion: number;
    upgradeStrategy: AcceleratorPortfolioModuleUpgradeStrategy;
  };
  visibility: {
    placementTargets: readonly AcceleratorPortfolioModulePlacement[];
    publicDirectoryMode: "hidden" | "summary";
  };
};

export type AcceleratorPortfolioModuleContract = {
  document: AcceleratorPortfolioModuleDocument;
  editRules: readonly AcceleratorPortfolioModuleEditRule[];
  founderAsk: {
    requirements: readonly AcceleratorPortfolioModuleFounderRequirement[];
  };
  identity: AcceleratorPortfolioModuleSeed["identity"];
  io: {
    inputs: readonly AcceleratorPortfolioModuleInputBinding[];
    outputs: readonly AcceleratorPortfolioModuleOutputBinding[];
  };
  provenance: AcceleratorPortfolioModuleProvenance;
  registration: PortfolioWidgetSystemRegistration;
  states: readonly AcceleratorPortfolioModuleState[];
  surfaces: readonly AcceleratorPortfolioModuleAudienceSurface[];
  validationIssues: readonly string[];
  versioning: AcceleratorPortfolioModuleVersioning;
  visibility: AcceleratorPortfolioModuleVisibility;
};
