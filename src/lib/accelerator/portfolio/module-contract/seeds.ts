import type { PortfolioWidgetId } from "../schema";
import { BUSINESS_MODULE_SEEDS } from "./business-seeds";
import { CONTENT_MODULE_SEEDS } from "./content-seeds";
import { UTILITY_MODULE_SEEDS } from "./utility-seeds";
import type { AcceleratorPortfolioModuleSeed } from "./types";

export const ACCELERATOR_PORTFOLIO_MODULE_SEEDS = {
  ...CONTENT_MODULE_SEEDS,
  ...BUSINESS_MODULE_SEEDS,
  ...UTILITY_MODULE_SEEDS,
} as const satisfies Record<PortfolioWidgetId, AcceleratorPortfolioModuleSeed>;

export function getAcceleratorPortfolioModuleSeed(widgetId: PortfolioWidgetId) {
  return ACCELERATOR_PORTFOLIO_MODULE_SEEDS[widgetId];
}
