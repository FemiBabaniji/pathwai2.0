import { buildAcceleratorPortfolioRenderModel } from "@/lib/accelerator/portfolio/render-model";
import type { PortfolioWidgetGapSignal } from "@/lib/accelerator/portfolio/schema";
import { readString, type AcceleratorPortalContext, type FounderPortalEventRow } from "./founder-portal-session-shared";

export function normalizeConnectionEventRows(rows: readonly FounderPortalEventRow[]) {
  return rows.map((row) => ({ eventType: readString(row.eventType), createdAt: readString(row.createdAt) }));
}

function severityRank(severity: PortfolioWidgetGapSignal["severity"]) {
  switch (severity) {
    case "high": return 0;
    case "medium": return 1;
    default: return 2;
  }
}

export function readPrimaryGapFromRenderModel(args: { context: AcceleratorPortalContext }) {
  const snapshot = args.context.snapshot as Partial<AcceleratorPortalContext["snapshot"]> & {
    acceleratorPresentation?: AcceleratorPortalContext["snapshot"]["acceleratorPresentation"];
    template?: AcceleratorPortalContext["snapshot"]["template"];
  };
  if (!snapshot.acceleratorPresentation) return null;
  const renderModel = buildAcceleratorPortfolioRenderModel({
    dataPack: args.context.snapshot.acceleratorDataPack,
    presentation: snapshot.acceleratorPresentation,
    portfolioState: args.context.snapshot.portfolioState ?? null,
    widgetSetKey: snapshot.template?.productConfig?.widgetSetKey ?? null,
    productConfig: snapshot.template?.productConfig ?? null,
  });
  const gaps = renderModel.widgets
    .map((widget) => ((widget.defaultState as { quality?: { primaryGap?: PortfolioWidgetGapSignal | null } } | null)?.quality?.primaryGap ?? null))
    .filter((gap): gap is PortfolioWidgetGapSignal => Boolean(gap))
    .sort((left, right) => severityRank(left.severity) - severityRank(right.severity) || left.widgetId.localeCompare(right.widgetId) || left.reason.localeCompare(right.reason));
  return gaps[0] ?? null;
}
