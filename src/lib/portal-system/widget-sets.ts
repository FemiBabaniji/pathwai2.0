import type {
  PortalWidgetSetKey,
  PortalWorkspaceLayoutSlot,
  PortalWorkspaceWidgetId,
} from "./workspace-schema";

export type PortalWidgetSetEntry = {
  widgetId: PortalWorkspaceWidgetId;
  slot: PortalWorkspaceLayoutSlot;
  order: number;
  isRequired: boolean;
  defaultVisibility: "visible" | "hidden" | "operator_only";
  columnSpan?: 2 | 3 | 4 | 6;
};

export type PortalWidgetSet = {
  key: PortalWidgetSetKey;
  name: string;
  layoutId: string;
  widgets: readonly PortalWidgetSetEntry[];
};

const SHARED_FOUNDER_NETWORKING_WIDGETS: PortalWidgetSet["widgets"] = [
  { widgetId: "founder_identity", slot: "hero", order: 1, isRequired: true, defaultVisibility: "visible" },
  { widgetId: "metric_strip", slot: "metrics", order: 2, isRequired: true, defaultVisibility: "visible" },
  { widgetId: "founder_snapshot", slot: "main_left", order: 3, isRequired: true, defaultVisibility: "visible" },
  { widgetId: "venture_summary", slot: "main_right", order: 4, isRequired: true, defaultVisibility: "visible" },
  { widgetId: "program_goals", slot: "main_right", order: 5, isRequired: true, defaultVisibility: "visible" },
  { widgetId: "open_to", slot: "network", order: 6, isRequired: true, defaultVisibility: "visible" },
  { widgetId: "latest_activity", slot: "main_left", order: 7, isRequired: false, defaultVisibility: "visible" },
  { widgetId: "contact", slot: "footer", order: 8, isRequired: false, defaultVisibility: "visible" },
  { widgetId: "venture_website", slot: "main_left", order: 9, isRequired: false, defaultVisibility: "hidden" },
  { widgetId: "documents", slot: "main_right", order: 10, isRequired: false, defaultVisibility: "hidden" },
  { widgetId: "intro_video", slot: "main_right", order: 11, isRequired: false, defaultVisibility: "hidden" },
] as const;

const IMMIGRATION_WORKSPACE_V2_WIDGETS: PortalWidgetSet["widgets"] = [
  { widgetId: "consultant_note", slot: "canvas", order: 1, isRequired: true, defaultVisibility: "visible", columnSpan: 6 },
  { widgetId: "case_summary", slot: "canvas", order: 2, isRequired: true, defaultVisibility: "visible", columnSpan: 4 },
  { widgetId: "action_items", slot: "canvas", order: 3, isRequired: true, defaultVisibility: "visible", columnSpan: 2 },
  { widgetId: "stage_overview", slot: "canvas", order: 4, isRequired: true, defaultVisibility: "visible", columnSpan: 3 },
  { widgetId: "document_list", slot: "canvas", order: 5, isRequired: true, defaultVisibility: "visible", columnSpan: 3 },
  { widgetId: "glance_metrics", slot: "canvas", order: 6, isRequired: true, defaultVisibility: "visible", columnSpan: 2 },
  { widgetId: "appointment_scheduler", slot: "canvas", order: 7, isRequired: false, defaultVisibility: "visible", columnSpan: 2 },
  { widgetId: "family_checklist", slot: "canvas", order: 8, isRequired: true, defaultVisibility: "visible", columnSpan: 2 },
  { widgetId: "activity_feed", slot: "canvas", order: 9, isRequired: false, defaultVisibility: "hidden", columnSpan: 3 },
  { widgetId: "journey_timeline", slot: "canvas", order: 10, isRequired: false, defaultVisibility: "hidden", columnSpan: 6 },
] as const;

export const PORTAL_WIDGET_SETS = {
  accelerator_portfolio_editorial_v1: {
    key: "accelerator_portfolio_editorial_v1",
    name: "Accelerator Portfolio Editorial V1",
    layoutId: "accelerator_portfolio_editorial_v1",
    widgets: SHARED_FOUNDER_NETWORKING_WIDGETS,
  },
  immigration_workspace_portfolio_v1: {
    key: "immigration_workspace_portfolio_v1",
    name: "Immigration Workspace Portfolio V1",
    layoutId: "immigration_workspace_portfolio_v1",
    widgets: SHARED_FOUNDER_NETWORKING_WIDGETS,
  },
  immigration_workspace_matter_v2: {
    key: "immigration_workspace_matter_v2",
    name: "Immigration Workspace Matter V2",
    layoutId: "immigration_workspace_matter_v2",
    widgets: IMMIGRATION_WORKSPACE_V2_WIDGETS,
  },
  accelerator_portfolio_v1: {
    key: "accelerator_portfolio_v1",
    name: "Accelerator Portfolio V1",
    layoutId: "accelerator_portfolio_v1",
    widgets: SHARED_FOUNDER_NETWORKING_WIDGETS,
  },
} as const satisfies Record<PortalWidgetSetKey, PortalWidgetSet>;

export function getPortalWidgetSet(key: string | null | undefined) {
  if (!key) return null;
  if (key === "bfn_founder_portfolio_v2" || key === "accelerator_founder_portfolio_editorial_v1") {
    return PORTAL_WIDGET_SETS.accelerator_portfolio_editorial_v1;
  }
  if (key === "accelerator_founder_portfolio_v1") return PORTAL_WIDGET_SETS.accelerator_portfolio_v1;
  if (key === "immigration_workspace_founder_portfolio_v1") return PORTAL_WIDGET_SETS.immigration_workspace_portfolio_v1;
  return PORTAL_WIDGET_SETS[key as keyof typeof PORTAL_WIDGET_SETS] ?? null;
}
