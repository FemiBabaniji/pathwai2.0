import type {
  AcceleratorWidgetSet,
  AcceleratorWidgetSetKey,
} from "@/lib/accelerator/productization";
import {
  listRuntimePortfolioComposerWidgetIds,
  readRuntimePortfolioComposerLayout,
} from "@/lib/accelerator/portfolio/runtime-widget-set";
import type { BfnComposerWidgetId } from "./bfn-widget-metadata";

export type BfnComposerLayout = {
  left: BfnComposerWidgetId[];
  right: BfnComposerWidgetId[];
};

const LEGACY_DEFAULT_BFN_COMPOSER_LAYOUT: BfnComposerLayout = {
  left: ["founder_snapshot", "program_goals"],
  right: ["metric_strip", "venture_summary", "open_to"],
};

export function readDefaultBfnComposerLayout(
  widgetSet: AcceleratorWidgetSetKey | AcceleratorWidgetSet | string = "accelerator_portfolio_editorial_v1",
): BfnComposerLayout {
  const defaults = readRuntimePortfolioComposerLayout(widgetSet);
  return {
    left: [...defaults.left],
    right: [...defaults.right],
  };
}

export const DEFAULT_BFN_COMPOSER_LAYOUT = readDefaultBfnComposerLayout();

function readLayoutColumn(
  value: unknown,
  validWidgetIds: ReadonlySet<BfnComposerWidgetId>,
) {
  if (!Array.isArray(value)) return [];

  const seen = new Set<BfnComposerWidgetId>();
  const items: BfnComposerWidgetId[] = [];

  for (const entry of value) {
    if (typeof entry !== "string" || !validWidgetIds.has(entry as BfnComposerWidgetId)) {
      continue;
    }

    const widgetId = entry as BfnComposerWidgetId;
    if (seen.has(widgetId)) {
      continue;
    }

    seen.add(widgetId);
    items.push(widgetId);
  }

  return items;
}

function layoutMatches(left: BfnComposerLayout, right: BfnComposerLayout) {
  return left.left.length === right.left.length
    && left.right.length === right.right.length
    && left.left.every((widgetId, index) => widgetId === right.left[index])
    && left.right.every((widgetId, index) => widgetId === right.right[index]);
}

export function normalizeBfnComposerLayout(
  value: Partial<Record<keyof BfnComposerLayout, unknown>> | null | undefined,
  widgetSet: AcceleratorWidgetSetKey | AcceleratorWidgetSet | string = "accelerator_portfolio_editorial_v1",
) {
  const validWidgetIds = new Set<BfnComposerWidgetId>(listRuntimePortfolioComposerWidgetIds(widgetSet));
  const defaultLayout = readDefaultBfnComposerLayout(widgetSet);
  const candidate = value && typeof value === "object"
    ? value as Partial<Record<keyof BfnComposerLayout, unknown>>
    : {};
  const hasLeft = Object.prototype.hasOwnProperty.call(candidate, "left");
  const hasRight = Object.prototype.hasOwnProperty.call(candidate, "right");
  const left = hasLeft ? readLayoutColumn(candidate.left, validWidgetIds) : [...defaultLayout.left];
  const nextLeft = [...left];
  const nextRight = (hasRight ? readLayoutColumn(candidate.right, validWidgetIds) : [...defaultLayout.right])
    .filter((widgetId) => !nextLeft.includes(widgetId));
  const normalized = {
    left: nextLeft,
    right: nextRight,
  } satisfies BfnComposerLayout;

  if (layoutMatches(normalized, LEGACY_DEFAULT_BFN_COMPOSER_LAYOUT)) {
    return {
      left: [...defaultLayout.left],
      right: [...defaultLayout.right],
    } satisfies BfnComposerLayout;
  }

  return normalized;
}
