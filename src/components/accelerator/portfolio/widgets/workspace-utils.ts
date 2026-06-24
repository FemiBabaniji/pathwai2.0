import type { BfnPortfolioWidgetRenderEntry } from "@/lib/accelerator/portfolio";

export function findWorkspaceWidget<Id extends BfnPortfolioWidgetRenderEntry["id"]>(
  widgets: readonly BfnPortfolioWidgetRenderEntry[],
  widgetId: Id,
) {
  return widgets.find((widget) => widget.id === widgetId) as Extract<
    BfnPortfolioWidgetRenderEntry,
    { id: Id }
  > | null;
}
