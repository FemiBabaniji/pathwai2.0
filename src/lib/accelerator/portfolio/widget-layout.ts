import type { AcceleratorWidgetSet } from "@/lib/accelerator/productization/schema";
import { resolveAcceleratorWidgetSetInput } from "@/lib/accelerator/productization/widget-sets";
import {
  isAcceleratorPortfolioWidgetId,
  isPortfolioLayoutSlot,
} from "@/lib/accelerator/workspace-widget-schema";
import type { PortfolioLayoutSlot, PortfolioWidgetId } from "./schema";
import { BFN_PORTFOLIO_V2_LAYOUT_PRESET } from "./widget-definitions";

export const PORTFOLIO_LAYOUT_SLOT_ORDER: readonly PortfolioLayoutSlot[] = [
  "hero",
  "metrics",
  "main_left",
  "main_right",
  "network",
  "footer",
];

export function getPortfolioLayoutPreset(
  widgetSet: string | AcceleratorWidgetSet | null | undefined = "accelerator_portfolio_editorial_v1",
) {
  const resolvedWidgetSet = resolveAcceleratorWidgetSetInput(widgetSet);
  if (!resolvedWidgetSet) {
    return BFN_PORTFOLIO_V2_LAYOUT_PRESET;
  }

  const slots = resolvedWidgetSet.widgets
    .filter((widget) => isAcceleratorPortfolioWidgetId(widget.widgetId) && isPortfolioLayoutSlot(widget.slot))
    .map((widget) => ({
      widgetId: widget.widgetId,
      slot: widget.slot,
      order: widget.order,
    })) as typeof BFN_PORTFOLIO_V2_LAYOUT_PRESET.slots;

  return {
    id: resolvedWidgetSet.layoutId,
    slots,
  } satisfies typeof BFN_PORTFOLIO_V2_LAYOUT_PRESET;
}

export function getPortfolioLayoutOrder(
  widgetId: PortfolioWidgetId,
  widgetSet: string | AcceleratorWidgetSet | null | undefined = "accelerator_portfolio_editorial_v1",
) {
  return getPortfolioLayoutPreset(widgetSet).slots.find((slot) => slot.widgetId === widgetId)?.order ?? 999;
}

export function orderPortfolioWidgetsByLayout<T extends { id: PortfolioWidgetId; order?: number }>(
  widgets: readonly T[],
  widgetSet: string | AcceleratorWidgetSet | null | undefined = "accelerator_portfolio_editorial_v1",
) {
  return [...widgets].sort((left, right) => {
    const leftOrder = typeof left.order === "number" ? left.order : getPortfolioLayoutOrder(left.id, widgetSet);
    const rightOrder = typeof right.order === "number" ? right.order : getPortfolioLayoutOrder(right.id, widgetSet);
    return leftOrder - rightOrder || left.id.localeCompare(right.id);
  });
}
