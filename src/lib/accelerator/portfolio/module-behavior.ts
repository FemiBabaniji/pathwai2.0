import type { PortfolioWidgetId } from "./schema";

export type AcceleratorPortfolioWorkspaceRouteKey =
  | "founder_workspace"
  | "venture_workspace"
  | "documents_workspace"
  | "directory_workspace";

export type AcceleratorPortfolioWidgetOpenBehavior =
  | "none"
  | "drilldown"
  | "workspace";

export type AcceleratorPortfolioModuleBehavior = {
  openBehavior: AcceleratorPortfolioWidgetOpenBehavior;
  openInteraction: string | null;
  supportsExpandedSurface: boolean;
  workspaceRoute: AcceleratorPortfolioWorkspaceRouteKey | null;
};

const ACCELERATOR_PORTAL_MODULE_BEHAVIOR: Record<
  PortfolioWidgetId,
  AcceleratorPortfolioModuleBehavior
> = {
  founder_identity: {
    openBehavior: "none",
    openInteraction: null,
    supportsExpandedSurface: false,
    workspaceRoute: null,
  },
  metric_strip: {
    openBehavior: "drilldown",
    openInteraction: null,
    supportsExpandedSurface: true,
    workspaceRoute: null,
  },
  founder_snapshot: {
    openBehavior: "workspace",
    openInteraction: "founder_workspace_opened",
    supportsExpandedSurface: true,
    workspaceRoute: "founder_workspace",
  },
  venture_summary: {
    openBehavior: "workspace",
    openInteraction: "venture_workspace_opened",
    supportsExpandedSurface: true,
    workspaceRoute: "venture_workspace",
  },
  program_goals: {
    openBehavior: "none",
    openInteraction: null,
    supportsExpandedSurface: false,
    workspaceRoute: null,
  },
  open_to: {
    openBehavior: "drilldown",
    openInteraction: null,
    supportsExpandedSurface: true,
    workspaceRoute: null,
  },
  readiness_scorecard: {
    openBehavior: "drilldown",
    openInteraction: "readiness_workspace_opened",
    supportsExpandedSurface: true,
    workspaceRoute: null,
  },
  media_kit: {
    openBehavior: "drilldown",
    openInteraction: "media_kit_workspace_opened",
    supportsExpandedSurface: true,
    workspaceRoute: null,
  },
  tasks_list: {
    openBehavior: "drilldown",
    openInteraction: "tasks_workspace_opened",
    supportsExpandedSurface: true,
    workspaceRoute: null,
  },
  announcements_feed: {
    openBehavior: "drilldown",
    openInteraction: "announcements_workspace_opened",
    supportsExpandedSurface: true,
    workspaceRoute: null,
  },
  latest_activity: {
    openBehavior: "drilldown",
    openInteraction: null,
    supportsExpandedSurface: true,
    workspaceRoute: null,
  },
  contact: {
    openBehavior: "drilldown",
    openInteraction: null,
    supportsExpandedSurface: true,
    workspaceRoute: null,
  },
  venture_website: {
    openBehavior: "drilldown",
    openInteraction: null,
    supportsExpandedSurface: true,
    workspaceRoute: null,
  },
  documents: {
    openBehavior: "workspace",
    openInteraction: "documents_workspace_opened",
    supportsExpandedSurface: true,
    workspaceRoute: "documents_workspace",
  },
  intro_video: {
    openBehavior: "drilldown",
    openInteraction: null,
    supportsExpandedSurface: true,
    workspaceRoute: null,
  },
};

export function getAcceleratorPortfolioModuleBehavior(widgetId: PortfolioWidgetId) {
  return ACCELERATOR_PORTAL_MODULE_BEHAVIOR[widgetId];
}
