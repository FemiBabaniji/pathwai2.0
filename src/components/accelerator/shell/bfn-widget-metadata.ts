import {
  PORTFOLIO_WIDGET_CATEGORY_LABELS,
  listPortfolioComposerWidgetDefinitions,
  type PortfolioComposerWidgetId,
  type PortfolioWidgetModuleCategory,
} from "@/lib/accelerator/portfolio/module-registry";

export type BfnComposerWidgetId = PortfolioComposerWidgetId;
export type WidgetCategory = PortfolioWidgetModuleCategory;

export type WidgetMetadata = {
  id: BfnComposerWidgetId;
  name: string;
  category: WidgetCategory;
};

export const WIDGET_CATEGORIES: Record<WidgetCategory, { label: string }> = PORTFOLIO_WIDGET_CATEGORY_LABELS;

export const WIDGET_METADATA: WidgetMetadata[] = listPortfolioComposerWidgetDefinitions().map((definition) => ({
  id: definition.id,
  name: definition.name,
  category: definition.category,
}));
