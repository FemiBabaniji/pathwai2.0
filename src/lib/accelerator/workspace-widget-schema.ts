import type {
  PortfolioLayoutSlot,
  PortfolioWidgetId,
} from "@/lib/accelerator/portfolio/schema";

export type ImmigrationWorkspaceWidgetId =
  | "consultant_note"
  | "case_summary"
  | "action_items"
  | "stage_overview"
  | "document_list"
  | "glance_metrics"
  | "appointment_scheduler"
  | "family_checklist"
  | "activity_feed"
  | "journey_timeline";

export type ImmigrationWorkspaceLayoutSlot =
  | "topbar"
  | "hero"
  | "canvas";

export type AcceleratorWorkspaceWidgetId =
  | PortfolioWidgetId
  | ImmigrationWorkspaceWidgetId;

export type AcceleratorWorkspaceLayoutSlot =
  | PortfolioLayoutSlot
  | ImmigrationWorkspaceLayoutSlot;

const IMMIGRATION_WORKSPACE_WIDGET_IDS = new Set<ImmigrationWorkspaceWidgetId>([
  "consultant_note",
  "case_summary",
  "action_items",
  "stage_overview",
  "document_list",
  "glance_metrics",
  "appointment_scheduler",
  "family_checklist",
  "activity_feed",
  "journey_timeline",
]);

const PORTFOLIO_WIDGET_IDS = new Set<PortfolioWidgetId>([
  "founder_identity",
  "metric_strip",
  "founder_snapshot",
  "venture_summary",
  "program_goals",
  "open_to",
  "announcements_feed",
  "media_kit",
  "readiness_scorecard",
  "tasks_list",
  "latest_activity",
  "contact",
  "venture_website",
  "documents",
  "intro_video",
]);

const PORTFOLIO_LAYOUT_SLOTS = new Set<PortfolioLayoutSlot>([
  "hero",
  "metrics",
  "main_left",
  "main_right",
  "network",
  "footer",
]);

const IMMIGRATION_WORKSPACE_LAYOUT_SLOTS = new Set<ImmigrationWorkspaceLayoutSlot>([
  "topbar",
  "hero",
  "canvas",
]);

export function isImmigrationWorkspaceWidgetId(
  value: string | null | undefined,
): value is ImmigrationWorkspaceWidgetId {
  return Boolean(value) && IMMIGRATION_WORKSPACE_WIDGET_IDS.has(value as ImmigrationWorkspaceWidgetId);
}

export function isAcceleratorPortfolioWidgetId(
  value: string | null | undefined,
): value is PortfolioWidgetId {
  return Boolean(value) && PORTFOLIO_WIDGET_IDS.has(value as PortfolioWidgetId);
}

export function isPortfolioLayoutSlot(
  value: string | null | undefined,
): value is PortfolioLayoutSlot {
  return Boolean(value) && PORTFOLIO_LAYOUT_SLOTS.has(value as PortfolioLayoutSlot);
}

export function isImmigrationWorkspaceLayoutSlot(
  value: string | null | undefined,
): value is ImmigrationWorkspaceLayoutSlot {
  return Boolean(value) && IMMIGRATION_WORKSPACE_LAYOUT_SLOTS.has(value as ImmigrationWorkspaceLayoutSlot);
}

export function isAcceleratorWorkspaceLayoutSlot(
  value: string | null | undefined,
): value is AcceleratorWorkspaceLayoutSlot {
  return isPortfolioLayoutSlot(value) || isImmigrationWorkspaceLayoutSlot(value);
}
