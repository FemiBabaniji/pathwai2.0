import type { PortfolioWidgetId } from "../../schema-core";

export const PORTFOLIO_RENDER_MODEL_PRIMITIVE_ID = "accelerator.query.portfolio_render_model" as const;

export const RENDER_WIDGET_BUILDER_PRIMITIVE_IDS = {
  founder_identity: "accelerator.query.widget.founder_identity",
  metric_strip: "accelerator.query.widget.metric_strip",
  founder_snapshot: "accelerator.query.widget.founder_snapshot",
  venture_summary: "accelerator.query.widget.venture_summary",
  program_goals: "accelerator.query.widget.program_goals",
  open_to: "accelerator.query.widget.open_to",
  latest_activity: "accelerator.query.widget.latest_activity",
  contact: "accelerator.query.widget.contact",
  venture_website: "accelerator.query.widget.venture_website",
  documents: "accelerator.query.widget.documents",
  intro_video: "accelerator.query.widget.intro_video",
  readiness_scorecard: "accelerator.query.widget.readiness_scorecard",
  media_kit: "accelerator.query.widget.media_kit",
  tasks_list: "accelerator.query.widget.tasks_list",
  announcements_feed: "accelerator.query.widget.announcements_feed",
} as const satisfies Record<PortfolioWidgetId, `accelerator.query.widget.${string}`>;

export function getRenderWidgetBuilderPrimitiveId(widgetId: PortfolioWidgetId) {
  return RENDER_WIDGET_BUILDER_PRIMITIVE_IDS[widgetId];
}
