import type {
  PortalWorkspaceLayoutSlot,
  PortalWorkspaceStructureKey,
  PortalWorkspaceWidgetId,
} from "./workspace-schema";

export type PortalHeaderActionKey =
  | "assistant"
  | "share"
  | "messages"
  | "requests";

export type PortalWidgetDrillSurface =
  | "none"
  | "sidebar"
  | "page";

export type PortalWidgetDrillBehavior =
  | "none"
  | "single_panel"
  | "stacked_sidebar";

export type PortalPageRendererKey =
  | "founder_snapshot_workspace"
  | "venture_summary_workspace"
  | "documents_workspace"
  | "appointment_scheduler_workspace";

export type PortalWidgetStageRules = {
  availability: "always" | "active_or_later" | "exact_stage";
};

export type PortalWidgetDefinition = {
  id: PortalWorkspaceWidgetId;
  label: string;
  bindingKind: string;
  supportedSlots: readonly PortalWorkspaceLayoutSlot[];
  defaultColumnSpan?: 2 | 3 | 4 | 6;
  drillSurface: PortalWidgetDrillSurface;
  detailRendererKey?: string | null;
  pageRendererKey?: PortalPageRendererKey | null;
  placement?: PortalWorkspaceLayoutSlot;
  visibilityScope?: "portal" | "operator" | "shared";
  stageRules?: PortalWidgetStageRules;
};

export type PortalWorkspaceHeaderContract = {
  identityMode: "tenant_brand_and_subject";
  actions: readonly PortalHeaderActionKey[];
};

export type PortalWorkspaceStructure = {
  key: PortalWorkspaceStructureKey;
  label: string;
  slotOrder: readonly PortalWorkspaceLayoutSlot[];
  header: PortalWorkspaceHeaderContract;
  drillBehavior: PortalWidgetDrillBehavior;
  supportsAuthenticatedShell: boolean;
};
