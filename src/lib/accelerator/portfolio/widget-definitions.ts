import type {
  PortfolioImplementationPhase,
  PortfolioLayoutPreset,
  PortfolioWidgetId,
} from "./schema";
import {
  buildPortfolioWidgetDefinitions,
  byPhase,
  type LegacyPortfolioWidgetDefinition,
} from "./widget-definitions/helpers";
import { CORE_PORTFOLIO_WIDGET_DEFINITION_INPUT } from "./widget-definitions/core";
import { MEDIA_PORTFOLIO_WIDGET_DEFINITION_INPUT } from "./widget-definitions/media";
import { MIPAD_MEMBER_PORTFOLIO_WIDGET_DEFINITION_INPUT } from "./widget-definitions/mipad-member";
import { PHASE_ONE_PORTFOLIO_WIDGET_DEFINITION_INPUT } from "./widget-definitions/phase-one";
import { READINESS_PORTFOLIO_WIDGET_DEFINITION_INPUT } from "./widget-definitions/readiness";

const PORTFOLIO_WIDGET_DEFINITION_INPUT = {
  ...CORE_PORTFOLIO_WIDGET_DEFINITION_INPUT,
  ...PHASE_ONE_PORTFOLIO_WIDGET_DEFINITION_INPUT,
  ...MEDIA_PORTFOLIO_WIDGET_DEFINITION_INPUT,
  ...READINESS_PORTFOLIO_WIDGET_DEFINITION_INPUT,
  ...MIPAD_MEMBER_PORTFOLIO_WIDGET_DEFINITION_INPUT,
} satisfies Record<PortfolioWidgetId, LegacyPortfolioWidgetDefinition>;

export const PORTFOLIO_WIDGET_DEFINITIONS = buildPortfolioWidgetDefinitions(
  PORTFOLIO_WIDGET_DEFINITION_INPUT,
);

export const ACCELERATOR_EDITORIAL_PORTFOLIO_LAYOUT_PRESET: PortfolioLayoutPreset = {
  id: "accelerator_portfolio_editorial_v1",
  slots: [
    { widgetId: "founder_identity", slot: "hero", order: 1 },
    { widgetId: "metric_strip", slot: "metrics", order: 2 },
    { widgetId: "founder_snapshot", slot: "main_left", order: 3 },
    { widgetId: "venture_summary", slot: "main_right", order: 4 },
    { widgetId: "program_goals", slot: "main_right", order: 5 },
    { widgetId: "open_to", slot: "network", order: 6 },
    { widgetId: "latest_activity", slot: "main_left", order: 7 },
    { widgetId: "contact", slot: "footer", order: 8 },
    { widgetId: "venture_website", slot: "main_left", order: 9 },
    { widgetId: "documents", slot: "main_right", order: 10 },
    { widgetId: "intro_video", slot: "main_right", order: 11 },
    { widgetId: "readiness_scorecard", slot: "main_left", order: 12 },
    { widgetId: "media_kit", slot: "main_right", order: 13 },
    { widgetId: "tasks_list", slot: "main_left", order: 14 },
    { widgetId: "announcements_feed", slot: "main_left", order: 15 },
  ],
};

export const BFN_PORTFOLIO_V2_LAYOUT_PRESET = ACCELERATOR_EDITORIAL_PORTFOLIO_LAYOUT_PRESET;

export const PHASE_ONE_WIDGET_IDS = [
  "founder_snapshot",
  "venture_summary",
  "open_to",
] as const satisfies readonly PortfolioWidgetId[];

export const PHASE_ONE_WIDGET_DEFINITIONS = PHASE_ONE_WIDGET_IDS.map((widgetId) => (
  PORTFOLIO_WIDGET_DEFINITIONS[widgetId]
));

export function getPortfolioWidgetDefinition(widgetId: PortfolioWidgetId) {
  return PORTFOLIO_WIDGET_DEFINITIONS[widgetId];
}

export function listPortfolioWidgetsByPhase(phase: PortfolioImplementationPhase) {
  return byPhase(PORTFOLIO_WIDGET_DEFINITIONS, phase);
}
