export type PortalPortfolioWidgetId =
  | "founder_identity"
  | "metric_strip"
  | "founder_snapshot"
  | "venture_summary"
  | "program_goals"
  | "open_to"
  | "latest_activity"
  | "contact"
  | "venture_website"
  | "documents"
  | "intro_video";

export type PortalImmigrationWidgetId =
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

export type PortalWorkspaceWidgetId =
  | PortalPortfolioWidgetId
  | PortalImmigrationWidgetId;

export type PortalPortfolioLayoutSlot =
  | "hero"
  | "metrics"
  | "main_left"
  | "main_right"
  | "network"
  | "footer";

export type PortalImmigrationLayoutSlot =
  | "topbar"
  | "hero"
  | "canvas";

export type PortalWorkspaceLayoutSlot =
  | PortalPortfolioLayoutSlot
  | PortalImmigrationLayoutSlot;

export type PortalWorkspaceStructureKey =
  | "founder_portfolio_editorial_v1"
  | "generic_founder_portfolio_v1"
  | "immigration_reference_stack_v1";

export type PortalWidgetSetKey =
  | "accelerator_portfolio_editorial_v1"
  | "immigration_workspace_portfolio_v1"
  | "immigration_workspace_matter_v2"
  | "accelerator_portfolio_v1";

const IMMIGRATION_WIDGET_IDS = new Set<PortalImmigrationWidgetId>([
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

const PORTFOLIO_WIDGET_IDS = new Set<PortalPortfolioWidgetId>([
  "founder_identity",
  "metric_strip",
  "founder_snapshot",
  "venture_summary",
  "program_goals",
  "open_to",
  "latest_activity",
  "contact",
  "venture_website",
  "documents",
  "intro_video",
]);

export function isImmigrationWorkspaceWidgetId(
  value: string | null | undefined,
): value is PortalImmigrationWidgetId {
  return Boolean(value) && IMMIGRATION_WIDGET_IDS.has(value as PortalImmigrationWidgetId);
}

export function isPortalPortfolioWidgetId(
  value: string | null | undefined,
): value is PortalPortfolioWidgetId {
  return Boolean(value) && PORTFOLIO_WIDGET_IDS.has(value as PortalPortfolioWidgetId);
}
